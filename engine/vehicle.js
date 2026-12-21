// Accepted steering/acceleration model, with independent contact response and condition.
import {collides,sweepMove} from './collision.js?v=008';
import {recordDamage} from './damage.js?v=008';
export {collides};
const approach = (value,target,amount)=>value<target?Math.min(value+amount,target):Math.max(value-amount,target);
const clamp = (x,min,max)=>Math.max(min,Math.min(max,x));
const defaults={minImpact:25,damageScale:.0015,damageCooldown:.35,restitution:.14,tangentialGrip:.88,driftDamping:7,impairBelow:65,minPerformance:.45};

export function makeVehicle(map){
  return {...map.spawn,speed:0,collided:false,health:100,destroyed:false,driftX:0,driftY:0,impactCooldown:0,impact:null};
}
export function obstacleList(map){
  return [...map.blocks,...map.parkedCars,...map.trees.map(([x,y])=>({x:x-10,y:y-10,w:20,h:20})),...(map.roundabouts??[]).map(r=>({x:r.x,y:r.y,radius:r.islandRadius,id:r.id}))];
}
export function impactDamage(normalSpeed,config={}){
  const p={...defaults,...config};
  return Math.round(clamp(p.damageScale*Math.max(0,normalSpeed-p.minImpact)**2,0,100));
}
export function performance(health,config={}){
  const p={...defaults,...config};
  return health>=p.impairBelow?1:p.minPerformance+(1-p.minPerformance)*Math.max(0,health)/p.impairBelow;
}

export function stepVehicle(v,input,dt,config,world,obstacles){
  const p={...defaults,...config.impact};
  v.health ??=100;v.destroyed ??=false;v.driftX ??=0;v.driftY ??=0;v.impactCooldown ??=0;
  v.collided=false;v.impact=null;v.impactCooldown=Math.max(0,v.impactCooldown-dt);
  if(v.destroyed||v.health<=0){v.health=0;v.destroyed=true;v.speed=v.driftX=v.driftY=0;return v;}
  const condition=performance(v.health,p);
  const {forward,reverse,left,right,handbrake}=input;
  let nextSpeed=v.speed;
  if(handbrake||(forward&&reverse))nextSpeed=approach(nextSpeed,0,config.handbrake*dt);
  else if(forward)nextSpeed=approach(nextSpeed,config.maxForward*condition,(nextSpeed<0?config.braking:config.acceleration*condition)*dt);
  else if(reverse)nextSpeed=approach(nextSpeed,-config.maxReverse*condition,(nextSpeed>0?config.braking:config.reverseAcceleration*condition)*dt);
  else nextSpeed=approach(nextSpeed,0,config.drag*dt);

  // Identical to BUILD 002 when the truck is undamaged and not rebounding.
  const steer=Number(!!right)-Number(!!left);
  const speedFactor=clamp(Math.abs(nextSpeed)/55,0,1)*(1-.45*clamp(Math.abs(nextSpeed)/config.maxForward,0,1));
  const nextAngle=v.angle+steer*config.steeringRate*speedFactor*Math.sign(nextSpeed)*dt;
  if(!collides({...v,angle:nextAngle},config,world,obstacles))v.angle=nextAngle;
  else if(steer)v.collided=true;
  const c=Math.cos(v.angle),s=Math.sin(v.angle),damp=Math.exp(-p.driftDamping*dt);
  let vx=c*nextSpeed+v.driftX*damp,vy=s*nextSpeed+v.driftY*damp;
  const first=sweepMove(v,vx*dt,vy*dt,config,world,obstacles);
  v.x=first.x;v.y=first.y;
  if(first.hit){
    v.collided=true;
    const {normal:n,obstacle:o}=first.hit;
    const ox=o?.vx||0,oy=o?.vy||0;
    const rx=vx-ox,ry=vy-oy,normalVelocity=rx*n.x+ry*n.y;
    const normalSpeed=Math.max(0,-normalVelocity);
    const damage=v.impactCooldown<=0?impactDamage(normalSpeed,p):0;
    if(damage>0){
      v.health=Math.max(0,v.health-damage);v.impactCooldown=p.damageCooldown;
      v.impact={speed:normalSpeed,damage,normal:n,region:recordDamage(v,damage,n,o)};
    }
    if(v.health===0){v.destroyed=true;v.speed=v.driftX=v.driftY=0;return v;}
    // Preserve tangential motion for glancing blows; bounce lightly on the normal.
    const tx=rx-normalVelocity*n.x,ty=ry-normalVelocity*n.y;
    const normalOut=normalVelocity<0?-normalVelocity*p.restitution:normalVelocity;
    vx=ox+tx*p.tangentialGrip+normalOut*n.x;
    vy=oy+ty*p.tangentialGrip+normalOut*n.y;
    // The obstacle does not push through the truck; reject a second penetrating motion.
    const remain=dt*(1-first.fraction);
    const second=sweepMove(v,vx*remain,vy*remain,config,world,obstacles);
    v.x=second.x;v.y=second.y;
    if(second.hit){
      const n2=second.hit.normal,into=vx*n2.x+vy*n2.y;
      if(into<0){vx-=into*n2.x;vy-=into*n2.y;}
    }
    // Suppress tiny rebound jitter along the obstacle when held at crawling speed.
    if(Math.abs(vx)<.8)vx=0;if(Math.abs(vy)<.8)vy=0;
  }
  v.speed=vx*c+vy*s;
  v.driftX=vx-v.speed*c;v.driftY=vy-v.speed*s;
  if(Math.hypot(v.driftX,v.driftY)<.01)v.driftX=v.driftY=0;
  return v;
}
