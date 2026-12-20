import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeVehicle,stepVehicle,impactDamage,performance,collides} from '../engine/vehicle.js';
import {sweepMove} from '../engine/collision.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const c=map.vehicle,w=map.world,wall={x:800,y:100,w:60,h:1400};
const atWall=(speed,angle=0,health=100)=>{
  const ex=Math.abs(Math.cos(angle))*c.length/2+Math.abs(Math.sin(angle))*c.width/2;
  return {...makeVehicle(map),x:wall.x-ex-.03,y:800,angle,speed,health};
};
test('impact damage is normal-speed dependent, light contact is harmless',()=>{
  assert.equal(impactDamage(20,c.impact),0);
  assert.ok(impactDamage(100,c.impact)>0);
  assert.ok(impactDamage(220,c.impact)>impactDamage(100,c.impact)*3);
});
test('head-on collision rebounds, damages, and does not penetrate',()=>{
  const v=atWall(200);
  stepVehicle(v,{},1/120,c,w,[wall]);
  assert.ok(v.collided&&v.impact.damage>30&&v.health<70);
  assert.ok(v.speed<0,'rebound pushes the truck back');
  assert.ok(!collides(v,c,w,[wall]));
});
test('glancing collision slides tangentially and causes substantially less damage',()=>{
  const v=atWall(200,80*Math.PI/180);
  stepVehicle(v,{},1/120,c,w,[wall]);
  assert.ok(v.collided);
  assert.ok(v.health>=95,'a shallow hit is much less damaging');
  assert.ok(v.speed>130,'tangential momentum remains');
  assert.ok(v.y>800&&!collides(v,c,w,[wall]));
});
test('relative velocity increases impact from an opposing moving civilian',()=>{
  const a=atWall(100),b={...a};
  const fixed={pose:{x:830,y:800,angle:0},length:60,width:50,vx:0,vy:0};
  const opposing={...fixed,vx:-80};
  stepVehicle(a,{},1/120,c,w,[fixed]);stepVehicle(b,{},1/120,c,w,[opposing]);
  assert.ok(b.impact.speed>a.impact.speed&&b.health<a.health);
});
test('damage cooldown prevents counting one sustained contact every tick',()=>{
  const v=atWall(210);stepVehicle(v,{},1/120,c,w,[wall]);const health=v.health;
  for(let i=0;i<20;i++){v.speed=210;v.x=atWall(210).x;stepVehicle(v,{},1/120,c,w,[wall]);}
  assert.equal(v.health,health);
});
test('heavy damage lowers available acceleration and capped road speed',()=>{
  const good=makeVehicle(map),bad={...good,health:25};
  for(let i=0;i<300;i++){stepVehicle(good,{forward:true},1/120,c,w,[]);stepVehicle(bad,{forward:true},1/120,c,w,[]);}
  assert.equal(good.speed,c.maxForward);assert.ok(bad.speed<good.speed*.8);
  assert.ok(bad.speed<=c.maxForward*performance(25,c.impact)+1e-6);
});
test('zero condition immobilises the wreck, reset repairs it',()=>{
  const v=atWall(220,0,10);stepVehicle(v,{},1/120,c,w,[wall]);
  assert.equal(v.health,0);assert.equal(v.destroyed,true);const {x,y}=v;
  for(let i=0;i<100;i++)stepVehicle(v,{reverse:true,right:true},1/120,c,w,[wall]);
  assert.equal(v.speed,0);assert.deepEqual({x:v.x,y:v.y},{x,y});
  assert.equal(makeVehicle(map).health,100);assert.equal(makeVehicle(map).destroyed,false);
});
test('swept contact prevents crossing a narrow obstacle during a long displacement',()=>{
  const v={x:600,y:800,angle:0};const thin={x:690,y:750,w:2,h:100};
  const r=sweepMove(v,240,0,c,w,[thin]);
  assert.ok(r.hit&&r.fraction<1);
  assert.ok(r.x+c.length/2<=thin.x+1e-6);
});
