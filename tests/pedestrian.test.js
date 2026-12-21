import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeVehicle,obstacleList,stepVehicle,collides} from '../engine/vehicle.js';
import {footConfig,safeExit,canEnter,stepPedestrian,truckBody,pedestrianBody} from '../engine/pedestrian.js';
import {recordDamage,damageSprite} from '../engine/damage.js';
import {TrafficSimulation} from '../engine/traffic.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url)));
const cfg=map.vehicle,world=map.world,obstacles=obstacleList(map),foot={...footConfig,...map.pedestrian};
const trafficConfig=JSON.parse(readFileSync(new URL('../data/traffic/the-heart.json',import.meta.url)));
test('exit stationary truck safely and re-enter from same location',()=>{
  const truck=makeVehicle(map),p=safeExit(truck,cfg,foot,world,obstacles);
  assert.ok(p);assert.ok(!collides(p,foot,world,[...obstacles,truckBody(truck,cfg)]));
  assert.ok(canEnter(p,truck,cfg,foot,world,obstacles));
  assert.equal(safeExit({...truck,speed:30},cfg,foot,world,obstacles),null);
  assert.equal(safeExit({...truck,driftX:5},cfg,foot,world,obstacles),null);
});
test('blocked exit tries alternate side; surrounded truck cannot eject through obstacles',()=>{
  const truck={...makeVehicle(map),x:500,y:500};
  const first=safeExit(truck,cfg,foot,world,[]);
  const block={x:first.x-9,y:first.y-9,w:18,h:18};
  const alternate=safeExit(truck,cfg,foot,world,[block]);
  assert.ok(alternate.y<truck.y);
  assert.equal(safeExit(truck,cfg,foot,world,[{x:450,y:450,w:100,h:100}]),null);
});
test('walking normalises diagonals and has no inertial drift',()=>{
  const a={x:600,y:600,angle:0,facing:0,distance:0},b={...a};
  stepPedestrian(a,{right:true},1,foot,world,[]);
  stepPedestrian(b,{right:true,reverse:true},1,foot,world,[]);
  assert.ok(Math.abs(a.distance-b.distance)<1e-8);
  assert.equal(a.distance,foot.speed);assert.ok(Math.abs(b.x-b.y)<1e-8);
  stepPedestrian(a,{},1,foot,world,[]);assert.equal(a.x,600+foot.speed);assert.equal(a.moving,false);
});
test('pedestrian swept motion slides along walls, never crosses truck or map edge',()=>{
  const p={x:400,y:400,angle:0,distance:0};
  const wall={x:420,y:0,w:4,h:1000};
  stepPedestrian(p,{right:true,reverse:true},1,{...foot,speed:44},world,[wall]);
  assert.ok(p.x<=414.001&&p.y>420);
  const truck={x:500,y:500,angle:0};
  const q={x:440,y:500,angle:0,distance:0};
  stepPedestrian(q,{right:true},3,{...foot,speed:44},world,[truckBody(truck,cfg)]);
  assert.ok(q.x<=465.001);
  const r={x:10,y:30,angle:0,distance:0};
  stepPedestrian(r,{left:true},1,foot,world,[]);assert.ok(r.x>=6);
});
test('boarding requires proximity, clear approach and undestroyed truck; wreck can be exited',()=>{
  const t=makeVehicle(map),p=safeExit(t,cfg,foot,world,[]);
  assert.ok(!canEnter({...p,x:p.x+100},t,cfg,foot,world,[]));
  assert.ok(!canEnter(p,{...t,destroyed:true},cfg,foot,world,[]));
  assert.ok(!canEnter(p,t,cfg,foot,world,[{x:t.x-20,y:t.y+16,w:40,h:2}]));
  assert.ok(safeExit({...t,destroyed:true},cfg,foot,world,[]));
});
test('traffic reserves pedestrian space without overlap',()=>{
  const t=makeVehicle(map),sim=new TrafficSimulation(trafficConfig,map,obstacles);
  const c=sim.cars[0],p={x:c.x+Math.cos(c.angle)*55,y:c.y+Math.sin(c.angle)*55,angle:0};
  const body=pedestrianBody(p,foot);
  for(let i=0;i<600;i++){
    sim.step(1/120,t,cfg,{},body);
    assert.ok(!collides(p,foot,world,sim.collisionBodies),'civilian must not drive into pedestrian');
  }
});
test('corner damage tracks the strongest hit and severe condition selects heavy sprite',()=>{
  const v=makeVehicle(map),n={x:-1,y:0};
  assert.equal(recordDamage(v,6,n,{x:v.x+25,y:v.y-18,w:8,h:10}),'front-left');
  assert.equal(damageSprite(v),'front-left');
  assert.equal(recordDamage(v,10,n,{x:v.x-35,y:v.y+15,w:8,h:10}),'rear-right');
  assert.equal(damageSprite(v),'rear-right');
  v.health=30;assert.equal(damageSprite(v),'heavy');
  assert.equal(damageSprite(makeVehicle(map)),null);
});
test('actual crash assigns corner damage without changing original impact response',()=>{
  const v={...makeVehicle(map),x:770.98,y:800,speed:150};
  stepVehicle(v,{},1/120,cfg,world,[{x:800,y:700,w:40,h:200}]);
  assert.ok(v.impact?.damage>0);assert.ok(v.damageRegions[v.impact.region]>0);assert.ok(damageSprite(v));
});
