// Composite Graphics Studio frames, with a procedural fallback for damaged/other-side cabs.
export function cabFrame(transition,health,available){
  if(!transition||transition.door.side!==-1||health!==100||available!==5)return null;
  const {kind,elapsed,approach,open,climb}=transition;
  if(elapsed<approach)return null;
  const time=elapsed-approach,duration=open*2+climb;
  const progress=(kind==='exit'?time:duration-time)/duration;
  // The source series stops with the firefighter at the cab. The separately
  // animated character completes the step away and the door closes.
  if(progress<0||progress>=.76)return null;
  return Math.min(4,Math.floor(progress/.76*5));
}
export function createCabDoorVisual(scene,vehicle,base){
  const g=scene.add.graphics().setDepth(10.5);
  const frames=(vehicle.cabDoor?.frames??[]).map((_,i)=>'cab-'+i).filter(k=>scene.textures.exists(k));
  const art=frames.length?scene.add.image(0,0,frames[0]).setDepth(10.5).setVisible(false):null;
  const render=(truck,transition,amount)=>{
    g.clear();art?.setVisible(false);base.setVisible(true);render.active=null;
    const frame=cabFrame(transition,truck.health,frames.length);
    if(frame!==null&&art){
      // Original truck has a 1497 x 625 silhouette on the common 1600 x 1000 crop.
      // Centre and fit the BODY, not the protruding figure/door, to the collider.
      art.setTexture(frames[frame]).setPosition(truck.x,truck.y).setRotation(truck.angle)
        .setScale(Math.min(vehicle.length/299.4,vehicle.width/125)).setVisible(true);
      base.setVisible(false);render.active=frame+1;return true;
    }
    if(!transition||amount<.01)return false;
    const side=transition.door.side,l=vehicle.cabDoor?.panelLength??12;
    const along=vehicle.length*(vehicle.cabDoor?.along??.29),hinge=along+l/2;
    const a=amount*1.12,x=hinge-Math.cos(a)*l,y=side*(vehicle.width/2+Math.sin(a)*l);
    g.setPosition(truck.x,truck.y).setRotation(truck.angle);
    g.lineStyle(5,0x542522).lineBetween(hinge,side*vehicle.width/2,x,y);
    g.lineStyle(3,0xba382d).lineBetween(hinge,side*vehicle.width/2,x,y);
    g.lineStyle(1.6,0xc3cccc).lineBetween(hinge-1,side*vehicle.width/2,x+1,y);
    return false;
  };
  return render;
}
