// Fictional balancing values come from the mission. Distances are world pixels.
import {nearCompartment} from './loadout.js?v=009';
export function createFire(f){
  let intensity=f.initial,water=f.capacity,connected=false,spraying=false,time=0;
  function status(c){
    const p=c.person,v=c.vehicle;
    if(!p||c.driving)return 'Exit Unit 01';
    if(c.busy)return 'Finish interaction';
    if(!c.loadout.list('carried').some(i=>i.word==='hose'))return 'Take hose from compartment';
    if(!connected)return nearCompartment(p,v,c.dimensions)?'Connect hose':'Return to compartment';
    if(Math.hypot(p.x-v.x,p.y-v.y)>f.lineLength)return 'Move closer to Unit 01';
    if(Math.hypot(p.x-f.x,p.y-f.y)>f.range)return 'Move closer to fire';
    return 'Hold to spray';
  }
  return {
    status,
    connect(c){if(status(c)!=='Connect hose')return false;connected=true;return true;},
    step(dt,c){
      time+=dt;
      if(!c.person||c.driving||!c.loadout.list('carried').some(i=>i.word==='hose'))connected=false;
      spraying=!!c.spray&&status(c)==='Hold to spray'&&water>0;
      const used=spraying?Math.min(water,dt*f.flow):0;
      water=Math.max(0,water-used);
      intensity=Math.max(0,Math.min(100,intensity+(spraying?-used*f.effect:dt*f.growth)));
      return intensity<=0?'complete':water<=0?'empty':null;
    },
    snapshot(){return {intensity,water,connected,spraying,time};}
  };
}
