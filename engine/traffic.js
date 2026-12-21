// Original, deterministic arcade traffic. Route geometry and timings are editable JSON.
import {collides} from './collision.js?v=007';
import {vehicleDimensions} from './vehicle-scale.js?v=007';
import {buildRoutePoints,zoneContains} from './road-network.js?v=007';
const mod = (x,n) => ((x%n)+n)%n;
const approach = (v,target,d) => v<target?Math.min(v+d,target):Math.max(v-d,target);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const add = (a,b,k=1) => ({x:a.x+b.x*k,y:a.y+b.y*k});
const DIMENSIONS = {compact:{length:35,width:20},estate:{length:43,width:22},van:{length:46,width:24}};
const BRAKE=170, ACCEL=66, GAP=5;

export function signalState(intersection,time,timing,axis) {
  const {green,amber,allRed}=timing, half=green+amber+allRed;
  const phase=mod(time+intersection.offset,2*half);
  const local=phase-(axis==='ns'?half:0);
  return local>=0&&local<green?'green':local>=green&&local<green+amber?'amber':'red';
}

function entryFraction(a,b,box) {
  // Liang–Barsky line clipping, returns the first point entering a rectangle.
  if(a.x>=box.x&&a.x<=box.x+box.w&&a.y>=box.y&&a.y<=box.y+box.h)return null;
  let lo=0,hi=1;
  for(const [p,q] of [[a.x-b.x,a.x-box.x],[b.x-a.x,box.x+box.w-a.x],[a.y-b.y,a.y-box.y],[b.y-a.y,box.y+box.h-a.y]]){
    if(Math.abs(p)<1e-8){if(q<0)return null;continue;}
    const r=q/p;
    if(p<0)lo=Math.max(lo,r);else hi=Math.min(hi,r);
    if(lo>hi)return null;
  }
  return lo;
}

export function compileRoute(def,traffic) {
  const {points,zones:zoneDefs}=buildRoutePoints(def,traffic);
  let length=0;
  const segments=points.map((a,i)=>{
    const b=points[(i+1)%points.length],len=distance(a,b),s=length;length+=len;
    return {a,b,len,s,angle:Math.atan2(b.y-a.y,b.x-a.x)};
  });
  const stops=[];
  for(const intersection of traffic.intersections){
    if(intersection.kind&&intersection.kind!=='signal')continue;
    const h=intersection.halfSize+28;
    const box={x:intersection.x-h,y:intersection.y-h,w:2*h,h:2*h};
    for(const seg of segments){
      const frac=entryFraction(seg.a,seg.b,box);
      if(frac===null)continue;
      stops.push({intersection,axis:Math.abs(seg.b.x-seg.a.x)>Math.abs(seg.b.y-seg.a.y)?'ew':'ns',s:seg.s+frac*seg.len});
    }
  }
  stops.sort((a,b)=>a.s-b.s);
  const zones=zoneDefs.map(z=>({...z,s:segments[z.startIndex].s,span:segments[z.endIndex].s-segments[z.startIndex].s,speed:z.speed??z.junction.speed}));
  return {id:def.id,length,segments,stops,zones};
}
export function sampleRoute(route,s) {
  s=mod(s,route.length);
  const seg=route.segments.find(x=>s<x.s+x.len)||route.segments.at(-1),t=(s-seg.s)/seg.len;
  // Look a few pixels ahead and behind for a smooth heading on rounded corners.
  const at=d=>{d=mod(d,route.length);const q=route.segments.find(x=>d<x.s+x.len)||route.segments.at(-1);return add(q.a,{x:q.b.x-q.a.x,y:q.b.y-q.a.y},(d-q.s)/q.len);};
  const before=at(s-5),after=at(s+5);
  return {x:seg.a.x+(seg.b.x-seg.a.x)*t,y:seg.a.y+(seg.b.y-seg.a.y)*t,angle:Math.atan2(after.y-before.y,after.x-before.x)};
}
export function vehicleBounds(v,length,width,pad=0) {
  const c=Math.abs(Math.cos(v.angle)),s=Math.abs(Math.sin(v.angle)),w=c*length+s*width+pad*2,h=s*length+c*width+pad*2;
  return {x:v.x-w/2,y:v.y-h/2,w,h};
}
export const overlaps=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;

// Offset from the route; steering follows the tangent of a distance-based S-curve.
export function shiftedPose(route,s,lateral=0,slope=0){
  const pos=sampleRoute(route,s);
  return {...pos,x:pos.x-Math.sin(pos.angle)*lateral,y:pos.y+Math.cos(pos.angle)*lateral,angle:pos.angle+Math.atan(slope)};
}
// A manoeuvre only advances with forward route travel, never with elapsed time.
function manoeuvrePose(car,d,plan=car.manoeuvre){
  if(!plan)return {...shiftedPose(car.route,car.s+d,car.lateral),lateral:car.lateral};
  const u=Math.min(1,(plan.progress+d)/plan.distance),change=plan.to-plan.from;
  const lateral=plan.from+change*u*u*(3-2*u);
  const slope=change*6*u*(1-u)/plan.distance;
  return {...shiftedPose(car.route,car.s+d,lateral,slope),lateral};
}
export function approachDetected(car,player,emergency,settings){
  if(!settings||!emergency?.beacons||!emergency?.siren||player.destroyed)return false;
  const speed=player.speed||0;if(Math.abs(speed)<settings.minimumApproachSpeed)return false;
  const heading=car.route?sampleRoute(car.route,car.s).angle:car.angle;
  const ux=Math.cos(heading),uy=Math.sin(heading);
  const dx=player.x-car.x,dy=player.y-car.y,along=dx*ux+dy*uy,lateral=Math.abs(-dx*uy+dy*ux);
  if(Math.hypot(dx,dy)>settings.range||lateral>settings.lateralTolerance)return false;
  const playerDirection=(Math.cos(player.angle)*ux+Math.sin(player.angle)*uy)*Math.sign(speed);
  // Same-direction traffic sees the truck behind; opposing traffic sees it approaching.
  if(along<0&&playerDirection>.65)return Math.abs(speed)*playerDirection>car.speed+3||along> -110;
  return along>0&&playerDirection<-.65;
}

export class TrafficSimulation{
  constructor(config,map=null,staticObstacles=[]){
    this.config=config;this.map=map;this.staticObstacles=staticObstacles;this.time=0;this.routes=new Map(config.routes.map(def=>[def.id,compileRoute(def,config)]));
    this.cars=config.civilianVehicles.map(def=>{
      const route=this.routes.get(def.route);if(!route)throw new Error('Unknown civilian route '+def.route);
      const s=def.offset*route.length,dim=vehicleDimensions(DIMENSIONS[def.kind]||DIMENSIONS.compact,def.scale??config.vehicleScales?.[def.kind]??1);
      return {...def,...dim,maxSpeed:def.speed,route,s,speed:0,waiting:'clear',lateral:0,manoeuvre:null,vx:0,vy:0,awareness:0,yieldHold:0,yielding:false,
        behaviour:def.behaviour||'average',...sampleRoute(route,s)};
    });
  }
  get obstacles(){return this.cars.map(c=>vehicleBounds(c,c.length,c.width));}
  get collisionBodies(){return this.cars.map(c=>({pose:c,length:c.length,width:c.width,vx:c.vx,vy:c.vy,id:c.id}));}
  step(dt,player,playerConfig,emergency={beacons:false,siren:false},foot=null) {
    this.time+=dt;
    const playerBox=vehicleBounds(player,playerConfig.length,playerConfig.width,1);
    const impactFoot=typeof foot?.onImpact==='function'?foot:null;
    const footBox=foot&&!impactFoot?vehicleBounds(foot.pose,foot.length,foot.width,2):null;
    // Sequential reservations mean two cars cannot occupy the same space in one tick.
    const boxes=this.cars.map(c=>vehicleBounds(c,c.length,c.width));
    for(let i=0;i<this.cars.length;i++){
      const c=this.cars[i],route=c.route,settings=this.config.yielding;
      const occupied=b=>overlaps(b,playerBox)||(footBox&&overlaps(b,footBox))||boxes.some((o,j)=>j!==i&&overlaps(b,o));
      const safePose=pose=>!occupied(vehicleBounds(pose,c.length,c.width))&&(!this.map||!collides(pose,c,this.map.world,this.staticObstacles));
      const base=sampleRoute(route,c.s);
      const aheadToStop=Math.min(...[...route.stops,...route.zones].map(stop=>mod(stop.s-c.s,route.length)));
      const awayFromJunction=!settings||this.config.intersections.every(j=>Math.hypot(base.x-j.x,base.y-j.y)>Math.max(settings.junctionBuffer,j.entryDistance??0));
      if(settings){
        const sees=approachDetected(c,player,emergency,settings);
        const delay=settings.reactions[c.behaviour]??settings.reactions.average;
        if(sees){c.awareness=Math.min(delay,c.awareness+dt);if(c.awareness>=delay)c.yieldHold=settings.holdSeconds;}
        else{c.awareness=0;c.yieldHold=Math.max(0,c.yieldHold-dt);}
        c.yielding=c.yieldHold>0&&awayFromJunction;
        // Reserve room to both pull over and straighten up before the next junction.
        const span=settings.manoeuvreDistance??60;
        const canStartOut=awayFromJunction&&aheadToStop>2*span+24;
        const canStayOut=awayFromJunction&&aheadToStop>span+20;
        const wantsOut=c.yielding&&c.behaviour!=='panicked'&&(c.lateral>0?canStayOut:canStartOut);
        const target=wantsOut?settings.shift:0;
        if(!c.manoeuvre&&Math.abs(target-c.lateral)>1e-4){
          const plan={from:c.lateral,to:target,progress:0,distance:span};
          // Look at the whole proposed curved path first. A blocked shoulder
          // causes slowing in lane, not sideways clipping or a forced turn.
          let clear=true;
          for(let d=0;d<=span;d+=3){
            if(!safePose(manoeuvrePose(c,d,plan))){clear=false;break;}
          }
          if(clear&&safePose(manoeuvrePose(c,span,plan)))c.manoeuvre=plan;
        }
      }
      let limit=Infinity,reason='clear';
      const horizon=Math.max(16,c.speed*c.speed/(2*BRAKE)+16);
      for(const stop of route.stops){
        const ahead=mod(stop.s-c.s,route.length);
        if(ahead<=horizon+2&&signalState(stop.intersection,this.time,this.config.signalTiming,stop.axis)!=='green'&&ahead<limit){
          limit=Math.max(0,ahead-.15);reason='signal';
        }
      }
      // Controlled merge zones. Circulating roundabout traffic gets precedence.
      // Initial conservative reservation: only one NPC enters each circle at a time.
      let zoneLimit=Infinity;
      for(const zone of route.zones){
        const ahead=mod(zone.s-c.s,route.length),inside=zoneContains(route,zone,c.s);
        if(inside)zoneLimit=Math.min(zoneLimit,zone.speed);
        else if(ahead<160)zoneLimit=Math.min(zoneLimit,Math.sqrt(zone.speed**2+2*BRAKE*ahead));
        if(inside||ahead>horizon+2)continue;
        const j=zone.junction;
        const busy=zone.kind==='roundabout'?
          this.cars.some(other=>other!==c&&other.route.zones.some(z=>z.junction.id===j.id&&zoneContains(other.route,z,other.s)))||
          Math.hypot(player.x-j.x,player.y-j.y)<j.outerRadius+15:
          this.cars.some(other=>other!==c&&Math.hypot(other.x-j.x,other.y-j.y)<108)||
          Math.hypot(player.x-j.x,player.y-j.y)<108;
        if(busy&&ahead<limit){limit=Math.max(0,ahead-.15);reason=zone.kind==='roundabout'?'roundabout':'merge';}
      }
      // An offset car that cannot rejoin yet must wait before the junction.
      if(settings&&c.lateral>0&&!c.manoeuvre&&aheadToStop<=settings.manoeuvreDistance+20){
        limit=Math.min(limit,Math.max(0,aheadToStop-8));reason='traffic';
      }
      // Look along the actual curved path rather than merely ahead of the current heading.
      for(let d=0;d<=horizon+5;d+=5){
        const pose=manoeuvrePose(c,d);
        if(occupied(vehicleBounds(pose,c.length,c.width,GAP))||(pose.lateral&&this.map&&collides(pose,c,this.map.world,this.staticObstacles))){
          if(d<limit){limit=Math.max(0,d-5);reason='traffic';}
          break;
        }
      }
      // A pedestrian who suddenly enters a lane can be hit before braking finishes.
      // Keep other vehicle and cab-animation reservations unchanged.
      let footDistance=Infinity;
      if(impactFoot&&Math.hypot(c.x-impactFoot.pose.x,c.y-impactFoot.pose.y)<horizon+c.length+25){
        for(let d=0;d<=horizon+5;d+=2){
          if(collides(manoeuvrePose(c,d),c,this.map?.world??{width:1e9,height:1e9},[impactFoot])){footDistance=d;break;}
        }
      }
      c.footReaction=Number.isFinite(footDistance)?(c.footReaction??0)+dt:0;
      if(c.footReaction>=.24){limit=Math.min(limit,Math.max(0,footDistance-2));reason=Number.isFinite(footDistance)?'pedestrian':reason;}
      const yieldLimit=c.manoeuvre?settings.manoeuvreSpeed:(c.yielding?(c.behaviour==='panicked'?0:settings.slowSpeed):Infinity);
      const target=Math.min(c.maxSpeed,yieldLimit,zoneLimit,Number.isFinite(limit)?Math.sqrt(2*BRAKE*limit):Infinity);
      c.speed=approach(c.speed,target,(target<c.speed?BRAKE:ACCEL)*dt);
      const travel=Math.min(c.speed*dt,limit);
      const nextS=mod(c.s+travel,route.length),next=manoeuvrePose(c,travel);
      const nextBox=vehicleBounds(next,c.length,c.width);
      if(impactFoot&&collides(next,c,this.map?.world??{width:1e9,height:1e9},[impactFoot])){impactFoot.onImpact(c.speed,c.id);c.speed=0;c.vx=0;c.vy=0;c.waiting='pedestrian';continue;}
      if(!safePose(next)){c.speed=0;c.vx=0;c.vy=0;c.waiting='traffic';continue;}
      const vx=(next.x-c.x)/dt,vy=(next.y-c.y)/dt;
      Object.assign(c,next,{s:nextS,vx,vy,waiting:reason==='clear'&&(c.yielding||c.manoeuvre)?'yielding':reason});
      if(c.manoeuvre){
        c.manoeuvre.progress+=travel;
        if(c.manoeuvre.progress>=c.manoeuvre.distance)c.manoeuvre=null;
      }
      if(travel+1e-6<c.speed*dt)c.speed=0;
      boxes[i]=nextBox;
    }
  }
  snapshot(){
    return this.cars.map(c=>({id:c.id,x:c.x,y:c.y,angle:c.angle,speed:c.speed,waiting:c.waiting,s:c.s,route:c.route.id,behaviour:c.behaviour,lateral:c.lateral,yielding:c.yielding,manoeuvring:!!c.manoeuvre}));
  }
}
