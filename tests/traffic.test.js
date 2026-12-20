import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TrafficSimulation,compileRoute,sampleRoute,signalState,vehicleBounds,overlaps} from '../engine/traffic.js';
import {collides,makeVehicle,obstacleList,stepVehicle} from '../engine/vehicle.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const traffic=JSON.parse(readFileSync(new URL('../data/traffic/the-heart.json',import.meta.url),'utf8'));
const staticObstacles=obstacleList(map), player=makeVehicle(map);
test('all civilian paths stay clear of static scenery and contain signal stop lines',()=>{
  for(const def of traffic.routes){
    const r=compileRoute(def,traffic);assert.ok(r.stops.length>=3,def.id+' has sufficient stops');
    for(let s=0;s<r.length;s+=4)assert.ok(!collides(sampleRoute(r,s),{length:46,width:24},map.world,staticObstacles),def.id+' intersects scenery at '+s);
  }
});
test('opposing perpendicular signal phases have clearance and never share green',()=>{
  for(const i of traffic.intersections.filter(i=>!i.kind||i.kind==='signal')){
    const states=new Set();
    for(let t=0;t<45;t+=.1){const ew=signalState(i,t,traffic.signalTiming,'ew'),ns=signalState(i,t,traffic.signalTiming,'ns');assert.ok(ew==='red'||ns==='red');states.add(ew);}
    assert.deepEqual(states,new Set(['green','amber','red']));
  }
});
test('all eleven civilian vehicles spawn clear of each other and the fire engine',()=>{
  const sim=new TrafficSimulation(traffic),p=vehicleBounds(player,map.vehicle.length,map.vehicle.width,1);
  assert.equal(sim.cars.length,11);
  const boxes=sim.obstacles;
  assert.ok(boxes.every(b=>!overlaps(b,p)));
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)assert.ok(!overlaps(boxes[i],boxes[j]),sim.cars[i].id+' and '+sim.cars[j].id+' overlap at spawn');
});
test('a civilian honours a red signal, then proceeds on green',()=>{
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[traffic.civilianVehicles[0]]});
  const c=sim.cars[0],stop=c.route.stops.find(s=>signalState(s.intersection,0,traffic.signalTiming,s.axis)==='red'&&signalState(s.intersection,2,traffic.signalTiming,s.axis)==='red');
  assert.ok(stop);
  c.s=stop.s-35;c.speed=65;Object.assign(c,sampleRoute(c.route,c.s));
  const far={x:50,y:50,angle:0};
  for(let i=0;i<240;i++)sim.step(1/120,far,map.vehicle);
  assert.ok(c.s<stop.s&&stop.s-c.s<1.5,'stopped before the red line');assert.ok(c.speed<2);
  for(let i=0;i<3600;i++)sim.step(1/120,far,map.vehicle);
  assert.ok(Math.abs(c.s-stop.s)>30,'continued after green');
});
test('a civilian stops for a player in its lane and resumes after the player leaves',()=>{
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[traffic.civilianVehicles[0]]});
  const c=sim.cars[0],target=sampleRoute(c.route,c.s+80),blocked={...target,speed:0};
  for(let i=0;i<480;i++){
    sim.step(1/120,blocked,map.vehicle);assert.ok(!overlaps(sim.obstacles[0],vehicleBounds(blocked,map.vehicle.length,map.vehicle.width)));
  }
  assert.ok(c.speed<1);
  const before=c.s;
  for(let i=0;i<360;i++)sim.step(1/120,{x:50,y:50,angle:0},map.vehicle);
  assert.ok(Math.abs(c.s-before)>10);
});
test('traffic keeps moving through several signal cycles without vehicle overlap',()=>{
  const sim=new TrafficSimulation(traffic),initial=sim.snapshot(),p=vehicleBounds(player,map.vehicle.length,map.vehicle.width);
  let signalWait=false,trafficWait=false;
  for(let i=0;i<90*120;i++){
    sim.step(1/120,player,map.vehicle);
    if(i%30===0){
      const boxes=sim.obstacles;
      for(let j=0;j<boxes.length;j++){
        assert.ok(!overlaps(boxes[j],p),sim.cars[j].id+' overlaps player');
        for(let k=j+1;k<boxes.length;k++)assert.ok(!overlaps(boxes[j],boxes[k]),sim.cars[j].id+' overlaps '+sim.cars[k].id);
      }
      signalWait||=sim.cars.some(c=>c.waiting==='signal'&&c.speed<1);
      trafficWait||=sim.cars.some(c=>c.waiting==='traffic'&&c.speed<1);
    }
  }
  assert.ok(signalWait,'at least one red-light stop');
  assert.ok(trafficWait,'at least one congestion stop');
  assert.ok(sim.cars.every((c,i)=>Math.hypot(c.x-initial[i].x,c.y-initial[i].y)>40),'all cars should make meaningful progress');
});
test('player cannot drive through a civilian car',()=>{
  const v={x:570,y:910,angle:0,speed:0};
  const car=vehicleBounds({x:690,y:910,angle:0},42,22);
  for(let i=0;i<240;i++)stepVehicle(v,{forward:true},1/120,map.vehicle,map.world,[car]);
  assert.equal(v.speed,0);assert.ok(v.x+map.vehicle.length/2<=car.x+.01);
});
