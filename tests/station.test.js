import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFleet,upgradeFire} from '../engine/station.js';
import {createDispatch} from '../engine/dispatch.js';
const json=path=>JSON.parse(readFileSync(new URL('../data/'+path+'.json',import.meta.url)));
const shop=json('career/station-shop'),mission=json('missions/first-fire');

test('dispatch uses upgraded tank, hose length and pump flow',()=>{
  const owned=['tank','hose','pump'];
  const dispatch=createDispatch(mission,null,fire=>upgradeFire(fire,{owned},shop.catalogue));
  const c={driving:true,health:100,vehicle:{...mission.target,speed:0,angle:0,driftX:0,driftY:0},
    loadout:{list:slot=>slot==='truck'?mission.required.map(word=>({word})):[{word:'hose'}]},
    dimensions:json('maps/the-heart').vehicle};
  dispatch.accept();assert.ok(dispatch.deploy(c));dispatch.step(1,c);
  assert.equal(dispatch.fire.snapshot().water,150);
  assert.equal(dispatch.fire.snapshot().attack.limit,225);
  c.driving=false;c.person={x:1530,y:795};
  assert.ok(dispatch.fire.connect(c));c.spray=true;dispatch.step(1,c);
  assert.equal(dispatch.fire.snapshot().water,138);
});

test('each engine has independent condition and servicing clears damage',()=>{
  const fleet=createFleet(),vehicle={health:35,destroyed:false,damageRegions:{'front-left':65}};
  fleet.switchUnit(vehicle,'Unit 01','Unit 02');
  assert.equal(vehicle.health,100);
  vehicle.health=80;
  fleet.switchUnit(vehicle,'Unit 02','Unit 01');
  assert.equal(vehicle.health,35);
  assert.equal(vehicle.damageRegions['front-left'],65);
  fleet.service(vehicle);
  assert.equal(vehicle.health,100);
  assert.deepEqual(vehicle.damageRegions,{});
  fleet.switchUnit(vehicle,'Unit 01','Unit 02');
  assert.equal(vehicle.health,80);
});
