import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeVehicle,obstacleList,collides} from '../engine/vehicle.js';
import {footConfig,truckBody,stepPedestrian} from '../engine/pedestrian.js';
import {beginVehicleInteraction,sampleVehicleInteraction,doorCandidates,interactionReservation} from '../engine/vehicle-interaction.js';
import {createGameState,nearestEntrance,nearbyFixture} from '../engine/game-state.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url)));
const station=JSON.parse(readFileSync(new URL('../data/maps/station-01.json',import.meta.url)));
const words=JSON.parse(readFileSync(new URL('../data/education/station-vocab.json',import.meta.url)));
const truck=makeVehicle(map),cfg=map.vehicle,foot={...footConfig,...map.pedestrian},world=map.world;
const obstacles=obstacleList(map);
test('exit opens driver-side cab door, walks continuously out and closes door',()=>{
  const t=beginVehicleInteraction('exit',truck,cfg,foot,world,obstacles);
  assert.ok(t);assert.equal(t.door.side,-1);
  let prev=sampleVehicleInteraction(t).person;
  assert.equal(prev.opacity,0);
  for(let n=1;n<Math.ceil(t.duration*120);n++){
    t.elapsed=n/120;const sample=sampleVehicleInteraction(t);
    assert.ok(Math.hypot(sample.person.x-prev.x,sample.person.y-prev.y)<2);
    assert.ok(sample.door>=0&&sample.door<=1);prev=sample.person;
  }
  t.elapsed=t.duration;const end=sampleVehicleInteraction(t);
  assert.ok(end.done);assert.equal(end.door,0);assert.equal(end.person.opacity,1);
  assert.ok(!collides(end.person,foot,world,[...obstacles,truckBody(truck,cfg)]));
});
test('boarding approaches door and finishes inside cab without teleportation',()=>{
  const outside=doorCandidates(truck,cfg,foot,world,obstacles)[0].outside;
  const person={...outside,y:outside.y-8};
  const t=beginVehicleInteraction('enter',truck,cfg,foot,world,obstacles,person);
  assert.ok(t.approach>0);assert.equal(sampleVehicleInteraction(t).person.y,person.y);
  t.elapsed=t.approach;assert.ok(Math.abs(sampleVehicleInteraction(t).person.y-outside.y)<1e-8);
  t.elapsed=t.duration;assert.equal(sampleVehicleInteraction(t).person.opacity,0);
});
test('alternative door only when clear, blocked cab cannot exit, moving truck cannot exit',()=>{
  const left=doorCandidates(truck,cfg,foot,world,[])[0].outside;
  const block={x:left.x-10,y:left.y-10,w:20,h:20};
  assert.equal(beginVehicleInteraction('exit',truck,cfg,foot,world,[block]).door.side,1);
  const blocks=[block,{x:left.x-10,y:2*truck.y-left.y-10,w:20,h:20}];
  assert.equal(beginVehicleInteraction('exit',truck,cfg,foot,world,blocks),null);
  assert.equal(beginVehicleInteraction('exit',{...truck,speed:30},cfg,foot,world,[]),null);
});
test('boarding through obstacle or far away is rejected, wreck cannot be boarded',()=>{
  const p=doorCandidates(truck,cfg,foot,world,[])[0].outside;
  assert.equal(beginVehicleInteraction('enter',{...truck,destroyed:true},cfg,foot,world,[],p),null);
  assert.equal(beginVehicleInteraction('enter',truck,cfg,foot,world,[],{...p,x:p.x+100}),null);
  assert.equal(beginVehicleInteraction('enter',truck,cfg,foot,world,[{x:p.x-12,y:p.y-2,w:24,h:4}],{...p,y:p.y-15}),null);
  assert.ok(beginVehicleInteraction('exit',{...truck,destroyed:true},cfg,foot,world,[]));
});
test('reservation covers cab path and approach',()=>{
  const t=beginVehicleInteraction('exit',truck,cfg,foot,world,obstacles),r=interactionReservation(t,foot);
  for(const p of [t.door.outside,t.door.inside,t.start]){
    assert.ok(Math.abs(p.x-r.pose.x)+foot.length/2<=r.length/2+1e-8);
    assert.ok(Math.abs(p.y-r.pose.y)+foot.width/2<=r.width/2+1e-8);
  }
});
test('station entrance is accessible only nearby and maps to correct interior',()=>{
  const e=map.entrances[0];assert.equal(nearestEntrance(e.approach,map.entrances).destination,station.id);
  assert.equal(nearestEntrance({x:1000,y:1000},map.entrances),null);
  assert.ok(!collides({...e.approach,angle:0},foot,world,obstacles));
});
test('all interactive fixtures are reachable from station spawn and match draft vocabulary',()=>{
  const obs=[...station.walls,...station.fixtures],w=station.world;
  assert.ok(!collides(station.spawn,foot,w,obs));
  const targets=new Set(station.fixtures.filter(f=>f.vocabulary).map(f=>f.vocabulary));
  assert.deepEqual([...targets].sort(),words.entries.map(e=>e.id).sort());
  const reached=new Set(),visited=new Set(),q=[{x:130,y:315,angle:0}];let exitReachable=false;
  for(let i=0;i<q.length;i++){
    const p=q[i],key=p.x+','+p.y;if(visited.has(key)||collides(p,foot,w,obs))continue;visited.add(key);
    const f=nearbyFixture(p,station.fixtures);if(f)reached.add(f.vocabulary);
    if(Math.hypot(p.x-station.exit.x,p.y-station.exit.y)<=station.exit.range)exitReachable=true;
    for(const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]])q.push({x:p.x+dx,y:p.y+dy,angle:0});
  }
  assert.deepEqual([...reached].sort(),[...targets].sort());assert.ok(exitReachable);
});
test('progress is shared, unique and resettable',()=>{
  const state=createGameState();state.location='INTERIOR';state.visits++;state.inspected.add('hose');state.inspected.add('hose');
  state.location='CITY';assert.deepEqual(state.snapshot(),{location:'CITY',visits:1,inspected:['hose']});
  state.reset();assert.deepEqual(state.snapshot(),{location:'CITY',visits:0,inspected:[]});
});

test('vehicle scale keeps parking centres, changes collision dimensions and cab-side positions',async()=>{
  const {scaleMapVehicles}=await import('../engine/vehicle-scale.js');
  const enlarged=scaleMapVehicles({...map,vehicle:{...cfg,scale:1.2},parkedCars:[{x:100,y:100,w:40,h:20,scale:1.2}]});
  assert.equal(enlarged.vehicle.length,cfg.length*1.2);
  assert.equal(enlarged.vehicle.width,cfg.width*1.2);
  assert.equal(enlarged.vehicle.maxForward,cfg.maxForward);
  assert.equal(enlarged.vehicle.cabDoor.panelLength,cfg.cabDoor.panelLength*1.2);
  assert.deepEqual(enlarged.parkedCars[0],{x:96,y:98,w:48,h:24,scale:1.2});
  const old=doorCandidates(truck,cfg,foot,world,[])[0].outside;
  const next=doorCandidates(truck,enlarged.vehicle,foot,world,[])[0].outside;
  assert.ok(next.x>old.x&&next.y<old.y);
  const wall={x:truck.x+cfg.length/2+1,y:truck.y-5,w:10,h:10};
  assert.ok(!collides(truck,cfg,world,[wall]));
  assert.ok(collides(truck,enlarged.vehicle,world,[wall]));
  assert.throws(()=>scaleMapVehicles({...map,vehicle:{...cfg,scale:0}}));
});
test('cab artwork runs forward and backward, with safe fallback for damaged and alternate side',async()=>{
  const {cabFrame}=await import('../scenes/door-visual.js');
  const t=beginVehicleInteraction('exit',truck,cfg,foot,world,[]);
  const frames=[];
  for(let i=0;i<100;i++){t.elapsed=t.duration*i/100;frames.push(cabFrame(t,100,5));}
  assert.deepEqual([...new Set(frames)],[0,1,2,3,4,null]);
  const enter={...t,kind:'enter',approach:.2,elapsed:.2+t.duration*.6};
  assert.equal(cabFrame(enter,100,5),cabFrame({...t,elapsed:t.duration*.4},100,5));
  assert.equal(cabFrame(t,99,5),null);
  assert.equal(cabFrame({...t,door:{...t.door,side:1}},100,5),null);
  assert.equal(cabFrame(t,100,4),null);
});
