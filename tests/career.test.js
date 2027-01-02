import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {careerKey,createCareer} from '../engine/career.js';
import {createDispatch} from '../engine/dispatch.js';
const config=JSON.parse(readFileSync(new URL('../data/career/progression.json',import.meta.url)));
const store=()=>{
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
};
const mission={id:'courtyard-rescue',title:'Courtyard rescue'};
test('reward ledger persists, deduplicates attempts and derives levels and statistics',()=>{
  const storage=store(),career=createCareer(config,storage);
  career.rename('Ada');
  assert.ok(career.record('one',mission,'complete'));
  assert.equal(career.record('one',mission,'complete'),false);
  assert.ok(career.record('two',mission,'failed'));
  const loaded=createCareer(config,storage);
  assert.ok(loaded.load());
  assert.equal(loaded.record('one',mission,'complete'),false);
  assert.deepEqual(loaded.snapshot(),career.snapshot());
  assert.deepEqual({...loaded.snapshot(),history:undefined},
    {name:'Ada',xp:100,pln:350,level:2,completed:1,failed:1,history:undefined});
});

test('export and import round-trip, invalid data preserves active and stored profiles',()=>{
  const storage=store(),career=createCareer(config,storage),other=createCareer(config,store());
  other.rename('Ada');other.record('one',mission,'complete');
  assert.ok(career.importJSON(other.exportJSON()));
  assert.deepEqual(career.snapshot(),other.snapshot());
  for(const invalid of ['{','null','{"version":2}',other.exportJSON().replace('"xp": 100','"xp": -3')]){
    assert.equal(career.importJSON(invalid),false);
    assert.deepEqual(career.snapshot(),other.snapshot());
  }
  assert.equal(JSON.parse(storage.getItem(careerKey)).name,'Ada');
  storage.setItem(careerKey,'broken');
  assert.equal(career.load(),false);
  assert.deepEqual(career.snapshot(),other.snapshot());
  assert.ok(career.newCareer());
  assert.ok(career.load());
  assert.equal(career.snapshot().completed,0);
});

test('dispatch closes each attempt once and vehicle reset is independent of rewards',()=>{
  const career=createCareer(config,store());
  const dispatch=createDispatch({...mission,required:[],target:{x:0,y:0,radius:5},stopSpeed:8},career.record);
  const c={driving:true,health:100,vehicle:{x:0,y:0,speed:0,health:100}};
  for(let i=0;i<2;i++){
    dispatch.accept();dispatch.deploy(c);dispatch.step(1,c);dispatch.step(1,c);
    dispatch.reset();
    assert.equal(career.snapshot().completed,i+1);
  }
  assert.equal(career.snapshot().pln,700);
});

test('unavailable storage preserves in-memory rewards and reports save failure',()=>{
  const career=createCareer(config,{setItem(){throw new Error('quota');}});
  assert.ok(career.record('one',mission,'complete'));
  assert.equal(career.snapshot().completed,1);
  assert.equal(career.newCareer(),false);
  assert.equal(career.snapshot().completed,1);
  assert.match(career.message,/unavailable/);
});
