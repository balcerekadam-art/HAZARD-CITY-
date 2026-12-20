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
  follow(sim,c,1.45);assert.ok(c.lateral>=17.9&&c.speed<=traffic.yielding.slowSpeed+.1);
  assert.equal(c.yielding,true);
  follow(sim,c,3.8,{beacons:false,siren:false});assert.ok(c.lateral<.1&&c.yielding===false);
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

test('roadside and return manoeuvres steer along the path of forward motion',()=>{
  const {sim,c}=one();let outward=false,inward=false,travelled=0;
  let previous={...c};
  for(let i=0;i<850;i++){
    const player=behind(c);
    sim.step(1/120,player,map.vehicle,i<300?active:{beacons:false,siren:false});
    const dx=c.x-previous.x,dy=c.y-previous.y,shift=c.lateral-previous.lateral;
    const base=sampleRoute(c.route,c.s);
    if(Math.abs(shift)>1e-5){
      const forward=dx*Math.cos(base.angle)+dy*Math.sin(base.angle);
      assert.ok(forward>0,'lateral movement requires forward travel');
      const heading=Math.atan2(dy,dx);
      assert.ok(Math.cos(heading-c.angle)>.999,'car points in actual direction of travel');
      assert.ok(Math.abs(Math.atan2(Math.sin(c.angle-base.angle),Math.cos(c.angle-base.angle)))<.5,'bounded steering angle');
      if(shift>0){outward=true;travelled+=forward;}else inward=true;
    }
    previous={...c};
  }
  assert.ok(outward&&inward,'both manoeuvres executed');
  assert.ok(travelled>50,'forward distance during pull-over');
  assert.ok(c.lateral<.01);
});
test('a stopped car cannot drift sideways or rotate on the spot midway through a manoeuvre',()=>{
  const {sim,c}=one();follow(sim,c,.85);
  assert.ok(c.manoeuvre&&c.lateral>0&&c.lateral<traffic.yielding.shift);
  c.speed=0;
  const base=sampleRoute(c.route,c.s),box=vehicleBounds(c,c.length,c.width);
  // A vehicle immediately ahead occupies the safety gap, but not the current body.
  const forwardHalf=Math.abs(Math.cos(base.angle))>.8?box.w/2:box.h/2;
  const p={x:c.x+Math.cos(base.angle)*(forwardHalf+map.vehicle.length/2+3),
    y:c.y+Math.sin(base.angle)*(forwardHalf+map.vehicle.length/2+3),angle:base.angle,speed:0};
  const before={x:c.x,y:c.y,angle:c.angle,lateral:c.lateral,s:c.s};
  for(let i=0;i<120;i++)sim.step(1/120,p,map.vehicle,active);
  assert.deepEqual({x:c.x,y:c.y,angle:c.angle,lateral:c.lateral,s:c.s},before);
  assert.equal(c.speed,0);assert.equal(c.vx,0);assert.equal(c.vy,0);
});
