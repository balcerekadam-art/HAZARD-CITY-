// Provisional road graphics; all geometry and directions are data-driven.
const col={pavement:0xa6a49a,asphalt:0x42494c,yard:0x777a76,mark:0xd9d8c6};
const line=(g,c,w,x1,y1,x2,y2,alpha=1)=>g.lineStyle(w,c,alpha).beginPath().moveTo(x1,y1).lineTo(x2,y2).strokePath();
const pt=(r,radius,angle)=>[r.x+Math.cos(angle)*radius,r.y+Math.sin(angle)*radius];
function corridor(g,link,width,colour){
  for(let i=1;i<link.points.length;i++){
    const [x,y]=link.points[i-1],[u,v]=link.points[i];
    line(g,colour,width,x,y,u,v);
  }
  g.fillStyle(colour);
  for(const [x,y] of link.points)g.fillCircle(x,y,width/2);
}
function arrow(g,x,y,angle,size=13,alpha=.75){
  const u=[Math.cos(angle),Math.sin(angle)],v=[-u[1],u[0]];
  const p=(a,b)=>[x+a*u[0]+b*v[0],y+a*u[1]+b*v[1]];
  line(g,col.mark,2.4,...p(-size,0),...p(size,0),alpha);
  line(g,col.mark,2.4,...p(size,0),...p(size*.35,size*.43),alpha);
  line(g,col.mark,2.4,...p(size,0),...p(size*.35,-size*.43),alpha);
}
function arc(g,r,radius,from,to,colour,width){
  g.lineStyle(width,colour,.85).beginPath();
  const steps=Math.ceil(Math.abs(to-from)*radius/5);
  for(let i=0;i<=steps;i++){
    const a=from+(to-from)*i/steps,[x,y]=pt(r,radius,a);
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }g.strokePath();
}
export function drawRoadSurfaces(g,map){
  for(const r of map.roads)g.fillStyle(col.pavement).fillRect(r.x-12,r.y-12,r.w+24,r.h+24);
  for(const link of map.roadLinks??[])corridor(g,link,link.width+20,col.pavement);
  for(const r of map.roundabouts??[])g.fillStyle(col.pavement).fillCircle(r.x,r.y,r.outerRadius+10);
  for(const r of map.roads)g.fillStyle(r.kind==='yard'?col.yard:col.asphalt).fillRect(r.x,r.y,r.w,r.h);
  for(const link of map.roadLinks??[])corridor(g,link,link.width,col.asphalt);
  for(const r of map.roundabouts??[])g.fillStyle(col.asphalt).fillCircle(r.x,r.y,r.outerRadius);
}
export function nearComplexJunction(map,x,y){
  if((map.roundabouts??[]).some(r=>Math.hypot(x-r.x,y-r.y)<r.outerRadius+18))return true;
  return (map.roadLinks??[]).some(l=>l.points.some(([u,v])=>Math.hypot(x-u,y-v)<l.width/2+44));
}
export function drawComplexMarkings(scene,g,map){
  for(const r of map.roundabouts??[]){
    // Rounded kerb and planted island; collider is the same outside radius.
    g.fillStyle(0x1d2925,.25).fillCircle(r.x+3,r.y+4,r.islandRadius+2);
    g.fillStyle(0xb9b5a5).fillCircle(r.x,r.y,r.islandRadius);
    g.fillStyle(0x657657).fillCircle(r.x,r.y,r.islandRadius-7);
    g.fillStyle(0x506447).fillCircle(r.x-8,r.y-5,23);
    g.fillStyle(0x7d8d64).fillCircle(r.x-13,r.y-10,15);
    // Outer kerb is interrupted by each of the four connecting streets.
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2;
      arc(g,r,r.outerRadius-2,a+.57,a+Math.PI/2-.57,0xb7b5a7,2);
      const theta=a+Math.PI/4,[x,y]=pt(r,103,theta);
      arrow(g,x,y,theta-Math.PI/2,13,.83);
      // Give-way teeth painted across the incoming half of each arm.
      const outward=[Math.cos(a),Math.sin(a)],inward=[-outward[0],-outward[1]],right=[-inward[1],inward[0]];
      for(let o=12;o<70;o+=12){
        const x=r.x+outward[0]*(r.outerRadius+6)+right[0]*o;
        const y=r.y+outward[1]*(r.outerRadius+6)+right[1]*o;
        const p=(along,side)=>({x:x+inward[0]*along+right[0]*side,y:y+inward[1]*along+right[1]*side});
        g.fillStyle(col.mark,.88).fillTriangle(p(5,0).x,p(5,0).y,p(-5,5).x,p(-5,5).y,p(-5,-5).x,p(-5,-5).y);
      }
    }
    const label=scene.add.text(r.x,r.y+5,r.label??'ROUNDABOUT',{fontFamily:'Arial',fontSize:'9px',fontStyle:'bold',color:'#f4f0e5',align:'center',wordWrap:{width:92}}).setOrigin(.5).setDepth(1);
  }
  for(const l of map.roadLinks??[]){
    for(let i=1;i<l.points.length;i++){
      const [x,y]=l.points[i-1],[u,v]=l.points[i],d=Math.hypot(u-x,v-y),angle=Math.atan2(v-y,u-x);
      if(l.oneWay){
        for(let q=100;q<d-80;q+=115)arrow(g,x+(u-x)*q/d,y+(v-y)*q/d,angle,15,.9);
        if(i===l.points.length-1){
          // Give-way line at the end of the diagonal feeder.
          const n=[-Math.sin(angle),Math.cos(angle)],cx=u-Math.cos(angle)*92,cy=v-Math.sin(angle)*92;
          line(g,col.mark,3,cx-n[0]*29,cy-n[1]*29,cx+n[0]*29,cy+n[1]*29,.88);
        }
      }
    }
    if(l.label){
      const [x,y]=l.points[0],[u,v]=l.points[1],angle=Math.atan2(v-y,u-x);
      scene.add.text((x+u)/2-12*Math.sin(angle),(y+v)/2+12*Math.cos(angle),l.label,{fontFamily:'Arial',fontSize:'11px',fontStyle:'bold',color:'#c4c8c0'}).setOrigin(.5).setRotation(angle).setAlpha(.68);
    }
  }
}
