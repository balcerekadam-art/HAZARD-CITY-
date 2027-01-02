import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildCity,districtAt} from '../engine/city-map.js';
import {collides,obstacleList} from '../engine/vehicle.js';
import {compileRoute} from '../engine/traffic.js';
import {clearSegment} from '../engine/hose.js';
import {createDispatch} from '../engine/dispatch.js';
import {createCareer,careerKey} from '../engine/career.js';
const json=path=>JSON.parse(readFileSync(new URL('../data/'+path+'.json',import.meta.url)));
const base=json('maps/the-heart'),oldTraffic=json('traffic/the-heart'),config=json('career/progression');
const {map,traffic,missions}=buildCity(base,oldTraffic,json('maps/hazardovice'));
const touches=(a,b)=>a.x<=b.x+b.w&&a.x+a.w>=b.x&&a.y<=b.y+b.h&&a.y+a.h>=b.y;
const obstacles=obstacleList(map);
test('the original map and traffic are retained and road rectangles connect all six districts',()=>{
  assert.equal(map.base,base);
  assert.deepEqual(map.spawn,base.spawn);
  assert.deepEqual(traffic.routes.slice(0,oldTraffic.routes.length),oldTraffic.routes);
  assert.equal(map.world.width*map.world.height,6*base.world.width*base.world.height);
  const roadSet=new Set([map.roads[1]]);
  for(const _ of map.roads)for(const road of map.roads){
    if([...roadSet].some(other=>touches(road,other)))roadSet.add(road);
  }
  for(const district of map.districts){
    assert.ok(district.roads.some(r=>roadSet.has(r)),district.name);
    assert.equal(districtAt(map.districts,{x:district.x+1,y:district.y+1}),district);
  }
  for(const [x,y,angle] of [[2200,923,0],[4400,923,0],[373,1600,Math.PI/2],
    [2573,1600,Math.PI/2],[4773,1600,Math.PI/2],[2200,2523,0],[4400,2523,0]]){
    assert.ok(!collides({x,y,angle},map.vehicle,map.world,obstacles),`blocked seam at ${x},${y}`);
  }
  for(const route of traffic.routes.slice(oldTraffic.routes.length))assert.ok(compileRoute(route,traffic).length>0);
});
test('new incidents have clear arrival, walking and hose access and configurable rewards',()=>{
  assert.equal(missions.length,5);
  for(const mission of missions){
    const t=mission.target;
    assert.ok(map.roads.some(r=>touches(r,{...t,w:0,h:0})),mission.id);
    assert.ok(!collides({...t,angle:0},map.vehicle,map.world,obstacles),mission.id);
    const p={x:t.x,y:t.y-58};
    assert.ok(clearSegment(t,p,map.blocks),mission.id);
    if(mission.fire){
      assert.ok(Math.hypot(p.x-mission.fire.x,p.y-mission.fire.y)<=mission.fire.range);
      assert.ok(Math.hypot(p.x-t.x,p.y-t.y)<=mission.fire.lineLength);
      assert.ok(clearSegment(p,mission.fire,map.blocks));
    }else{
      assert.ok(clearSegment(p,mission.rescue.casualty,map.blocks));
      assert.ok(clearSegment(mission.rescue.casualty,mission.rescue.safe,map.blocks));
    }
    assert.ok(config.rewards[mission.id].xp>0);
    assert.ok(config.rewards[mission.id].pln>0);
  }
});
test('BUILD 016 saves retain prior rewards and accept rewards in new districts',()=>{
  const existing={version:1,name:'Ada',history:[{id:'prior',mission:'first-fire',title:'First fire',
    outcome:'complete',date:'2027-01-01T00:00:00.000Z',xp:120,pln:450}]};
  const career=createCareer(config,{getItem(key){assert.equal(key,careerKey);return JSON.stringify(existing);},setItem(){}});
  assert.ok(career.load());
  for(const mission of missions)assert.ok(career.record(mission.id,mission,'complete'));
  assert.equal(career.snapshot().completed,6);
  assert.equal(career.snapshot().history[0].pln,450);
});

test('all seven training incidents can be completed with published coordinates',()=>{
  for(const mission of [json('missions/first-fire'),json('missions/courtyard-rescue'),...missions]){
    const dispatch=createDispatch(mission);
    const c={driving:true,health:100,dimensions:map.vehicle,blocks:map.blocks,
      vehicle:{...mission.target,angle:0,speed:0,driftX:0,driftY:0,health:100},
      loadout:{list:slot=>slot==='truck'?mission.required.map(word=>({word})):[{word:'hose'}]}};
    dispatch.accept();
    assert.ok(dispatch.deploy(c));
    dispatch.step(1,c);
    c.driving=false;
    if(mission.rescue){
      c.person=mission.rescue.casualty;
      assert.ok(dispatch.interact(c));
      c.person=mission.rescue.safe;
      assert.ok(dispatch.interact(c));
      assert.ok(dispatch.submit(c));
    }else{
      c.person={x:c.vehicle.x,y:c.vehicle.y-22};
      assert.ok(dispatch.fire.connect(c));
      if(mission.fire.hydrant){
        c.person=mission.fire.hydrant;
        assert.ok(dispatch.fire.attach(c));
        c.person={x:1620,y:795};
      }else c.person={x:c.vehicle.x,y:c.vehicle.y-58};
      c.spray=true;
      for(let i=0;i<7200&&dispatch.fire;i++)dispatch.step(1/120,c);
    }
    assert.equal(dispatch.snapshot().phase,'complete',mission.id);
  }
});
