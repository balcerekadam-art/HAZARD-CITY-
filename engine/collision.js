// Fixed-step arcade collision detection: oriented rectangles and world edges.
// Normal points out of the contacted obstacle, towards the player's vehicle.
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const axis=(a)=>({x:Math.cos(a),y:Math.sin(a)});
const perpendicular=(a)=>({x:-a.y,y:a.x});
function shape(p,length,width){
  const u=axis(p.angle||0),v=perpendicular(u);
  return {x:p.x,y:p.y,u,v,a:length/2,b:width/2,
    ex:Math.abs(u.x)*length/2+Math.abs(v.x)*width/2,
    ey:Math.abs(u.y)*length/2+Math.abs(v.y)*width/2};
}
function obstacleShape(o){
  return o.pose?shape(o.pose,o.length,o.width):shape({x:o.x+o.w/2,y:o.y+o.h/2,angle:0},o.w,o.h);
}
function contact(a,b){
  const d={x:a.x-b.x,y:a.y-b.y};
  if(Math.abs(d.x)>=a.ex+b.ex||Math.abs(d.y)>=a.ey+b.ey)return null;
  let min=Infinity,normal=null;
  for(const n of [a.u,a.v,b.u,b.v]){
    const radiusA=Math.abs(dot(a.u,n))*a.a+Math.abs(dot(a.v,n))*a.b;
    const radiusB=Math.abs(dot(b.u,n))*b.a+Math.abs(dot(b.v,n))*b.b;
    const delta=dot(d,n),overlap=radiusA+radiusB-Math.abs(delta);
    if(overlap<=1e-8)return null;
    if(overlap<min){const sign=delta>=0?1:-1;min=overlap;normal={x:n.x*sign,y:n.y*sign};}
  }
  return {depth:min,normal};
}

// Exact circle versus oriented rectangle contact for kerbed roundabout islands.
function circleContact(a,o){
  const d={x:o.x-a.x,y:o.y-a.y},lx=dot(d,a.u),ly=dot(d,a.v);
  const x=Math.max(-a.a,Math.min(a.a,lx)),y=Math.max(-a.b,Math.min(a.b,ly));
  const dx=x-lx,dy=y-ly,len=Math.hypot(dx,dy);
  if(len>=o.radius)return null;
  let nx,ny,depth;
  if(len>1e-8){nx=dx/len;ny=dy/len;depth=o.radius-len;}
  else if(a.a-Math.abs(lx)<a.b-Math.abs(ly)){nx=lx>=0?-1:1;ny=0;depth=o.radius+a.a-Math.abs(lx);}
  else{nx=0;ny=ly>=0?-1:1;depth=o.radius+a.b-Math.abs(ly);}
  return {depth,normal:{x:nx*a.u.x+ny*a.v.x,y:nx*a.u.y+ny*a.v.y}};
}

export function contactAt(vehicle,config,world,obstacles){
  const a=shape(vehicle,config.length,config.width);
  const hits=[];
  if(a.x-a.ex<0)hits.push({depth:a.ex-a.x,normal:{x:1,y:0}});
  if(a.x+a.ex>world.width)hits.push({depth:a.x+a.ex-world.width,normal:{x:-1,y:0}});
  if(a.y-a.ey<0)hits.push({depth:a.ey-a.y,normal:{x:0,y:1}});
  if(a.y+a.ey>world.height)hits.push({depth:a.y+a.ey-world.height,normal:{x:0,y:-1}});
  for(const o of obstacles){
    if(o.radius){const c=circleContact(a,o);if(c)hits.push({...c,obstacle:o});continue;}
    if(!o.pose&&(a.x+a.ex<=o.x||a.x-a.ex>=o.x+o.w||a.y+a.ey<=o.y||a.y-a.ey>=o.y+o.h))continue;
    const c=contact(a,obstacleShape(o));
    if(c)hits.push({...c,obstacle:o});
  }
  return hits.sort((a,b)=>b.depth-a.depth)[0]||null;
}
export function collides(vehicle,config,world,obstacles){return !!contactAt(vehicle,config,world,obstacles);}

export function sweepMove(pose,dx,dy,config,world,obstacles){
  // At normal 120 Hz, travel is less than two pixels. Additional subdivision also
  // protects a longer movement against crossing narrow static shapes.
  const parts=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3));
  let safe={x:pose.x,y:pose.y};
  for(let i=1;i<=parts;i++){
    const t=i/parts,next={...pose,x:pose.x+dx*t,y:pose.y+dy*t};
    const hit=contactAt(next,config,world,obstacles);
    if(!hit){safe={x:next.x,y:next.y};continue;}
    let lo=(i-1)/parts,hi=t,lastHit=hit;
    for(let n=0;n<10;n++){
      const m=(lo+hi)/2,probe={...pose,x:pose.x+dx*m,y:pose.y+dy*m},h=contactAt(probe,config,world,obstacles);
      if(h){hi=m;lastHit=h;}else{lo=m;safe={x:probe.x,y:probe.y};}
    }
    return {...safe,hit:lastHit,fraction:lo};
  }
  return {...safe,hit:null,fraction:1};
}
