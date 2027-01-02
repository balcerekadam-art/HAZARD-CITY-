const lessons=[
  ['Drive and walk','Hold W / Up or ACCEL. to drive. Steer while moving with A and D, the arrows or the touch steering buttons. S / Down brakes and then reverses. Space is the handbrake. Stop and press E or EXIT VEHICLE, then use the same direction controls on foot. F or the pace button changes walking speed.'],
  ['Prepare at the station','Walk to the marked entrance and use E or the interaction button. Inspect the equipment and take the radio for Courtyard Rescue. Return to the side or rear of the stopped engine. Open COMPARTMENT with I or the inventory button and store the radio.'],
  ['Answer a call','Open DISPATCH while stopped. Choose Courtyard Rescue under Training incident, accept it, then board. Once the radio is aboard, open DISPATCH again and choose RESPOND. Follow the amber marker on the minimap and stop inside the ring. You can also review, accept or decline timed incoming calls.'],
  ['Rescue and firefighting','On foot, use the interaction button at the casualty marker and again at the safe area. Open DISPATCH and submit your report. On a fire call, take the hose from COMPARTMENT, connect it beside the engine and hold HOLD TO SPRAY within reach. Cool glowing hot spots as well as flames. First Fire has a blue hydrant marker.'],
  ['Build your career','Completed calls pay XP and PLN. Return to the station and open FIRE SERVICE HQ inside to service the engine or buy upgrades. Career shows your records, backups and Vocabulary journal. Discover words by visiting districts, inspecting equipment and completing calls. Reset restores the field session and keeps your career.']
];

export function createAlphaMenu(career,continued,start){
  const el=id=>document.getElementById(id);
  const panel=el('alpha-menu'),options=el('alpha-options'),guide=el('alpha-guide'),credits=el('alpha-credits');
  const status=el('alpha-status'),file=el('alpha-import-file');
  let step=0,startAfterGuide=false,reading=false;
  function show(section){
    options.hidden=section!==options;
    guide.hidden=section!==guide;
    credits.hidden=section!==credits;
    const focus=section.querySelector('button:not([disabled])');
    focus?.focus();
  }
  function lesson(){
    const [title,body]=lessons[step];
    el('alpha-lesson-title').textContent=title;
    el('alpha-lesson-text').textContent=body;
    el('alpha-lesson-index').textContent='Step '+(step+1)+' of '+lessons.length;
    el('alpha-prev').disabled=step===0;
    el('alpha-next').textContent=step===lessons.length-1?(startAfterGuide?'Start patrol':'Main menu'):'Next';
    el('alpha-guide-back').textContent=startAfterGuide?'Skip tutorial':'Back';
  }
  function tutorial(launch){
    step=0;startAfterGuide=launch;lesson();show(guide);
  }
  function play(){panel.close();start();}
  function back(){
    if(startAfterGuide)play();
    else show(options);
  }
  el('alpha-continue').onclick=()=>continued?play():tutorial(true);
  el('alpha-new').onclick=()=>{
    if(!window.confirm('Start a new career? This replaces the current local career. Export a backup from Career before replacing progress.'))return;
    if(career.newCareer()){status.textContent=career.message;tutorial(true);}
    else status.textContent=career.message;
  };
  el('alpha-how').onclick=()=>tutorial(false);
  el('alpha-show-credits').onclick=()=>show(credits);
  el('alpha-credits-back').onclick=()=>show(options);
  el('alpha-guide-back').onclick=back;
  el('alpha-prev').onclick=()=>{step--;lesson();};
  el('alpha-next').onclick=()=>{if(step===lessons.length-1)back();else{step++;lesson();}};
  el('alpha-import').onclick=()=>file.click();
  file.onchange=async()=>{
    const selected=file.files[0];file.value='';
    if(!selected||reading)return;
    reading=true;
    for(const button of options.querySelectorAll('button'))button.disabled=true;
    try{
      continued=career.importJSON(await selected.text(),()=>window.confirm('Replace the current career with this backup?'))||continued;
      status.textContent=career.message;
    }catch{status.textContent='Could not read the file. Current progress kept.';}
    finally{
      reading=false;
      for(const button of options.querySelectorAll('button'))button.disabled=false;
      el('alpha-continue').focus();
    }
  };
  for(const event of ['keydown','keyup'])panel.addEventListener(event,e=>e.stopPropagation());
  panel.addEventListener('cancel',e=>e.preventDefault());
  status.textContent=continued?'Saved career ready.':career.message;
  panel.showModal();
  show(options);
}
