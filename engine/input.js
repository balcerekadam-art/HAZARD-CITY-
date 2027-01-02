const keys = Object.freeze({ArrowUp:'forward',KeyW:'forward',ArrowDown:'reverse',KeyS:'reverse',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'handbrake',ShiftLeft:'run',ShiftRight:'run'});
export function createInput(reset,interact,inventory) {
  const keyboard = new Set(), pointers = new Map();
  const buttons = [...document.querySelectorAll('[data-control]')];
  let pace=1;
  const paceButton=document.querySelector('[data-control="run"]');
  function cycle(){
    pace=(pace+1)%3;
    const label=['WALK','BRISK','SPRINT'][pace];
    paceButton.querySelector('small').textContent=label;
    paceButton.setAttribute('aria-label','Change pace, currently '+label);
  }
  paceButton.addEventListener('click',cycle);
  const read = () => {
    const active = new Set([...keyboard].map(code=>keys[code]));
    for (const control of pointers.values()) active.add(control);
    if(pace===2)active.add('run');else if(pace===1)active.add('brisk');
    return Object.fromEntries(['forward','reverse','left','right','handbrake','run','brisk'].map(k=>[k,active.has(k)]));
  };
  const refresh = () => {
    const input=read();
    for(const button of buttons) button.classList.toggle('active',input[button.dataset.control]);
  };
  const clear=()=>{keyboard.clear();pointers.clear();refresh();};
  window.addEventListener('keydown',e=>{
    if(e.target?.matches?.('input, select, textarea, [contenteditable=true]'))return;
    if(e.code==='KeyF'&&!e.repeat&&!paceButton.hidden)cycle();
    if(keys[e.code]){e.preventDefault();keyboard.add(e.code);refresh();}
    if(e.code==='KeyE'&&!e.repeat){e.preventDefault();clear();interact();}
    if(e.code==='KeyI'&&!e.repeat){e.preventDefault();clear();inventory?.();}
    if(e.code==='KeyR'&&!e.repeat){e.preventDefault();clear();reset();}
  });
  window.addEventListener('keyup',e=>{if(keys[e.code]){e.preventDefault();keyboard.delete(e.code);refresh();}});
  for(const button of buttons){
    if(button===paceButton)continue;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);pointers.set(e.pointerId,button.dataset.control);refresh();});
    for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,e=>{pointers.delete(e.pointerId);refresh();});
    button.addEventListener('contextmenu',e=>e.preventDefault());
  }
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  document.getElementById('reset').addEventListener('click',()=>{clear();reset();});
  document.getElementById('restart-test')?.addEventListener('click',()=>{clear();reset();});
  for(const id of ['interact','exit-wreck','close-equipment'])document.getElementById(id)?.addEventListener('click',()=>{clear();interact();});
  document.getElementById('inventory')?.addEventListener('click',()=>{clear();inventory?.();});
  return {read,clear};
}
