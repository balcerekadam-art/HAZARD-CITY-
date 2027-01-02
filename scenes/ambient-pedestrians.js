export function createAmbientPedestrians(scene,paths){
  const graphics=scene.add.graphics().setDepth(6);
  return time=>{
    const view=scene.cameras.main.worldView;
    graphics.clear();
    for(const p of paths){
      if(p.x+p.distance<view.x||p.x>view.right||p.y<view.y-10||p.y>view.bottom+10)continue;
      const phase=(time*p.speed+p.offset)%(2*p.distance);
      const x=p.x+p.distance-Math.abs(phase-p.distance);
      graphics.fillStyle(0x263839,.65).fillEllipse(x+2,p.y+4,10,6);
      graphics.fillStyle(0x6a8c9a).fillRoundedRect(x-4,p.y-4,8,10,2);
      graphics.fillStyle(0xd7b59a).fillCircle(x,p.y-5,3);
    }
  };
}
