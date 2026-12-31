import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameState} from '../engine/game-state.js';
import {formatResponseTime} from '../engine/dispatch.js';
import {collides,obstacleList} from '../engine/vehicle.js';
import {scaleMapVehicles} from '../engine/vehicle-scale.js';
const json=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url)));
const cfg=json('missions/dispatch-01.json'),loadoutCfg=json('equipment/loadout-01.json'),map=scaleMapVehicles(json('maps/the-heart.json'));
function setup(){
  const state=createGameState(loadoutCfg,cfg),m=state.dispatch;
  const c={driving:true,busy:false,health:100,vehicle:{x:570,y:910,speed:0,driftX:0,driftY:0,health:100,destroyed:false},loadout:state.loadout};
  const load=()=>{for(const i of loadoutCfg.items){assert.ok(c.loadout.transfer(i.id,'station','carried'));assert.ok(c.loadout.transfer(i.id,'carried','truck'));}};
  return {state,m,c,load};
}
test('available call can be accepted once; preparation has no response time',()=>{const {m,c}=setup();assert.equal(m.snapshot().phase,'available');assert.equal(m.target(),null);assert.ok(m.accept());assert.equal(m.accept(),false);m.step(50,c);assert.equal(m.snapshot().elapsed,0);assert.deepEqual(m.target(),cfg.target);});
test('departure requires all equipment, boarded firefighter, stopped working truck and no transition',()=>{const {m,c,load}=setup();m.accept();assert.equal(m.deploy(c),false);load();for(const [key,val] of [['driving',false],['busy',true],['health',0]]){const old=c[key];c[key]=val;assert.equal(m.deploy(c),false);c[key]=old;}c.vehicle.speed=3;assert.equal(m.deploy(c),false);c.vehicle.speed=0;c.vehicle.destroyed=true;assert.equal(m.deploy(c),false);c.vehicle.destroyed=false;assert.ok(m.deploy(c));});
test('response clock counts only after departure; outside target does not complete',()=>{const {m,c,load}=setup();load();m.accept();m.deploy(c);m.step(65,c);assert.equal(m.snapshot().elapsed,65);assert.equal(formatResponseTime(m.snapshot().elapsed),'01:05');assert.equal(m.snapshot().phase,'responding');});
test('arrival requires stopped truck in target and firefighter driving, with equipment',()=>{const {m,c,load}=setup();load();m.accept();m.deploy(c);Object.assign(c.vehicle,{x:cfg.target.x,y:cfg.target.y,speed:30});m.step(1,c);assert.equal(m.snapshot().phase,'responding');c.vehicle.speed=0;c.driving=false;m.step(1,c);assert.equal(m.snapshot().phase,'responding');c.driving=true;c.loadout.transfer('hose-1','truck','carried');m.step(1,c);assert.equal(m.snapshot().phase,'responding');c.loadout.transfer('hose-1','carried','truck');c.vehicle.health=54;c.health=78;m.step(1,c);assert.deepEqual(m.snapshot(),{phase:'complete',elapsed:4,report:{elapsed:4,condition:54,health:78,message:cfg.report}});m.step(60,c);assert.equal(m.snapshot().elapsed,4);assert.equal(m.target(),null);});
test('incapacitation or disabled vehicle fails active calls; reset restores call',()=>{for(const reason of ['person','vehicle']){const {m,c,state}=setup();m.accept();if(reason==='person')c.health=0;else c.vehicle.destroyed=true;m.step(1,c);assert.equal(m.snapshot().phase,'failed');state.reset();assert.equal(m.snapshot().phase,'available');assert.equal(m.target(),null);}});
test('new call preserves loadout when dispatch alone is reset',()=>{const {m,c,load}=setup();load();m.accept();m.deploy(c);m.reset();assert.equal(c.loadout.progress(),4);assert.equal(m.snapshot().phase,'available');});
test('editable target is in map and reachable by a truck from road',()=>{assert.equal(cfg.map,map.id);assert.ok(cfg.required.every(w=>loadoutCfg.items.some(i=>i.word===w)));const t=cfg.target;assert.ok(!collides({x:t.x,y:t.y,angle:0},map.vehicle,map.world,obstacleList(map)));assert.ok(map.roads.some(r=>t.x>=r.x&&t.x<=r.x+r.w&&t.y+t.radius>=r.y&&t.y<=r.y+r.h));});

const rescue=json('missions/courtyard-rescue.json');
function rescueCall(){
  const {c}=setup();
  const m=createGameState(loadoutCfg,[cfg,rescue]).dispatch;
  assert.ok(m.select(rescue.id));
  assert.ok(m.accept());
  assert.equal(m.select(cfg.id),false);
  assert.equal(m.deploy(c),false);
  const radio=loadoutCfg.items.find(i=>i.word==='radio');
  c.loadout.transfer(radio.id,'station','truck');
  assert.ok(m.deploy(c));
  m.step(1,c);
  assert.equal(m.snapshot().phase,'responding');
  Object.assign(c.vehicle,rescue.target);
  m.step(1,c);
  assert.equal(m.snapshot().rescue,'searching');
  assert.equal(m.interact(c),false);
  c.driving=false;
  c.person={...rescue.rescue.casualty};
  assert.ok(m.interact(c));
  return {m,c};
}
test('rescue requires pickup, safe area and report submission, then can be replayed',()=>{
  const {m,c}=rescueCall();
  assert.equal(m.target(),rescue.rescue.safe);
  assert.equal(m.submit(c),false);
  assert.equal(m.interact(c),false);
  c.person={...rescue.rescue.safe};
  assert.ok(m.interact(c));
  assert.equal(m.snapshot().phase,'reporting');
  assert.ok(m.submit(c));
  assert.equal(m.snapshot().report.rescued,1);
  assert.equal(m.snapshot().report.message,rescue.report);
  m.reset();
  assert.equal(m.snapshot().rescue,undefined);
  assert.ok(m.accept());
  assert.equal(m.config.id,rescue.id);
});
test('incapacitation fails a rescue even while carrying the casualty',()=>{
  const {m,c}=rescueCall();
  c.health=0;m.step(1,c);
  assert.equal(m.snapshot().phase,'failed');
  assert.equal(m.target(),null);
  assert.equal(m.interact(c),false);
});
