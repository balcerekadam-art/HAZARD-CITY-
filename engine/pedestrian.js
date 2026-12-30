// The pedestrian uses the same swept geometry as vehicles, but walks in world directions.
import {collides,sweepMove} from './collision.js?v=010';
export const footConfig={length:12,width:12,speed:44,enterRange:20};
export const truckBody=(truck,c)=>({pose:truck,length:c.length,width:c.width});
export const pedestrianBody=(p,c)=>({pose:{x:p.x,y:p.y,angle:0},length:c.length,width:c.width});
export function safeExit(truck,vehicle,foot,world,obstacles){
  if(Math.abs(truck.speed)>2||Math.hypot(truck.driftX,truck.driftY)>2)return null;
  const u=Math.cos(truck.angle),v=Math.sin(truck.angle),gap=Math.max(foot.length,foot.width)/Math.SQRT2+3;
  const all=[...obstacles,truckBody(truck,vehicle)];
  for(const [a,b] of [[0,vehicle.width/2+gap],[0,-vehicle.width/2-gap],[-vehicle.length/2-gap,0],[vehicle.length/2+gap,0]]){
    const p={x:truck.x+a*u-b*v,y:truck.y+a*v+b*u,angle:0,facing:Math.atan2(a*v+b*u,a*u-b*v),moving:false,distance:0};
    if(!collides(p,foot,world,all))return p;
  }
  return null;
}
export function canEnter(p,truck,vehicle,foot,world,obstacles){
  if(truck.destroyed)return false;
  const dx=p.x-truck.x,dy=p.y-truck.y,u=Math.cos(truck.angle),v=Math.sin(truck.angle);
  const a=Math.max(0,Math.abs(dx*u+dy*v)-vehicle.length/2),b=Math.max(0,Math.abs(-dx*v+dy*u)-vehicle.width/2);
  if(Math.hypot(a,b)>foot.enterRange)return false;
  // Do not board through a wall: a point-sized sweep to the vehicle centre.
  return !sweepMove({x:p.x,y:p.y,angle:0},-dx,-dy,{length:1,width:1},world,obstacles).hit;
}
export function stepPedestrian(p,input,dt,config,world,obstacles){
  const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.reverse)-Number(!!input.forward);
  p.moving=false;p.running=false;p.brisk=false;p.moveSpeed=0;p.contact=null;
  if(!dx&&!dy)return p;
  const speed=input.run?(config.runSpeed??config.speed*1.95):input.brisk?(config.briskSpeed??config.speed):config.speed;
  const amount=speed*dt/Math.hypot(dx,dy),x=p.x,y=p.y;
  p.facing=Math.atan2(dy,dx);
  const a=sweepMove(p,dx*amount,0,config,world,obstacles);p.x=a.x;
  const b=sweepMove(p,0,dy*amount,config,world,obstacles);p.y=b.y;
  const travel=Math.hypot(p.x-x,p.y-y);p.moving=travel>1e-5;p.distance+=travel;p.running=!!input.run&&p.moving;p.brisk=!!input.brisk&&!p.running&&p.moving;p.gaitPhase=(p.gaitPhase??0)+travel/(p.running?6.6:p.brisk?4.8:3.4);p.moveSpeed=travel/dt;p.contact=a.hit?.obstacle?.id?a.hit:b.hit?.obstacle?.id?b.hit:null;
  return p;
}
