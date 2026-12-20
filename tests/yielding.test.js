import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TrafficSimulation,approachDetected,sampleRoute,vehicleBounds,overlaps} from '../engine/traffic.js';
import {collides,obstacleList} from '../engine/vehicle.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const traffic=JSON.parse(readFileSync(new URL('../data/traffic/the-heart.json',import.meta.url),'utf8'));
const scenery=obstacleList(map), active={beacons:true,siren:true};
function one(behaviour='attentive',extra=[]){
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[{...traffic.civilianVehicles[0],behaviour}]},map,[...scenery,...extra]);
  const c=sim.cars[0],straight=c.route.segments.reduce((a,b)=>a.len>b.len?a:b);
  c.s=straight.s+straight.len*.35;c.speed=20;Object.assign(c,sampleRoute(c.route,c.s));return {sim,c};
}
function behind(c,dist=100){
  const pose=sampleRoute(c.route,c.s);
  return {...pose,x:pose.x-Math.cos(pose.angle)*dist,y:pose.y-Math.sin(pose.angle)*dist,speed:90};
}
function follow(sim,c,secs,signals=active){
  for(let i=0;i<Math.round(secs*120);i++){
    const player=behind(c);sim.step(1/120,player,map.vehicle,signals);
    assert.ok(!overlaps(sim.obstacles[0],vehicleBounds(player,map.vehicle.length,map.vehicle.width)));
    assert.ok(!collides(c,c,map.world,scenery));
  }
}
test('both beacons and siren required, direction and distance checked',()=>{
  const {c}=one(),p=behind(c),s=traffic.yielding;
  assert.equal(approachDetected(c,p,active,s),true);
  assert.equal(approachDetected(c,p,{beacons:true,siren:false},s),false);
  assert.equal(approachDetected(c,p,{beacons:false,siren:true},s),false);
  assert.equal(approachDetected(c,behind(c,600),active,s),false);
  assert.equal(approachDetected(c,{...p,speed:0},active,s),false);
  assert.equal(approachDetected(c,{...p,angle:p.angle+Math.PI},active,s),false);
  const ahead=behind(c,-100);assert.equal(approachDetected(c,{...ahead,angle:ahead.angle+Math.PI},active,s),true);
});
test('attentive driver moves gradually to roadside and slows, then returns safely',()=>{
  const {sim,c}=one();follow(sim,c,.2);assert.equal(c.lateral,0);
  follow(sim,c,.7);assert.ok(c.lateral>0&&c.lateral<traffic.yielding.shift);
  follow(sim,c,1);assert.ok(c.lateral>=15&&c.speed<=traffic.yielding.slowSpeed+.1);
  assert.equal(c.yielding,true);
  follow(sim,c,2.7,{beacons:false,siren:false});assert.ok(c.lateral<.1&&c.yielding===false);
});
test('different driver types respond at different speeds; panicked driver brakes instead',()=>{
  const a=one('attentive'),b=one('distracted'),p=one('panicked');
  follow(a.sim,a.c,1.3);follow(b.sim,b.c,1.3);follow(p.sim,p.c,2.4);
  assert.ok(a.c.lateral>10);assert.equal(b.c.lateral,0);
  assert.equal(p.c.lateral,0);assert.equal(p.c.speed,0);assert.ok(p.c.yielding);
});
test('cannot move laterally through an occupied shoulder',()=>{
  const {c:initial}=one(),pose=sampleRoute(initial.route,initial.s);
  const ox=pose.x-Math.sin(pose.angle)*18,oy=pose.y+Math.cos(pose.angle)*18;
  const horizontal=Math.abs(Math.cos(pose.angle))>.8;
  const block=horizontal?{x:ox-150,y:oy-3,w:300,h:6}:{x:ox-3,y:oy-150,w:6,h:300};
  const {sim,c}=one('attentive',[block]);follow(sim,c,1.8);
  assert.ok(c.lateral<8);assert.ok(!collides(c,c,map.world,[block]));
});
test('driver cannot begin a lateral shift inside a junction',()=>{
  const {sim,c}=one();
  const near=c.route.stops[0];c.s=near.s+55;Object.assign(c,sampleRoute(c.route,c.s));c.speed=0;
  // Park the emergency vehicle behind while preserving its approach vector in test input.
  for(let i=0;i<60;i++)sim.step(1/120,behind(c,70),map.vehicle,active);
  assert.equal(c.lateral,0);
});
