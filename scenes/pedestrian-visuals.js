// Original temporary overhead firefighter, replaceable by future Graphics Studio artwork.
export function createPedestrianVisual(scene,config){
  const g=scene.add.graphics().setDepth(11).setVisible(false);
  const idle=scene.textures.exists('firefighter-idle')?'firefighter-idle':null;
  const frames=(config.walkSprites??[]).map((_,i)=>'firefighter-walk-'+i).filter(key=>scene.textures.exists(key));
  const art=idle?scene.add.image(0,0,idle).setDepth(11).setVisible(false):null;
  return {target:g,render(p,hidden=false){
    g.clear();g.setVisible(!!p&&!art&&!hidden);art?.setVisible(!!p&&!hidden);if(!p)return;
    g.setPosition(p.x,p.y).setRotation(p.facing).setAlpha(p.opacity??1);
    if(art){
      const key=p.moving&&frames.length?frames[Math.floor(p.gaitPhase??p.distance/3.4)%frames.length]:idle;
      if(art.texture.key!==key)art.setTexture(key);
      art.setPosition(p.x,p.y).setRotation(p.facing).setAlpha(p.opacity??1).setScale((config.visualSize??Math.max(config.length,config.width)*1.3)/Math.max(art.width,art.height));return;
    }
    const stride=p.moving?Math.sin(p.distance*.55)*2.5:0;
    g.fillStyle(0x151b1c,.40).fillEllipse(2,2,18,14);
    g.fillStyle(0x202728).fillRoundedRect(-7+stride,-5,7,4,1).fillRoundedRect(-7-stride,1,7,4,1);
    g.fillStyle(0x343b37).fillRoundedRect(-5,-7,11,14,2);
    g.fillStyle(0xe6d36c).fillRect(-3,-7,2,14);
    g.fillStyle(0xd0d8c8).fillRect(2,-7,1,14);
    g.fillStyle(0xd6b74e).fillCircle(2,0,4.4);
    g.fillStyle(0xffdf87).fillCircle(3,-1,2.4);
    g.lineStyle(1,0x151b1c,.8).strokeCircle(2,0,4.5);
  }};
}
