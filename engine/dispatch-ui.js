import {formatResponseTime} from './dispatch.js?v=009';
const labels={available:'CALL AVAILABLE',accepted:'PREPARE UNIT 01',responding:'EN ROUTE',onscene:'ON SCENE',complete:'INCIDENT CLOSED',failed:'RESPONSE FAILED',inactive:'NO CALL'};
export function createDispatchUI(shared,context,clear){
  const m=shared.dispatch,card=document.getElementById('dispatch-card'),open=document.getElementById('dispatch-open'),action=document.getElementById('dispatch-action');
  const set=(id,value)=>{const e=document.getElementById(id);if(e.textContent!==String(value))e.textContent=String(value);};
  const terms={hose:'fire hose',scba:'breathing apparatus (SCBA)',extinguisher:'fire extinguisher',radio:'radio'};
  const api={get active(){return !card.hidden;},
    close(){if(!card.hidden){card.hidden=true;clear();}},
    render(){
      const s=m.snapshot(),c=context(),missing=m.missing(shared.loadout);
      set('dispatch-status',labels[s.phase]+(s.phase==='responding'?' · '+formatResponseTime(s.elapsed):''));
      open.disabled=!!c.busy||!c.ready||c.health<=0||c.vehicle?.destroyed||c.driving&&(Math.abs(c.vehicle.speed)>2||Math.hypot(c.vehicle.driftX,c.vehicle.driftY)>2);
      if(!api.active)return;
      set('dispatch-title',m.config.title);set('dispatch-address',m.config.address);
      set('dispatch-brief',s.phase==='complete'?s.report.message:s.phase==='failed'?s.report.reason:m.config.briefing);
      set('dispatch-detail',m.fire?m.fire.status(c)+' · Arrival '+formatResponseTime(s.elapsed):s.phase==='complete'?'Response time '+formatResponseTime(s.report.elapsed)+' · Vehicle '+s.report.condition+'% · Firefighter '+s.report.health+'%':s.phase==='failed'?'Response time '+formatResponseTime(s.elapsed)+' · Reset to retry':s.phase==='responding'?'Follow the amber marker. Stop Unit 01 within the arrival area. Time: '+formatResponseTime(s.elapsed):missing.length?'Load: '+missing.map(w=>terms[w]??w).join(', ')+'.':'All required equipment aboard. Board and stop Unit 01 to respond.');
      action.hidden=s.phase==='failed'||!!m.fire||s.phase==='responding'||s.phase==='inactive';action.disabled=s.phase==='accepted'&&!m.canDeploy(c);
      action.textContent=s.phase==='available'?'ACCEPT CALL':s.phase==='accepted'?'RESPOND':s.phase==='complete'||s.phase==='failed'?'NEW CALL':'';
    }
  };
  open.onclick=()=>{if(open.disabled)return;clear();card.hidden=false;api.render();};
  document.getElementById('dispatch-close').onclick=api.close;
  action.onclick=()=>{const {phase}=m.snapshot();if(phase==='available'){m.accept();api.close();}else if(phase==='accepted'){if(m.deploy(context()))api.close();}else if(phase==='complete'||phase==='failed'){m.reset();api.render();}};
  return api;
}
