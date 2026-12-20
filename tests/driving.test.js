import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeVehicle,stepVehicle,collides,obstacleList} from '../engine/vehicle.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const c=map.vehicle,w=map.world,o=obstacleList(map);
function drive(v,input,seconds,obstacles=o){for(let i=0;i<Math.round(120*seconds);i++)stepVehicle(v,input,1/120,c,w,obstacles);return v;}
test('spawn is clear and map geometry is within bounds',()=>{assert.equal(collides(makeVehicle(map),c,w,o),false);for(const b of map.blocks)assert.ok(b.x>=0&&b.y>=0&&b.x+b.w<=w.width&&b.y+b.h<=w.height);});
test('accelerates progressively, caps speed and coasts',()=>{const v=makeVehicle(map);drive(v,{forward:true},.5,[]);assert.ok(v.speed>0&&v.speed<c.maxForward);drive(v,{forward:true},3,[]);assert.equal(v.speed,c.maxForward);drive(v,{},.5,[]);assert.ok(v.speed<c.maxForward&&v.speed>0);});
test('brakes before reversing, then caps reverse speed',()=>{const v=makeVehicle(map);drive(v,{forward:true},1,[]);drive(v,{reverse:true},.2,[]);assert.ok(v.speed>0);drive(v,{reverse:true},2,[]);assert.equal(v.speed,-c.maxReverse);});
test('steers while moving, reverse steering is opposite',()=>{const a=makeVehicle(map),b=makeVehicle(map);drive(a,{forward:true,right:true},1,[]);drive(b,{reverse:true,right:true},1,[]);assert.ok(a.angle>0&&a.y>map.spawn.y);assert.ok(b.angle<0);});
test('handbrake stops faster than coasting',()=>{const a=makeVehicle(map);drive(a,{forward:true},1,[]);const b={...a};drive(a,{handbrake:true},.4,[]);drive(b,{},.4,[]);assert.equal(a.speed,0);assert.ok(b.speed>0);});
test('cannot penetrate building and can reverse away',()=>{const v={x:570,y:805,angle:-Math.PI/2,speed:0};drive(v,{forward:true},2);assert.equal(v.speed,0);assert.equal(collides(v,c,w,o),false);const y=v.y;drive(v,{reverse:true},1);assert.ok(v.y>y);});
test('world bounds prevent leaving the map even at maximum speed',()=>{const v={x:2160,y:910,angle:0,speed:c.maxForward};drive(v,{forward:true},1,[]);assert.equal(v.speed,0);assert.ok(v.x+c.length/2<=w.width);});
test('rotation cannot push the vehicle into scenery',()=>{const v={x:570,y:780,angle:0,speed:0};assert.ok(!collides(v,c,w,o));drive(v,{forward:true,left:true},.6);assert.ok(!collides(v,c,w,o));});
test('reset state is fresh and deterministic',()=>{const a=makeVehicle(map);drive(a,{forward:true},.5);assert.deepEqual(makeVehicle(map),{...map.spawn,speed:0,collided:false,health:100,destroyed:false,driftX:0,driftY:0,impactCooldown:0,impact:null});});
