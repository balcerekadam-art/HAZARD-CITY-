export function createMinimap(map,traffic){
  const canvas=document.getElementById('minimap'),ctx=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height,sx=w/map.world.width,sy=h/map.world.height;
  const background=document.createElement('canvas');background.width=w;background.height=h;
  const b=background.getContext('2d');
  b.fillStyle='#374539';b.fillRect(0,0,w,h);
  for(const d of map.districts??[]){b.fillStyle=d.colour??'#374539';b.fillRect(d.x*sx,d.y*sy,d.w*sx,d.h*sy);}
  for(const road of map.roads){b.fillStyle=road.kind==='yard'?'#777b72':'#81888a';b.fillRect(road.x*sx,road.y*sy,road.w*sx,road.h*sy);}
  for(const link of map.roadLinks??[]){
    b.strokeStyle='#81888a';b.lineWidth=link.width*sx;b.lineCap='round';b.lineJoin='round';b.beginPath();
    link.points.forEach(([x,y],i)=>i?b.lineTo(x*sx,y*sy):b.moveTo(x*sx,y*sy));b.stroke();
  }
  for(const r of map.roundabouts??[]){
    b.fillStyle='#81888a';b.beginPath();b.ellipse(r.x*sx,r.y*sy,r.outerRadius*sx,r.outerRadius*sy,0,0,Math.PI*2);b.fill();
    b.fillStyle='#526e4a';b.beginPath();b.ellipse(r.x*sx,r.y*sy,r.islandRadius*sx,r.islandRadius*sy,0,0,Math.PI*2);b.fill();
  }
  for(const block of map.blocks){b.fillStyle=block.kind==='station'?'#e26e51':block.kind==='water'?'#486f84':'#242c2d';b.fillRect(block.x*sx,block.y*sy,block.w*sx,block.h*sy);}
  for(const d of map.districts??[]){
    b.strokeStyle='#e7e2cc66';b.strokeRect(d.x*sx,d.y*sy,d.w*sx,d.h*sy);
    b.fillStyle='#fcf1d3';b.font='bold 8px Arial';b.textAlign='center';
    b.fillText(d.name.replace(/^THE /,''),(d.x+d.w/2)*sx,(d.y+d.h*.84)*sy,d.w*sx-4);
  }
  return (vehicle,cars,camera,pedestrian,target)=>{
    ctx.drawImage(background,0,0);
    ctx.strokeStyle='#e7e2cc88';ctx.lineWidth=1;
    const view=camera.worldView;ctx.strokeRect(view.x*sx,view.y*sy,view.width*sx,view.height*sy);
    ctx.fillStyle='#b7cbd0';
    for(const car of cars){ctx.fillRect(car.x*sx-1,car.y*sy-1,2.5,2.5);}
    if(target){ctx.strokeStyle="#ffce76";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(target.x*sx,target.y*sy,Math.max(4,target.radius*sx),Math.max(4,target.radius*sy),0,0,Math.PI*2);ctx.stroke();}
    ctx.save();ctx.translate(vehicle.x*sx,vehicle.y*sy);ctx.rotate(vehicle.angle);
    ctx.fillStyle=vehicle.destroyed?'#f26656':'#ffba75';ctx.strokeStyle='#182022';ctx.lineWidth=1.1;
    ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    if(pedestrian){ctx.fillStyle="#fff078";ctx.strokeStyle="#202829";ctx.beginPath();ctx.arc(pedestrian.x*sx,pedestrian.y*sy,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();}
  };
}
