import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCity} from '../engine/city-map.js';
import {buildLiveCity,createIncoming,expandCivilianTraffic} from '../engine/live-city.js';
import {createDispatch} from '../engine/dispatch.js';
import {createCareer,careerKey} from '../engine/career.js';
import {createJournal} from '../engine/journal.js';
const json=path=>JSON.parse(readFileSync(new URL('../data/'+path+'.json',import.meta.url)));
const {map,traffic}=buildCity(json('maps/the-heart'),json('traffic/the-heart'),json('maps/hazardovice'));
const settings=json('city/live-incidents'),{sites,pedestrians}=buildLiveCity(map,settings);
const definitions=json('education/journal');

test('each district has several valid locations supporting each template and difficulty',()=>{
  for(const district of map.districts){
    const pool=sites.filter(entry=>entry.district===district.id);
    for(const level of settings.difficulty){
      for(const type of ['fire','rescue']){
        const calls=pool.map(e=>e.call).filter(call=>call[type]&&call.difficulty===level.name);
        assert.ok(new Set(calls.map(c=>c.address)).size>=2,district.name+' '+level.name+' '+type);
        assert.ok(calls.every(call=>call.reward.xp===level.reward.xp&&call.reward.pln===level.reward.pln));
      }
    }
  }
  assert.ok(pedestrians.length>0&&pedestrians.length<=6*settings.pedestrians.perDistrict);
  assert.equal(expandCivilianTraffic(traffic,map,1).civilianVehicles.length,traffic.civilianVehicles.length+5);
  const invalid=buildLiveCity(map,{...settings,sites:[{district:'heart',x:10,name:'Off-road'}],arrivalY:810});
  assert.equal(invalid.sites.length,0);
});

test('one offer waits for a decision, timers pause during missions and decline restarts the delay',()=>{
  const incoming=createIncoming(sites,{intervalSeconds:[4,4]},()=>.5);
  incoming.tick(10,false);assert.equal(incoming.pending,null);
  incoming.tick(3,true);assert.equal(incoming.pending,null);
  incoming.tick(1,true);const first=incoming.pending;
  assert.ok(first);incoming.tick(100,true);assert.equal(incoming.pending,first);
  incoming.clear();assert.equal(incoming.pending,null);
  incoming.tick(4,true);assert.ok(incoming.pending);
  const training=json('missions/first-fire');
  const dispatch=createDispatch([training]);
  assert.ok(dispatch.accept(first));
  assert.equal(dispatch.accept(incoming.pending),false);
  assert.equal(dispatch.select(training.id),false);
  dispatch.reset();
  assert.equal(dispatch.config,training);
});

test('all generated calls can complete with standard equipment and award the configured amount',()=>{
  for(const {call} of sites){
    const career=createCareer(json('career/progression'));
    const dispatch=createDispatch([json('missions/first-fire')],career.record);
    const c={driving:true,health:100,dimensions:map.vehicle,blocks:map.blocks,
      vehicle:{...call.target,angle:0,speed:0,driftX:0,driftY:0,health:100},
      loadout:{list:slot=>slot==='truck'?call.required.map(word=>({word})):[{word:'hose'}]}};
    dispatch.accept(call);assert.ok(dispatch.deploy(c));dispatch.step(1,c);c.driving=false;
    if(call.rescue){
      c.person=call.rescue.casualty;assert.ok(dispatch.interact(c));
      c.person=call.rescue.safe;assert.ok(dispatch.interact(c));assert.ok(dispatch.submit(c));
    }else{
      c.person={x:c.vehicle.x,y:c.vehicle.y-22};assert.ok(dispatch.fire.connect(c));
      c.person={x:c.vehicle.x,y:c.vehicle.y-58};c.spray=true;
      for(let i=0;i<1200&&dispatch.fire;i++)dispatch.step(1/120,c);
    }
    assert.equal(dispatch.snapshot().phase,'complete',call.address);
    assert.equal(career.snapshot().pln,call.reward.pln);
    assert.equal(career.snapshot().xp,call.reward.xp);
  }
  const timed=createDispatch([json('missions/first-fire')]);
  const call=sites.find(s=>s.call.difficulty==='Major').call;
  const c={driving:true,health:100,vehicle:{x:0,y:0,speed:0},loadout:{list:()=>call.required.map(word=>({word}))}};
  timed.accept(call);timed.deploy(c);timed.step(call.responseLimit,c);
  assert.equal(timed.snapshot().report.reason,'Response time limit exceeded');
});

test('journal discovers three source types and migrates a BUILD 018 profile without losing its fleet',()=>{
  const old={version:2,name:'Ada',history:[{id:'one',mission:'first-fire',title:'First fire',
    outcome:'complete',date:'2027-01-01',xp:120,pln:8000}],expenses:[
    {item:'garage',pln:2500,date:'2027-01-01'},{item:'reserve',pln:5000,date:'2027-01-01'}],selected:'Unit 02'};
  let text=JSON.stringify(old);
  const storage={getItem:key=>{assert.equal(key,careerKey);return text;},setItem:(_,value)=>{text=value;}};
  const career=createCareer(json('career/progression'),storage);
  assert.ok(career.load());
  const journal=createJournal(career,definitions);
  assert.equal(career.station().selected,'Unit 02');
  assert.equal(career.snapshot().pln,500);
  assert.ok(journal.total>=30);
  for(const entry of definitions.entries)assert.ok(entry.term&&entry.polish&&entry.definition&&entry.example);
  for(const event of ['inspect:hose','mission:rescue','district:ironworks']){
    assert.ok(journal.discover(event));
    assert.equal(journal.discover(event),false);
  }
  const copy=createCareer(json('career/progression'));
  assert.ok(copy.importJSON(career.exportJSON()));
  assert.deepEqual(copy.words(),career.words());
  assert.equal(copy.station().selected,'Unit 02');
  assert.equal(copy.importJSON(JSON.stringify({...JSON.parse(text),words:['hose','hose']})),false);
  assert.ok(journal.entries().some(entry=>entry.term==='fire hose'));
});
