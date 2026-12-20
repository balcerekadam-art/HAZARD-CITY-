// Original, deterministic arcade traffic. Route geometry and timings are editable JSON.
const mod = (x,n) => ((x%n)+n)%n;
const approach = (v,target,d) => v<target?Math.min(v+d,target):Math.max(v-d,target);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const unit = (a,b) => {const d=distance(a,b);return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};};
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
  const centers=def.corners.map(id=>{
    const i=traffic.intersections.find(x=>x.id===id);if(!i)throw new Error('Unknown intersection '+id);return i;
  });
  const corners=centers.map((p,i)=>{
    const inbound=unit(centers[mod(i-1,centers.length)],p),outbound=unit(p,centers[(i+1)%centers.length]);
    return {x:p.x-(inbound.y+outbound.y)*traffic.laneOffset,y:p.y+(inbound.x+outbound.x)*traffic.laneOffset};
  });
  const points=[];
  corners.forEach((corner,i)=>{
    const prev=corners[mod(i-1,corners.length)],next=corners[(i+1)%corners.length];
    const radius=traffic.turnRadius;
    const a=add(corner,unit(corner,prev),radius),b=add(corner,unit(corner,next),radius);
    for(let j=0;j<=8;j++){const t=j/8,u=1-t;points.push({x:u*u*a.x+2*u*t*corner.x+t*t*b.x,y:u*u*a.y+2*u*t*corner.y+t*t*b.y});}
  });
  let length=0;
  const segments=points.map((a,i)=>{
    const b=points[(i+1)%points.length],len=distance(a,b),s=length;length+=len;
    return {a,b,len,s,angle:Math.atan2(b.y-a.y,b.x-a.x)};
  });
  const stops=[];
  for(const intersection of traffic.intersections){
    const h=intersection.halfSize+28;
    const box={x:intersection.x-h,y:intersection.y-h,w:2*h,h:2*h};
    for(const seg of segments){
      const frac=entryFraction(seg.a,seg.b,box);
      if(frac===null)continue;
      stops.push({intersection,axis:Math.abs(seg.b.x-seg.a.x)>Math.abs(seg.b.y-seg.a.y)?'ew':'ns',s:seg.s+frac*seg.len});
    }
  }
  stops.sort((a,b)=>a.s-b.s);
  return {id:def.id,length,segments,stops};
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

export class TrafficSimulation{
  constructor(config){
    this.config=config;this.time=0;this.routes=new Map(config.routes.map(def=>[def.id,compileRoute(def,config)]));
    this.cars=config.civilianVehicles.map(def=>{
      const route=this.routes.get(def.route);if(!route)throw new Error('Unknown civilian route '+def.route);
      const s=def.offset*route.length,dim=DIMENSIONS[def.kind]||DIMENSIONS.compact;
      return {...def,...dim,maxSpeed:def.speed,route,s,speed:0,waiting:'clear',...sampleRoute(route,s)};
    });
  }
  get obstacles(){return this.cars.map(c=>vehicleBounds(c,c.length,c.width));}
  step(dt,player,playerConfig) {
    this.time+=dt;
    const playerBox=vehicleBounds(player,playerConfig.length,playerConfig.width,1);
    // Sequential reservations mean two cars cannot occupy the same space in one tick.
    const boxes=this.cars.map(c=>vehicleBounds(c,c.length,c.width));
    for(let i=0;i<this.cars.length;i++){
      const c=this.cars[i],route=c.route;
      let limit=Infinity,reason='clear';
      const horizon=Math.max(16,c.speed*c.speed/(2*BRAKE)+16);
      for(const stop of route.stops){
        const ahead=mod(stop.s-c.s,route.length);
        if(ahead<=horizon+2&&signalState(stop.intersection,this.time,this.config.signalTiming,stop.axis)!=='green'&&ahead<limit){
          limit=Math.max(0,ahead-.15);reason='signal';
        }
      }
      const occupied=b=>overlaps(b,playerBox)||boxes.some((o,j)=>j!==i&&overlaps(b,o));
      // Look along the actual path rather than merely ahead of the current heading.
      for(let d=0;d<=horizon+5;d+=5){
        const pose=sampleRoute(route,c.s+d);
        if(occupied(vehicleBounds(pose,c.length,c.width,GAP))){
          if(d<limit){limit=Math.max(0,d-5);reason='traffic';}
          break;
        }
      }
      const target=Math.min(c.maxSpeed,Number.isFinite(limit)?Math.sqrt(2*BRAKE*limit):Infinity);
      c.speed=approach(c.speed,target,(target<c.speed?BRAKE:ACCEL)*dt);
      const travel=Math.min(c.speed*dt,limit);
      const nextS=mod(c.s+travel,route.length),next=sampleRoute(route,nextS);
      const nextBox=vehicleBounds(next,c.length,c.width);
      if(occupied(nextBox)){c.speed=0;c.waiting='traffic';continue;}
      Object.assign(c,next,{s:nextS,waiting:reason});
      if(travel+1e-6<c.speed*dt)c.speed=0;
      boxes[i]=nextBox;
    }
  }
  snapshot(){
    return this.cars.map(c=>({id:c.id,x:c.x,y:c.y,angle:c.angle,speed:c.speed,waiting:c.waiting,s:c.s,route:c.route.id}));
  }
}
