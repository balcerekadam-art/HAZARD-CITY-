import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TrafficSimulation,vehicleBounds,overlaps} from '../engine/traffic.js';
import {makeVehicle,stepVehicle,collides,obstacleList} from '../engine/vehicle.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const traffic=JSON.parse(readFileSync(new URL('../data/traffic/the-heart.json',import.meta.url),'utf8'));
test('combined driving, traffic, collisions and emergency yielding stay non-penetrating',()=>{
  let v=makeVehicle(map);const scenery=obstacleList(map);let sim=new TrafficSimulation(traffic,map,scenery);
  const combinations=[{forward:true},{forward:true,right:true},{reverse:true},{forward:true,left:true},{forward:true},{handbrake:true},{reverse:true,left:true}];
  let totalHits=0;
  for(let n=0;n<45*120;n++){
    const input=combinations[Math.floor(n/220)%combinations.length];
    stepVehicle(v,input,1/120,map.vehicle,map.world,[...scenery,...sim.collisionBodies]);
    sim.step(1/120,v,map.vehicle,{beacons:true,siren:true});
    assert.ok(!collides(v,map.vehicle,map.world,[...scenery,...sim.collisionBodies]),'player overlap at tick '+n);
    assert.ok(v.health>=0&&v.health<=100);
    if(v.impact)totalHits++;
    if(n%60===0){
      const boxes=sim.obstacles;
      for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.ok(!overlaps(boxes[i],boxes[j]),'traffic overlap');
      for(const car of sim.cars)assert.ok(!collides(car,car,map.world,scenery),'civilian scenery overlap');
    }
    if(v.destroyed){v=makeVehicle(map);sim=new TrafficSimulation(traffic,map,scenery);}
  }
  assert.ok(totalHits>0,'stress test includes collisions');
});
