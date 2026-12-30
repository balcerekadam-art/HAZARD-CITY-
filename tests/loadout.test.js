import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameState} from '../engine/game-state.js';
import {nearCompartment} from '../engine/loadout.js';
import {createPersonHealth,movingCarImpact} from '../engine/person-health.js';
import {footConfig,stepPedestrian,pedestrianBody} from '../engine/pedestrian.js';
import {TrafficSimulation,sampleRoute} from '../engine/traffic.js';
import {collides} from '../engine/collision.js';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url)));
const cfg=read('data/equipment/loadout-01.json'),map=read('data/maps/the-heart.json'),station=read('data/maps/station-01.json'),words=read('data/education/station-vocab.json'),traffic=read('data/traffic/the-heart.json');
const foot={...footConfig,...map.pedestrian};
test('editable equipment links to existing fixtures and vocabulary; no duplicate IDs',()=>{
  assert.equal(new Set(cfg.items.map(i=>i.id)).size,cfg.items.length);
  for(const item of cfg.items){assert.ok(station.fixtures.some(f=>f.id===item.fixture&&f.vocabulary===item.word));assert.ok(words.entries.some(w=>w.id===item.word));}
  assert.ok(cfg.required.every(w=>cfg.items.some(i=>i.word===w)));
});
test('take, carry capacity, drop, pick up, store, retrieve, return and reset conserve stock',()=>{
  const state=createGameState(cfg),l=state.loadout;
  assert.ok(l.transfer('hose-1','station','carried'));assert.ok(!l.transfer('hose-1','station','carried'));
  assert.ok(l.transfer('scba-1','station','carried'));assert.ok(!l.transfer('radio-1','station','carried'));
  assert.ok(l.transfer('hose-1','carried','ground',{location:'INTERIOR',x:10,y:15}));
  assert.equal(l.nearby('CITY',{x:10,y:15}).length,0);assert.equal(l.nearby('INTERIOR',{x:10,y:15})[0].id,'hose-1');
  assert.ok(l.transfer('hose-1','ground','carried'));assert.ok(l.transfer('hose-1','carried','truck'));assert.equal(l.progress(),1);
  assert.ok(l.transfer('hose-1','truck','carried'));assert.equal(l.progress(),0);assert.ok(l.transfer('hose-1','carried','station'));
  assert.equal(l.snapshot().items.length,cfg.items.length);state.reset();assert.equal(l.list('station').length,4);
});
test('complete loadout across multiple station visits, retrieve one item makes incomplete',()=>{
  const s=createGameState(cfg),l=s.loadout;
  for(const i of cfg.items){s.location='INTERIOR';assert.ok(l.transfer(i.id,'station','carried'));s.location='CITY';assert.ok(l.transfer(i.id,'carried','truck'));}
  assert.equal(l.progress(),4);assert.ok(l.transfer('hose-1','truck','carried'));assert.equal(l.progress(),3);
});
test('compartment accessible from scaled rear and side, not cab front, moving truck or far away',()=>{
  const v={x:100,y:100,angle:0,speed:0,driftX:0,driftY:0};const c={length:58,width:28};
  assert.ok(nearCompartment({x:90,y:120},v,c));assert.ok(!nearCompartment({x:130,y:120},v,c));assert.ok(!nearCompartment({x:30,y:120},v,c));
  assert.ok(!nearCompartment({x:90,y:120},{...v,speed:10},c));assert.ok(nearCompartment({x:50,y:118},v,{length:85,width:32}));
});
test('walking, running, diagonal normalisation, phase continuity and release',()=>{
  const w={x:500,y:500,distance:0,angle:0},r={...w};
  stepPedestrian(w,{right:true},1,foot,map.world,[]);stepPedestrian(r,{right:true,reverse:true,run:true},1,foot,map.world,[]);
  assert.equal(w.distance,foot.speed);assert.ok(Math.abs(r.distance-foot.runSpeed)<1e-8);assert.ok(r.running);
  const phase=r.gaitPhase;stepPedestrian(r,{right:true},.1,foot,map.world,[]);assert.ok(r.gaitPhase>phase);assert.ok(!r.running);
  stepPedestrian(r,{},1,foot,map.world,[]);assert.equal(r.moveSpeed,0);assert.ok(!r.moving);
});
test('injury requires moving vehicle contact; cooldown, depletion and reset',()=>{
  const h=createPersonHealth();assert.equal(h.hit(0),0);assert.equal(h.hit(14),0);
  assert.equal(movingCarImpact({obstacle:{id:'npc',vx:50,vy:0},normal:{x:-1,y:0}}),0);
  const speed=movingCarImpact({obstacle:{id:'npc',vx:50,vy:0},normal:{x:1,y:0}});assert.equal(speed,50);
  assert.ok(h.hit(speed)>0);assert.equal(h.hit(speed),0);h.tick(1.1);assert.ok(h.hit(200)>0);assert.equal(h.value,0);h.reset();assert.equal(h.value,100);
});
test('fast civilian makes contact after sudden pedestrian entry but never overlaps',()=>{
  const sim=new TrafficSimulation(traffic,map,[]);
  const c=sim.cars[0];sim.cars=[c];
  const seg=c.route.segments.find(s=>s.len>180);assert.ok(seg);
  c.s=seg.s+seg.len/2;Object.assign(c,sampleRoute(c.route,c.s),{speed:65});
  const gap=c.length/2+foot.length/2+.1;
  const p={x:c.x+Math.cos(c.angle)*gap,y:c.y+Math.sin(c.angle)*gap,angle:0};
  const h=createPersonHealth(),body={...pedestrianBody(p,foot),onImpact:s=>h.hit(s)};
  const truck={x:50,y:50,angle:0,speed:0};
  assert.ok(!collides(p,foot,map.world,sim.collisionBodies));
  for(let i=0;i<5;i++)sim.step(1/120,truck,map.vehicle,{},body);
  assert.ok(h.value<100,'moving civilian hits a suddenly exposed pedestrian');assert.ok(!collides(p,foot,map.world,sim.collisionBodies));
});
test('pedestrian visible well ahead gives civilian enough time to stop safely',()=>{
  const sim=new TrafficSimulation(traffic,map,[]);const c=sim.cars[0];sim.cars=[c];
  const seg=c.route.segments.find(s=>s.len>180);c.s=seg.s+seg.len/3;Object.assign(c,sampleRoute(c.route,c.s),{speed:45});
  const p={x:c.x+Math.cos(c.angle)*85,y:c.y+Math.sin(c.angle)*85,angle:0};
  let hits=0;const b={...pedestrianBody(p,foot),onImpact:()=>hits++};
  for(let i=0;i<360;i++)sim.step(1/120,{x:50,y:50,angle:0,speed:0},map.vehicle,{},b);
  assert.equal(hits,0);assert.ok(!collides(p,foot,map.world,sim.collisionBodies));
});
test('three distinct paces preserve diagonal speed',()=>{
 for(const [input,speed] of [[{},28],[{brisk:true},64],[{run:true},112]]){
 const p={x:400,y:400,distance:0,angle:0};
 stepPedestrian(p,{...input,right:true,forward:true},1,map.pedestrian,map.world,[]);
 assert.ok(Math.abs(p.distance-speed)<1e-6);
 }
});
