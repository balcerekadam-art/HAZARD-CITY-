// A taut polyline around axis-aligned building footprints. Boundary contact is legal.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=({x,y})=>({x,y});
export function clearSegment(a,b,blocks){
  return !blocks.some(r=>{
    let lo=0,hi=1;
    for(const [axis,size] of [['x','w'],['y','h']]){
      const d=b[axis]-a[axis],min=r[axis],max=min+r[size];
      if(!d){if(a[axis]<=min||a[axis]>=max)return false;continue;}
      const t=(min-a[axis])/d,u=(max-a[axis])/d;
      lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
      if(hi-lo<1e-9)return false;
    }
    return true;
  });
}
// Search only when the last free span hits a building. Restrict corners to
// the reachable ellipse so the cost depends on nearby buildings, not city size.
function detour(a,b,blocks,budget){
  if(clearSegment(a,b,blocks))return [a,b];
  const nodes=[a,b];
  for(const r of blocks)for(const x of [r.x,r.x+r.w])for(const y of [r.y,r.y+r.h]){
    const p={x,y};
    if(distance(a,p)+distance(p,b)<=budget)nodes.push(p);
  }
  const costs=nodes.map(()=>Infinity),prev=[],done=new Set();
  costs[0]=0;
  while(true){
    let i=-1;
    for(let k=0;k<nodes.length;k++)if(!done.has(k)&&costs[k]<(i<0?Infinity:costs[i]))i=k;
    if(i<0)return null;
    if(i===1){
      const path=[];
      for(;i!==undefined;i=prev[i])path.unshift(nodes[i]);
      return path;
    }
    done.add(i);
    for(let j=1;j<nodes.length;j++){
      const cost=costs[i]+distance(nodes[i],nodes[j]);
      if(cost<=budget&&cost<costs[j]&&clearSegment(nodes[i],nodes[j],blocks)){
        costs[j]=cost;prev[j]=i;
      }
    }
  }
}
export function createHose(limit){
  let path=[],length=0;
  function route(start,end,blocks=[],commit=true){
    if(distance(start,end)>limit)return false;
    if(path.length&&distance(path[0],start)===0&&distance(path.at(-1),end)===0)return true;
    const fixed=path.length&&distance(path[0],start)===0?path.slice(0,-1):[point(start)];
    // Remove corners in reverse order when retracing the line.
    while(fixed.length>1&&clearSegment(fixed.at(-2),end,blocks))fixed.pop();
    let used=0;
    for(let i=1;i<fixed.length;i++)used+=distance(fixed[i-1],fixed[i]);
    const tail=detour(fixed.at(-1),point(end),blocks,limit-used);
    if(!tail)return false;
    for(let i=1;i<tail.length;i++)used+=distance(tail[i-1],tail[i]);
    if(used>limit)return false;
    if(commit){path=fixed.concat(tail.slice(1));length=used;}
    return true;
  }
  return {route,clear(){path=[];length=0;},snapshot(){return {points:path.map(point),length,limit};}};
}
