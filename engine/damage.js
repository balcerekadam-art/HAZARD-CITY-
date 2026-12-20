// Experimental nearest-contact corner classification, independent of the handling model.
export function damageRegion(v,n,o){
  const u=Math.cos(v.angle),s=Math.sin(v.angle);
  let dx=-n.x,dy=-n.y;
  if(o){
    let x,y;
    if(o.pose){
      const c=Math.cos(o.pose.angle),t=Math.sin(o.pose.angle),a=v.x-o.pose.x,b=v.y-o.pose.y;
      const l=Math.max(-o.length/2,Math.min(o.length/2,a*c+b*t)),w=Math.max(-o.width/2,Math.min(o.width/2,-a*t+b*c));
      x=o.pose.x+l*c-w*t;y=o.pose.y+l*t+w*c;
    }else if(o.radius){x=o.x;y=o.y;}
    else{x=Math.max(o.x,Math.min(o.x+o.w,v.x));y=Math.max(o.y,Math.min(o.y+o.h,v.y));}
    dx=x-v.x;dy=y-v.y;
  }
  const along=dx*u+dy*s,side=-dx*s+dy*u;
  return (along>=-1e-6?'front':'rear')+'-'+(side<=1e-6?'left':'right');
}
export function recordDamage(v,amount,n,o){
  const region=damageRegion(v,n,o);
  v.damageRegions??={};v.damageRegions[region]=(v.damageRegions[region]??0)+amount;
  return region;
}
export function damageSprite(v){
  if(v.health<=30)return 'heavy';
  return Object.entries(v.damageRegions??{}).sort((a,b)=>b[1]-a[1])[0]?.[0]??null;
}
