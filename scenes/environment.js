// Temporary surface textures and building roofs; collision shapes remain map-driven.
export function drawTexturedGround(scene,map){
  const names=['grass','pavement','asphalt','cobblestone'];
  if(!names.every(n=>scene.textures.exists('surface-'+n)))return false;
  const {width,height}=map.world,t=scene.textures.createCanvas('ground-art',width,height),ctx=t.getContext();
  const patterns=Object.fromEntries(names.map(n=>[n,ctx.createPattern(scene.textures.get('surface-'+n).getSourceImage(),'repeat')]));
  if(names.some(n=>!patterns[n])){scene.textures.remove('ground-art');return false;}
  const fill=(name,colour,paint)=>{
    ctx.globalAlpha=1;ctx.fillStyle=ctx.strokeStyle=colour;paint();
    ctx.globalAlpha=.72;ctx.fillStyle=ctx.strokeStyle=patterns[name];paint();ctx.globalAlpha=1;
  };
  const rect=(x,y,w,h)=>()=>ctx.fillRect(x,y,w,h);
  const circle=(x,y,r)=>()=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();};
  const link=(l,w)=>()=>{ctx.lineWidth=w;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();l.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
  fill('grass','#59674e',rect(0,0,width,height));
  for(const r of map.roads)fill('pavement','#a6a49a',rect(r.x-12,r.y-12,r.w+24,r.h+24));
  for(const l of map.roadLinks??[])fill('pavement','#a6a49a',link(l,l.width+20));
  for(const r of map.roundabouts??[])fill('pavement','#a6a49a',circle(r.x,r.y,r.outerRadius+10));
  for(const r of map.roads)fill(r.kind==='yard'?'cobblestone':'asphalt',r.kind==='yard'?'#777a76':'#42494c',rect(r.x,r.y,r.w,r.h));
  for(const l of map.roadLinks??[])fill('asphalt','#42494c',link(l,l.width));
  for(const r of map.roundabouts??[])fill('asphalt','#42494c',circle(r.x,r.y,r.outerRadius));
  t.refresh();scene.add.image(0,0,'ground-art').setOrigin(0).setDepth(-2);
  return true;
}
export function drawRoof(scene,b){
  const key='roof-'+b.kind;
  if(!scene.textures.exists(key))return false;
  const art=scene.add.image(b.x+b.w/2,b.y+b.h/2,key).setDepth(0);
  // Rotate long buildings to align with their footprint; leave the source artwork intact.
  if(b.kind==='flats'&&b.h>b.w)art.setDisplaySize(b.h,b.w).setRotation(Math.PI/2);
  else art.setDisplaySize(b.w,b.h);
  return true;
}
