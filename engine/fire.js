// Fictional balancing values come from the mission. Distances are world pixels.
import {nearCompartment} from './loadout.js?v=010';
export function createFire(f){
  const h=f.hydrant;
  let supply=false;
  function inReach(c){
    return h&&Math.hypot(c.vehicle.x-h.x,c.vehicle.y-h.y)<=h.length;
  }
  function canSupply(c){
    return !supply&&inReach(c)&&!c.busy&&!c.driving&&!!c.person&&Math.hypot(c.person.x-h.x,c.person.y-h.y)<=h.reach;
  }
  let intensity=f.initial,water=f.capacity,connected=false,spraying=false,time=0;
  function status(c){
    const p=c.person,v=c.vehicle;
    if(!p||c.driving)return 'Exit Unit 01';
    if(c.busy)return 'Finish interaction';
    if(!c.loadout.list('carried').some(i=>i.word==='hose'))return 'Take hose from compartment';
    if(water<=0&&!supply)return inReach(c)?'Go to blue hydrant':'Move Unit 01 to hydrant';
    if(!connected)return nearCompartment(p,v,c.dimensions)?'Connect hose':'Return to compartment';
    if(Math.hypot(p.x-v.x,p.y-v.y)>f.lineLength)return 'Move closer to Unit 01';
    if(Math.hypot(p.x-f.x,p.y-f.y)>f.range)return 'Move closer to fire';
    return 'Hold to spray';
  }
  return {
    status,canSupply,
    attach(c){if(!canSupply(c))return false;supply=true;return true;},
    connect(c){if(status(c)!=='Connect hose')return false;connected=true;return true;},
    step(dt,c){
      time+=dt;
      if(supply&&!inReach(c))supply=false;
      if(supply)water=Math.min(f.capacity,water+h.rate*dt);
      if(!c.person||c.driving||!c.loadout.list('carried').some(i=>i.word==='hose'))connected=false;
      spraying=!!c.spray&&status(c)==='Hold to spray'&&water>0;
      const used=spraying?Math.min(water,dt*f.flow):0;
      water=Math.max(0,water-used);
      intensity=Math.max(0,Math.min(100,intensity+(spraying?-used*f.effect:dt*f.growth)));
      return intensity<=0?'complete':null;
    },
    snapshot(){return {supply,intensity,water,connected,spraying,time};}
  };
}
