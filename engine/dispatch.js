import {createFire} from './fire.js?v=018';
// Session state for editable fictional incidents.
export function createDispatch(definitions=null,onResult=null,tuneFire=fire=>fire){
  const missions=Array.isArray(definitions)?definitions:definitions?[definitions]:[];
  let config=missions[0],training=config;
  let rescue,attempt;
  const within=({x,y},target)=>Math.hypot(x-target.x,y-target.y)<=target.radius;
  function finish(c,details={}){
    phase='complete';
    report={elapsed,condition:Math.round(c.vehicle.health),health:Math.round(c.health),message:config.report,...details};
    onResult?.(attempt,config,phase);
  }
  let phase,elapsed,report,fire;
  const active=()=>phase==='accepted'||phase==='responding'||phase==='onscene'||phase==='reporting';
  const missing=loadout=>config?config.required.filter(word=>!loadout.list('truck').some(i=>i.word===word)):[];
  const stopped=(v,limit)=>v&&Math.abs(v.speed)<=limit&&Math.hypot(v.driftX??0,v.driftY??0)<=limit;
  const api={
    get phase(){return phase;},
    get elapsed(){return elapsed;},
    missions,
    get available(){return phase==='available';},
    get carrying(){return phase==='onscene'&&rescue==='carrying';},
    get config(){return config;},
    select(id){
      if(phase!=='available')return false;
      const selected=missions.find(m=>m.id===id);
      if(!selected)return false;
      training=selected;api.reset();return true;
    },
    rescueAction(c){
      if(phase!=='onscene'||!rescue||c.driving||c.busy||!c.person||c.health<=0||c.vehicle?.destroyed)return null;
      const target=rescue==='searching'?config.rescue.casualty:config.rescue.safe;
      if(within(c.person,target))return rescue==='searching'?'PICK UP CASUALTY':'PLACE IN SAFE AREA';
      return null;
    },
    interact(c){
      if(!api.rescueAction(c))return false;
      if(rescue==='searching')rescue='carrying';
      else{rescue='safe';phase='reporting';}
      return true;
    },
    submit(c){
      if(phase!=='reporting'||c.health<=0||c.vehicle?.destroyed)return false;
      finish(c,{rescued:1});return true;
    },
    get fire(){return phase==='onscene'?fire:null;},
    reset(){fire=null;rescue=null;config=training;phase=config?'available':'inactive';elapsed=0;report=null;},
    accept(call){if(phase!=='available')return false;if(call)config=call;attempt=onResult?Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)),part=>part.toString(16).padStart(8,'0')).join(''):null;phase='accepted';return true;},
    missing,
    canDeploy(c){return phase==='accepted'&&c.driving&&!c.busy&&c.health>0&&c.vehicle&&!c.vehicle.destroyed&&stopped(c.vehicle,2)&&missing(c.loadout).length===0;},
    deploy(c){if(!api.canDeploy(c))return false;phase='responding';return true;},
    fail(reason){if(!active())return false;phase='failed';report={reason,elapsed};onResult?.(attempt,config,phase);return true;},
    step(dt,c){
      if(!active())return;
      if(c.health<=0||c.vehicle?.destroyed){api.fail(c.health<=0?'Firefighter incapacitated':'Unit 01 disabled');return;}
      if(phase==='onscene'){
        if(!fire)return;
        const result=fire.step(dt,c);
        if(result==='complete'){
          finish(c,{fire:fire.snapshot()});
        }
        return;
      }
      if(phase!=='responding')return;
      elapsed+=Math.max(0,dt);
      if(elapsed>=config.responseLimit){api.fail('Response time limit exceeded');return;}
      const v=c.vehicle,t=config.target;
      if(c.driving&&!c.busy&&stopped(v,config.stopSpeed)&&Math.hypot(v.x-t.x,v.y-t.y)<=t.radius&&missing(c.loadout).length===0){
        if(config.fire){phase='onscene';fire=createFire(tuneFire(config.fire));return;}
        if(config.rescue){phase='onscene';rescue='searching';return;}
        finish(c);
      }
    },
    target(){return rescue&&phase==='onscene'?(rescue==='searching'?config.rescue.casualty:config.rescue.safe):['accepted','responding'].includes(phase)?config.target:null;},
    snapshot(){return {phase,elapsed,...(missions.length>1?{missionId:config.id}:{}),...(rescue?{rescue}:{}),...(api.fire?{fire:fire.snapshot()}:{}),report:report?{...report}:null};}
  };
  api.reset();return api;
}
export function formatResponseTime(seconds){const s=Math.floor(seconds);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
