// Fictional balancing values come from the mission. Distances are world pixels.
import {nearCompartment} from './loadout.js?v=010';
import {createHose,clearSegment} from './hose.js?v=013';
export function createFire(f){
  const h=f.hydrant;
  const attack=createHose(f.lineLength),feed=createHose(h?.length??0);
  let supply=false,taut=false;
  function disconnect(){connected=false;taut=false;spraying=false;attack.clear();}
  function inReach(c){
    return h&&feed.route(h,c.vehicle,c.blocks,false);
  }
  function canSupply(c){
    return !supply&&inReach(c)&&!c.busy&&!c.driving&&!!c.person&&Math.hypot(c.person.x-h.x,c.person.y-h.y)<=h.reach;
  }
  const zones=(f.zones??[f]).map(({x,y,initial})=>({
    x,y,intensity:initial,heat:initial,emberTime:0,smoke:initial/100
  }));
  const ignition=f.ignitionHeat??Infinity;
  const needsWater=z=>z.intensity>0||z.heat>=ignition;
  let jet=null;
  function aim(c){
    let target=null,nearest=Infinity,blocked=false;
    for(const z of zones){
      if(!needsWater(z))continue;
      const distance=Math.hypot(c.person.x-z.x,c.person.y-z.y);
      if(distance>f.range||distance>=nearest)continue;
      if(!clearSegment(c.person,z,c.blocks??[])){blocked=true;continue;}
      nearest=distance;target=z;
    }
    return {target,blocked};
  }
  let water=f.capacity,connected=false,spraying=false,time=0;
  function status(c){
    const p=c.person,v=c.vehicle;
    if(!p||c.driving)return 'Exit Unit 01';
    if(c.busy)return 'Finish interaction';
    if(!c.loadout.list('carried').some(i=>i.word==='hose'))return 'Take hose from compartment';
    if(water<=0&&!supply)return inReach(c)?'Go to blue hydrant':'Move Unit 01 to hydrant';
    if(!connected)return nearCompartment(p,v,c.dimensions)?'Connect hose':'Return to compartment';
    if(Math.hypot(p.x-v.x,p.y-v.y)>f.lineLength)return 'Move closer to Unit 01';
    const {target,blocked}=aim(c);
    if(!target)return blocked?'Fire behind wall':'Move closer to fire';
    return 'Hold to spray';
  }
  return {
    capacity:f.capacity,
    status,canSupply,disconnect,
    canMove(c){
      if(!connected)return true;
      taut=!attack.route(c.vehicle,c.person,c.blocks,false);
      return !taut;
    },
    attach(c){if(!canSupply(c))return false;supply=feed.route(h,c.vehicle,c.blocks);return supply;},
    connect(c){if(status(c)!=='Connect hose')return false;connected=attack.route(c.vehicle,c.person,c.blocks);return connected;},
    step(dt,c){
      time+=dt;
      if(supply&&!feed.route(h,c.vehicle,c.blocks)){supply=false;feed.clear();}
      if(supply)water=Math.min(f.capacity,water+h.rate*dt);
      if(connected&&(!c.person||c.driving||!c.loadout.list('carried').some(i=>i.word==='hose')||
        !attack.route(c.vehicle,c.person,c.blocks)))disconnect();
      spraying=!!c.spray&&status(c)==='Hold to spray'&&water>0;
      const used=spraying?Math.min(water,dt*f.flow):0;
      water=Math.max(0,water-used);
      jet=spraying?aim(c).target:null;
      const sources=zones.filter(z=>z.intensity>0);
      for(const z of zones){
        if(z===jet){
          z.intensity=Math.max(0,z.intensity-used*f.effect);
          z.heat=Math.max(0,z.heat-used*(f.cooling??f.effect));
          z.emberTime=0;
        }else if(z.intensity>0){
          z.intensity=Math.min(100,z.intensity+dt*f.growth);
          z.heat=Math.min(100,z.heat+dt*(f.heating??f.growth));
        }else{
          const exposed=sources.some(source=>Math.hypot(source.x-z.x,source.y-z.y)<=f.spreadRadius
            &&clearSegment(source,z,c.blocks??[]));
          if(exposed)z.heat=Math.min(100,z.heat+dt*f.heating);
          else if(z.heat<ignition)z.heat=Math.max(0,z.heat-dt*f.growth);
          if(z.heat>=ignition){
            z.emberTime+=dt;
            if(z.emberTime>=2){z.intensity=8;z.emberTime=0;}
          }
        }
        const density=(z.intensity*.7+z.heat*.3)/100;
        z.smoke+=(density-z.smoke)*(1-Math.exp(-dt));
      }
      return zones.some(needsWater)?null:'complete';
    },
    snapshot(){return {attack:attack.snapshot(),feed:feed.snapshot(),taut,supply,intensity:Math.max(...zones.map(z=>z.intensity)),
      zones:zones.map(z=>({...z})),jet:spraying&&jet?{x:jet.x,y:jet.y}:null,water,connected,spraying,time};}
  };
}
