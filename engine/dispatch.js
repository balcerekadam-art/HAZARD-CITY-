// One editable fictional field-test incident. Engine rules are not operational procedures.
export function createDispatch(config=null){
  let phase,elapsed,report;
  const active=()=>phase==='accepted'||phase==='responding';
  const missing=loadout=>config?config.required.filter(word=>!loadout.list('truck').some(i=>i.word===word)):[];
  const stopped=(v,limit)=>v&&Math.abs(v.speed)<=limit&&Math.hypot(v.driftX??0,v.driftY??0)<=limit;
  const api={
    config,
    reset(){phase=config?'available':'inactive';elapsed=0;report=null;},
    accept(){if(phase!=='available')return false;phase='accepted';return true;},
    missing,
    canDeploy(c){return phase==='accepted'&&c.driving&&!c.busy&&c.health>0&&c.vehicle&&!c.vehicle.destroyed&&stopped(c.vehicle,2)&&missing(c.loadout).length===0;},
    deploy(c){if(!api.canDeploy(c))return false;phase='responding';return true;},
    fail(reason){if(!active())return false;phase='failed';report={reason,elapsed};return true;},
    step(dt,c){
      if(!active())return;
      if(c.health<=0||c.vehicle?.destroyed){api.fail(c.health<=0?'Firefighter incapacitated':'Unit 01 disabled');return;}
      if(phase!=='responding')return;
      elapsed+=Math.max(0,dt);
      const v=c.vehicle,t=config.target;
      if(c.driving&&!c.busy&&stopped(v,config.stopSpeed)&&Math.hypot(v.x-t.x,v.y-t.y)<=t.radius&&missing(c.loadout).length===0){
        phase='complete';report={elapsed,condition:Math.round(v.health),health:Math.round(c.health),message:config.report};
      }
    },
    target(){return active()?config.target:null;},
    snapshot(){return {phase,elapsed,report:report?{...report}:null};}
  };
  api.reset();return api;
}
export function formatResponseTime(seconds){const s=Math.floor(seconds);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
