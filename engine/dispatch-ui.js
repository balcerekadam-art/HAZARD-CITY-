import {formatResponseTime} from './dispatch.js?v=020';
const labels={available:'CALL AVAILABLE',accepted:'PREPARE UNIT 01',responding:'EN ROUTE',onscene:'ON SCENE',reporting:'REPORT READY',complete:'INCIDENT CLOSED',failed:'RESPONSE FAILED',inactive:'NO CALL'};
export function createDispatchUI(shared,context,clear,incoming){
  const m=shared.dispatch,card=document.getElementById('dispatch-card'),open=document.getElementById('dispatch-open'),action=document.getElementById('dispatch-action');
  let reviewing=false;
  const review=document.getElementById('dispatch-review'),decline=document.getElementById('dispatch-decline');
  review.onclick=()=>{reviewing=!reviewing;api.render();};
  decline.onclick=()=>{incoming.clear();reviewing=false;api.render();};
  const picker=document.getElementById('dispatch-picker'),select=document.getElementById('dispatch-mission');
  for(const mission of m.missions)select.add(new Option(mission.title,mission.id));
  select.onchange=()=>{m.select(select.value);api.render();};
  const set=(id,value)=>{const e=document.getElementById(id);if(e.textContent!==String(value))e.textContent=String(value);};
  const terms={hose:'fire hose',scba:'breathing apparatus (SCBA)',extinguisher:'fire extinguisher',radio:'radio'};
  const api={get active(){return !card.hidden;},
    close(){if(!card.hidden){card.hidden=true;clear();}},
    render(){
      const {phase,elapsed}=m,c=context();
      const offer=m.available?incoming?.pending:null;
      if(!offer)reviewing=false;
      set('dispatch-status',(offer?'INCOMING CALL':labels[phase])+(phase==='responding'?' · '+formatResponseTime(elapsed):''));
      open.disabled=!!c.busy||!c.ready||(phase!=='failed'&&(c.health<=0||c.vehicle?.destroyed))||c.driving&&(Math.abs(c.vehicle.speed)>2||Math.hypot(c.vehicle.driftX,c.vehicle.driftY)>2);
      if(!api.active)return;
      const s=m.snapshot(),missing=m.missing(shared.loadout);
      review.hidden=!offer;decline.hidden=!offer||!reviewing;
      review.textContent=reviewing?'TRAINING SCENARIOS':'REVIEW INCOMING CALL';
      if(offer&&reviewing){
        picker.hidden=true;
        set('dispatch-title',offer.title);set('dispatch-address',offer.address);
        set('dispatch-brief',offer.briefing);
        set('dispatch-detail',offer.difficulty+' · '+offer.responseLimit+' s response limit · '+offer.reward.pln+' PLN · '+offer.reward.xp+' XP');
        action.hidden=false;action.disabled=false;action.textContent='ACCEPT INCOMING CALL';
        return;
      }
      picker.hidden=s.phase!=='available'||m.missions.length<2;
      if(m.config)select.value=m.config.id;
      set('dispatch-title',m.config?.title??'No call');set('dispatch-address',m.config?.address??'');
      set('dispatch-brief',s.phase==='complete'?s.report.message:s.phase==='failed'?s.report.reason:m.config?.briefing??'');
      set('dispatch-detail',s.phase==='reporting'?'Casualty safe. Submit the incident report.':s.phase==='onscene'&&s.rescue?(s.rescue==='searching'?'Locate and pick up the casualty.':'Carry the casualty to the safe area.')+' · Arrival '+formatResponseTime(s.elapsed):m.fire?m.fire.status(c)+' · Arrival '+formatResponseTime(s.elapsed):s.phase==='complete'?'Response time '+formatResponseTime(s.report.elapsed)+' · Vehicle '+s.report.condition+'% · Firefighter '+s.report.health+'%':s.phase==='failed'?'Response time '+formatResponseTime(s.elapsed)+' · Reset to restore Unit 01 and firefighter health':s.phase==='responding'?'Follow the amber marker. Stop Unit 01 within the arrival area. Time: '+formatResponseTime(s.elapsed):missing.length?'Load: '+missing.map(w=>terms[w]??w).join(', ')+'.':'All required equipment aboard. Board and stop Unit 01 to respond.');
      action.hidden=s.phase==='onscene'||s.phase==='responding'||s.phase==='inactive';action.disabled=s.phase==='accepted'&&!m.canDeploy(c);
      action.textContent=s.phase==='reporting'?'SUBMIT REPORT':s.phase==='available'?'ACCEPT CALL':s.phase==='accepted'?'RESPOND':s.phase==='complete'||s.phase==='failed'?'NEW CALL':'';
    }
  };
  open.onclick=()=>{if(open.disabled)return;clear();card.hidden=false;api.render();};
  document.getElementById('dispatch-close').onclick=api.close;
  action.onclick=()=>{const {phase}=m;if(phase==='available'){const call=reviewing?incoming?.pending:null;if(m.accept(call)){incoming?.clear();reviewing=false;api.close();}}else if(phase==='accepted'){if(m.deploy(context()))api.close();}else if(phase==='reporting'){m.submit(context());api.render();}else if(phase==='complete'||phase==='failed'){m.reset();api.render();}};
  return api;
}
