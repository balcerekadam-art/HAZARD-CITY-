// Geometry for editable, direction-aware road links and junctions.
// Screen axes: x right, y down; decreasing polar angle is anticlockwise.
const TAU=Math.PI*2;
const mod=(x,n)=>((x%n)+n)%n;
const unit=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y);return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};};
const add=(a,b,k=1)=>({x:a.x+b.x*k,y:a.y+b.y*k});
const right=u=>({x:-u.y,y:u.x});
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const point=(c,r,a)=>({x:c.x+r*Math.cos(a),y:c.y+r*Math.sin(a)});
function cubic(a,b,c,d,steps=14){
  return Array.from({length:steps+1},(_,i)=>{
    const t=i/steps,u=1-t;
    return {x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,
      y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};
  });
}
function turn(a,b,c,r){
  const before=add(b,unit(b,a),Math.min(r,Math.hypot(b.x-a.x,b.y-a.y)/3));
  const after=add(b,unit(b,c),Math.min(r,Math.hypot(c.x-b.x,c.y-b.y)/3));
  return Array.from({length:9},(_,j)=>{
    const t=j/8,u=1-t;
    return {x:u*u*before.x+2*u*t*b.x+t*t*after.x,y:u*u*before.y+2*u*t*b.y+t*t*after.y};
  });
}
function edgeOffset(a,b,traffic){
  const links=traffic.oneWayLinks??[];
  if(links.some(link=>link.from===b.id&&link.to===a.id))throw Error('Route violates one-way link '+a.id+' → '+b.id);
  return links.find(link=>link.from===a.id&&link.to===b.id)?.laneOffset??traffic.laneOffset;
}
// Intersection of two offset lane-centrelines; supports unequal offsets and non-right-angle streets.
function laneCorner(prev,c,next,traffic){
  const u=unit(prev,c),v=unit(c,next),a=add(c,right(u),edgeOffset(prev,c,traffic)),b=add(c,right(v),edgeOffset(c,next,traffic));
  const det=cross(u,v);
  if(Math.abs(det)<1e-6)return a;
  const k=cross({x:b.x-a.x,y:b.y-a.y},v)/det;
  return add(a,u,k);
}
function roundPath(prev,c,next,traffic){
  const u=unit(prev,c),v=unit(c,next),r=c.ringRadius,d=c.entryDistance,delta=c.turnDegrees*Math.PI/180;
  const entryBearing=Math.atan2(-u.y,-u.x),exitBearing=Math.atan2(v.y,v.x);
  const a=entryBearing-delta,b=exitBearing+delta,arc=mod(a-b,TAU);
  const inbound=add(add(c,u,-d),right(u),edgeOffset(prev,c,traffic));
  const outbound=add(add(c,v,d),right(v),edgeOffset(c,next,traffic));
  const enter=point(c,r,a),exit=point(c,r,b);
  const tangent=angle=>({x:Math.sin(angle),y:-Math.cos(angle)});
  const entry=cubic(inbound,add(inbound,u,37),add(enter,tangent(a),-30),enter);
  const steps=Math.max(4,Math.ceil(arc*r/8));
  const ring=Array.from({length:steps+1},(_,i)=>point(c,r,a-arc*i/steps));
  const leave=cubic(exit,add(exit,tangent(b),30),add(outbound,v,-37),outbound);
  return [...entry,...ring.slice(1),...leave.slice(1)];
}
export function buildRoutePoints(def,traffic){
  const nodes=def.corners.map(id=>{
    const j=traffic.intersections.find(x=>x.id===id);if(!j)throw Error('Unknown junction '+id);return j;
  });
  const corners=nodes.map((c,i)=>laneCorner(nodes[mod(i-1,nodes.length)],c,nodes[(i+1)%nodes.length],traffic));
  const points=[],zones=[];
  nodes.forEach((c,i)=>{
    const prev=nodes[mod(i-1,nodes.length)],next=nodes[(i+1)%nodes.length];
    const start=points.length;
    if(c.kind==='roundabout'){
      points.push(...roundPath(prev,c,next,traffic));zones.push({junction:c,startIndex:start,endIndex:points.length-1,kind:'roundabout'});
    }else{
      const k=corners[i],u=unit(prev,c),v=unit(c,next);
      if(Math.abs(cross(u,v))<1e-6){points.push(k);}
      else{
        // Use the physical lane directions rather than neighbouring corner offsets.
        const radius=traffic.turnRadius;
        const merge=traffic.oneWayLinks?.find(link=>link.from===prev.id&&link.to===c.id&&link.mergeAtEnd);
        if(merge){
          const pre=add(k,u,-95);points.push(pre);
          const zStart=points.length-1;
          points.push(...turn(add(k,u,-100),k,add(k,v,100),radius));
          points.push(add(k,v,60));
          zones.push({junction:c,startIndex:zStart,endIndex:points.length-1,kind:'merge',speed:52});
        }else points.push(...turn(add(k,u,-100),k,add(k,v,100),radius));
      }
    }
  });
  return {points,zones};
}
export function zoneContains(route,zone,s){
  return mod(s-zone.s,route.length)>1e-6&&mod(s-zone.s,route.length)<zone.span;
}
