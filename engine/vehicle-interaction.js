// Fixed-step animated boarding; temporary door art is purely visual.
import {collides,sweepMove} from './collision.js?v=007';
import {truckBody} from './pedestrian.js?v=007';
const clamp=v=>Math.max(0,Math.min(1,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const vec=(v,a,b)=>({x:v.x+Math.cos(v.angle)*a-Math.sin(v.angle)*b,y:v.y+Math.sin(v.angle)*a+Math.cos(v.angle)*b});
const pose=(p,facing)=>({...p,angle:0,facing,distance:0,moving:false,opacity:1});
function clearPath(a,b,foot,world,obstacles){
  return !collides({...a,angle:0},foot,world,obstacles)&&!sweepMove({...a,angle:0},b.x-a.x,b.y-a.y,foot,world,obstacles).hit;
}
export function doorCandidates(truck,vehicle,foot,world,obstacles){
  const gap=Math.max(foot.length,foot.width)/Math.SQRT2+3,along=vehicle.length*(vehicle.cabDoor?.along??.29);
  return [-1,1].map(side=>{
    const facing=truck.angle+side*Math.PI/2;
    const inside=vec(truck,along,side*vehicle.width*.19),outside=vec(truck,along,side*(vehicle.width/2+gap));
    return {side,inside:pose(inside,facing),outside:pose(outside,facing)};
  }).filter(d=>!collides(d.outside,foot,world,[...obstacles,truckBody(truck,vehicle)])&&clearPath(d.inside,d.outside,foot,world,obstacles));
}
export function beginVehicleInteraction(kind,truck,vehicle,foot,world,obstacles,person=null){
  if(Math.abs(truck.speed)>2||Math.hypot(truck.driftX,truck.driftY)>2)return null;
  let candidates=doorCandidates(truck,vehicle,foot,world,obstacles);
  if(kind==='enter'){
    if(truck.destroyed||!person)return null;
    candidates=candidates.filter(d=>Math.hypot(person.x-d.outside.x,person.y-d.outside.y)<=foot.enterRange+9&&clearPath(person,d.outside,foot,world,[...obstacles,truckBody(truck,vehicle)]));
    candidates.sort((a,b)=>Math.hypot(person.x-a.outside.x,person.y-a.outside.y)-Math.hypot(person.x-b.outside.x,person.y-b.outside.y));
  }
  const door=candidates[0];if(!door)return null;
  const start=person?{...person}:door.inside;
  const approach=kind==='enter'?Math.hypot(start.x-door.outside.x,start.y-door.outside.y)/foot.speed:0;
  const open=vehicle.cabDoor?.openSeconds??.22,climb=vehicle.cabDoor?.climbSeconds??.5;
  return {kind,door,start,elapsed:0,approach,open,climb,duration:approach+open*2+climb};
}
export function sampleVehicleInteraction(t){
  const {kind,door,start,approach,open,climb}=t,e=t.elapsed;
  const towards=door.outside.facing+Math.PI;
  if(e<approach){
    const f=clamp(e/approach),x=lerp(start.x,door.outside.x,f),y=lerp(start.y,door.outside.y,f);
    return {door:0,person:{...start,x,y,moving:true,opacity:1,facing:Math.atan2(door.outside.y-start.y,door.outside.x-start.x),distance:start.distance+Math.hypot(x-start.x,y-start.y)}};
  }
  const time=e-approach;
  const opening=clamp(time/open),crossing=clamp((time-open)/climb),closing=clamp((time-open-climb)/open);
  const f=ease(kind==='exit'?crossing:1-crossing);
  const distance=Math.hypot(door.outside.x-door.inside.x,door.outside.y-door.inside.y);
  return {door:ease(opening)*(1-ease(closing)),person:{...door.outside,
    x:lerp(door.inside.x,door.outside.x,f),y:lerp(door.inside.y,door.outside.y,f),
    facing:kind==='exit'?door.outside.facing:towards,moving:crossing>0&&crossing<1,distance:(start.distance??0)+crossing*distance,
    opacity:clamp(f*3)},done:e>=t.duration};
}
export function interactionReservation(t,foot){
  const p=[t.start,t.door.inside,t.door.outside],xs=p.map(x=>x.x),ys=p.map(x=>x.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  return {pose:{x:(minX+maxX)/2,y:(minY+maxY)/2,angle:0},length:maxX-minX+foot.length,width:maxY-minY+foot.width};
}
