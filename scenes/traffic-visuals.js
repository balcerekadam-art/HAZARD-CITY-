// Experimental vehicle artwork and original provisional traffic lights, isolated from simulation.
import {signalState} from '../engine/traffic.js?v=007';
const hex=v=>Number.parseInt(v.replace('#',''),16);
// Keep the art's proportions while bounding the displayed sprite to the existing collision body.
export function fitVehicleSprite(sprite,length,width){
  return sprite.setScale(Math.min(length/sprite.width,width/sprite.height));
}
export function createTrafficVisuals(scene,simulation){
  const sprites=new Map();
  for(const car of simulation.cars){
    const keyArt='vehicle-art-'+car.kind;
    if(scene.textures.exists(keyArt)){
      const sprite=scene.add.image(car.x,car.y,keyArt).setRotation(car.angle).setDepth(5);
      sprites.set(car.id,fitVehicleSprite(sprite,car.length,car.width));
      continue;
    }
    const l=car.length,w=car.width,x=4,y=4,g=scene.make.graphics({x:0,y:0,add:false});
    g.fillStyle(0x171d1e,.42).fillRoundedRect(x+3,y+3,l,w,4);
    g.fillStyle(0x191d1f);
    for(const a of [x+6,x+l-12]){g.fillRect(a,y-1,6,3);g.fillRect(a,y+w-2,6,3);}
    g.fillStyle(hex(car.colour)).fillRoundedRect(x,y,l,w,4);
    g.fillStyle(0x364b52);
    g.fillRect(x+l-11,y+3,6,w-6);
    if(car.kind!=='van')g.fillRect(x+5,y+3,5,w-6);
    else g.fillStyle(0xadaea1,.7).fillRect(x+4,y+3,l*.46,w-6);
    g.fillStyle(0xe4dfcb).fillRect(x+l-2,y+2,2,4).fillRect(x+l-2,y+w-6,2,4);
    g.fillStyle(0x9a4536).fillRect(x,y+3,2,4).fillRect(x,y+w-7,2,4);
    const key='civilian-'+car.id;g.generateTexture(key,l+8,w+8);g.destroy();
    sprites.set(car.id,scene.add.image(car.x,car.y,key).setRotation(car.angle).setDepth(5));
  }
  const heads=[],marks=scene.add.graphics().setDepth(1);
  for(const i of simulation.config.intersections){
    if(i.kind&&i.kind!=='signal')continue;
    const h=i.halfSize, a=h+12, edge=h+4;
    for(const [x,y,axis] of [[i.x-a,i.y+a,'ew'],[i.x+a,i.y-a,'ew'],[i.x+a,i.y+a,'ns'],[i.x-a,i.y-a,'ns']]){
      scene.add.rectangle(x+2,y+2,14,30,0x151b1c,.4).setDepth(3);
      scene.add.rectangle(x,y,13,28,0x242829).setStrokeStyle(1,0x777b76).setDepth(3);
      const lamps={};
      for(const [state,offset] of [['red',-8],['amber',0],['green',8]]){
        lamps[state]=scene.add.circle(x,y+offset,3.8,0x414646).setDepth(4);
      }
      heads.push({intersection:i,axis,lamps});
    }
    // Stop-line markings on the four incoming lanes.
    const draw=(x1,y1,x2,y2)=>marks.lineStyle(2.5,0xe0ded2,.8).beginPath().moveTo(x1,y1).lineTo(x2,y2).strokePath();
    draw(i.x-edge,i.y+10,i.x-edge,i.y+h-6);
    draw(i.x+edge,i.y-h+6,i.x+edge,i.y-10);
    draw(i.x+10,i.y+edge,i.x+h-6,i.y+edge);
    draw(i.x-h+6,i.y-edge,i.x-10,i.y-edge);
  }
  const colors={red:0xff625a,amber:0xffc04b,green:0x79e8a1},dark={red:0x512d2d,amber:0x50442b,green:0x284b3c};
  return sim=>{
    for(const car of sim.cars)sprites.get(car.id)?.setPosition(car.x,car.y).setRotation(car.angle);
    for(const head of heads){
      const active=signalState(head.intersection,sim.time,sim.config.signalTiming,head.axis);
      for(const state of Object.keys(head.lamps))head.lamps[state].setFillStyle(state===active?colors[state]:dark[state]);
    }
  };
}
export function createBeaconVisual(scene,config){
  const flash=scene.add.graphics().setDepth(12);
  return (vehicle,on,time)=>{
    flash.clear();
    if(!on)return;
    flash.setPosition(vehicle.x,vehicle.y).setRotation(vehicle.angle);
    const side=Math.floor(time/.19)%2?1:-1,x=config.length*(config.beaconPosition?.x??.13),y=side*config.width*(config.beaconPosition?.y??.30);
    flash.fillStyle(0x3c9bff,.18).fillCircle(x,y,21);
    flash.fillStyle(0x51b9ff,.4).fillCircle(x,y,11);
    flash.fillStyle(0x87daff,1).fillRoundedRect(x-4,y-4,8,8,2);
    flash.fillStyle(0xe8f7ff,1).fillCircle(x,y,2.4);
  };
}

export function createImpactVisual(scene,config){
  const g=scene.add.graphics().setDepth(13);
  return (vehicle,flashTime,damage,time)=>{
    g.clear();
    if(flashTime>0&&damage>0&&!vehicle.destroyed){
      const f=Math.min(1,flashTime/.24),rad=12+(1-f)*24;
      g.lineStyle(2,0xf6d8a1,f*.75).strokeCircle(vehicle.x,vehicle.y,rad);
    }
    if(vehicle.health<=30){
      const n=vehicle.destroyed?4:2;
      for(let i=0;i<n;i++){
        const phase=(time*.65+i*.23)%1;
        const x=vehicle.x+Math.cos(vehicle.angle)*config.length*.3+Math.sin(phase*6+i)*7-phase*15;
        const y=vehicle.y+Math.sin(vehicle.angle)*config.length*.3-phase*22;
        g.fillStyle(0x89918c,(1-phase)*.30).fillCircle(x,y,5+phase*12);
      }
    }
  };
}
