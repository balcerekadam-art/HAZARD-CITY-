import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileRoute,sampleRoute,TrafficSimulation,vehicleBounds,overlaps} from '../engine/traffic.js';
import {zoneContains} from '../engine/road-network.js';
import {contactAt} from '../engine/collision.js';
import {makeVehicle,stepVehicle,collides,obstacleList} from '../engine/vehicle.js';
const map=JSON.parse(readFileSync(new URL('../data/maps/the-heart.json',import.meta.url),'utf8'));
const traffic=JSON.parse(readFileSync(new URL('../data/traffic/the-heart.json',import.meta.url),'utf8'));
const scenery=obstacleList(map),round=map.roundabouts[0];
const far={x:50,y:50,angle:0,speed:0},dt=1/120;
const route=id=>compileRoute(traffic.routes.find(r=>r.id===id),traffic);
const place=(c,s,speed=0)=>Object.assign(c,sampleRoute(c.route,s),{s,speed});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function covered(x,y){
  if(Math.hypot(x-round.x,y-round.y)<round.islandRadius-1e-6)return false;
  return map.roads.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)||
    map.roundabouts.some(r=>Math.hypot(x-r.x,y-r.y)<=r.outerRadius)||
    map.roadLinks.some(l=>l.points.slice(1).some(([u,v],i)=>{
      const [a,b]=l.points[i],p=clamp(((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2),0,1);
      return Math.hypot(x-a-p*(u-a),y-b-p*(v-b))<=l.width/2;
    }));
}
test('all route footprints stay within the drivable road surface, including bends',()=>{
  for(const def of traffic.routes){
    const r=compileRoute(def,traffic);
    for(let s=0;s<r.length;s+=3){
      const p=sampleRoute(r,s),co=Math.cos(p.angle),si=Math.sin(p.angle);
      for(const a of [-23,0,23])for(const b of [-12,0,12]){
        assert.ok(covered(p.x+a*co-b*si,p.y+a*si+b*co),def.id+' outside roadway at '+s);
      }
    }
  }
});
test('right, straight and left roundabout routes travel anticlockwise and use different exits',()=>{
  const junction=traffic.intersections.find(j=>j.id===round.id);
  assert.equal(junction.x,round.x);assert.equal(junction.y,round.y);assert.equal(junction.outerRadius,round.outerRadius);
  const lengths=[];
  for(const id of ['south-west','through-centre','left-turn-loop']){
    const r=route(id),z=r.zones.find(z=>z.kind==='roundabout');
    lengths.push(z.span);
    const angles=[];
    for(let d=0;d<z.span;d+=3){
      const p=sampleRoute(r,z.s+d);
      if(Math.abs(Math.hypot(p.x-round.x,p.y-round.y)-junction.ringRadius)<1.5)angles.push(Math.atan2(p.y-round.y,p.x-round.x));
    }
    assert.ok(angles.length>5);
    for(let k=1;k<angles.length;k++)assert.ok(Math.atan2(Math.sin(angles[k]-angles[k-1]),Math.cos(angles[k]-angles[k-1]))<=.01,id+' reverses circulation');
  }
  assert.ok(lengths[0]+100<lengths[1]&&lengths[1]+100<lengths[2]);
});
test('one-way link is routed forward and a reversed connection is rejected',()=>{
  const r=route('diagonal-loop'),a=traffic.intersections.find(j=>j.id==='A'),b=traffic.intersections.find(j=>j.id==='B');
  const midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
  let nearest={dist:Infinity};
  for(let s=0;s<r.length;s+=2){const p=sampleRoute(r,s),dist=Math.hypot(p.x-midpoint.x,p.y-midpoint.y);if(dist<nearest.dist)nearest={...p,dist};}
  assert.ok(nearest.dist<2);assert.ok(Math.cos(nearest.angle-Math.atan2(b.y-a.y,b.x-a.x))>.99);
  assert.throws(()=>compileRoute({id:'invalid',corners:['E','B','A','N','C']},traffic),/one-way/);
});
test('circular kerb has exact contact normal and the truck cannot cross the island',()=>{
  const o={x:round.x,y:round.y,radius:round.islandRadius};
  const v={...makeVehicle(map),x:round.x-150,y:round.y,angle:0,speed:100};
  const inside={...v,x:round.x-40};
  const hit=contactAt(inside,map.vehicle,map.world,[o]);
  assert.ok(hit&&hit.normal.x<-.99&&Math.abs(hit.normal.y)<.01);
  for(let i=0;i<240;i++){stepVehicle(v,{forward:true},dt,map.vehicle,map.world,[o]);assert.ok(!collides(v,map.vehicle,map.world,[o]));}
  assert.ok(v.x<=round.x-round.islandRadius-map.vehicle.length/2+.1);
  assert.ok(v.health<100);
});
test('civilian waits at the roundabout until circulating player clears it',()=>{
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[traffic.civilianVehicles[4]]},map,scenery);
  const c=sim.cars[0],z=c.route.zones[0];place(c,z.s-40,65);
  const player={x:round.x-100,y:round.y+28,angle:1,speed:0};
  for(let i=0;i<360;i++)sim.step(dt,player,map.vehicle);
  assert.equal(c.waiting,'roundabout');assert.ok(c.s<z.s&&z.s-c.s<1);assert.ok(c.speed<2);
  for(let i=0;i<360;i++)sim.step(dt,far,map.vehicle);
  assert.ok(zoneContains(c.route,z,c.s)||c.s>z.s+z.span);
});
test('circulating civilian has priority over another NPC at the entry',()=>{
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[
    {...traffic.civilianVehicles[4],id:'waiting-car'},
    {...traffic.civilianVehicles[3],id:'circulating-car'}]},map,scenery);
  const [wait,inside]=sim.cars,zw=wait.route.zones[0],zi=inside.route.zones[0];
  place(wait,zw.s-28,60);place(inside,zi.s+160,40);
  let waited=false,entered=false;
  for(let i=0;i<1600;i++){
    sim.step(dt,far,map.vehicle);
    const a=zoneContains(wait.route,zw,wait.s),b=zoneContains(inside.route,zi,inside.s);
    assert.ok(!(a&&b),'two NPCs in one reserved roundabout zone');
    assert.ok(!overlaps(...sim.obstacles));
    waited ||= wait.waiting==='roundabout';entered ||= a;
  }
  assert.ok(waited&&entered);
});
test('diagonal feeder yields to traffic on the main road, then merges',()=>{
  const sim=new TrafficSimulation({...traffic,civilianVehicles:[traffic.civilianVehicles[8]]},map,scenery);
  const c=sim.cars[0],z=c.route.zones[0],j=z.junction;
  place(c,z.s-22,50);
  const player={x:j.x+60,y:j.y+40,angle:0,speed:0};
  for(let i=0;i<240;i++)sim.step(dt,player,map.vehicle);
  assert.equal(c.waiting,'merge');assert.ok(c.s<z.s&&c.speed<2);
  for(let i=0;i<480;i++)sim.step(dt,far,map.vehicle);
  assert.ok(c.s>z.s+40);
});
test('three minutes of network traffic stay clear; all major junctions are used',()=>{
  const sim=new TrafficSimulation(traffic,map,scenery),used=new Set();
  for(let i=0;i<180*120;i++){
    sim.step(dt,far,map.vehicle);
    if(i%30===0){
      const boxes=sim.obstacles;
      for(let j=0;j<boxes.length;j++)for(let k=j+1;k<boxes.length;k++)assert.ok(!overlaps(boxes[j],boxes[k]));
      const circulating=sim.cars.filter(c=>c.route.zones.some(z=>z.kind==='roundabout'&&zoneContains(c.route,z,c.s)));
      assert.ok(circulating.length<=1);
      for(const c of sim.cars){
        assert.ok(!collides(c,c,map.world,scenery),c.id+' scenery collision');
        if(c.route.zones.some(z=>zoneContains(c.route,z,c.s)))used.add(c.route.id);
      }
    }
  }
  assert.ok(used.has('diagonal-loop')&&used.has('through-centre')&&used.has('left-turn-loop'),[...used].join(', '));
});
