// One accessible item panel, shared between both gameplay scenes.
export function createLoadoutUI(shared,vocabulary){
  const words=new Map(vocabulary.entries.map(e=>[e.id,e]));
  const overlay=document.getElementById('loadout-card'),list=document.getElementById('loadout-items');
  let context=null;
  const ui={active:false,close(){ui.active=false;context=null;overlay.hidden=true;},open(ctx){context=ctx;ui.active=true;overlay.hidden=false;ui.render();},toggle(ctx){if(ui.active)ui.close();else ui.open(ctx);},render(){
    if(!ui.active)return;
    const {loadout}=shared,{location,position,fixture,compartment}=context;
    const carried=loadout.list('carried'),truck=loadout.list('truck');
    const text=(id,v)=>document.getElementById(id).textContent=v;
    text('loadout-title',compartment?'UNIT 01 · EQUIPMENT COMPARTMENT':fixture?'STATION · EQUIPMENT':'PERSONAL INVENTORY');
    text('loadout-summary',`Carrying ${carried.length}/${loadout.config.carryCapacity} · Vehicle loaded ${loadout.progress()}/${loadout.config.required.length}`);
    list.replaceChildren();
    function row(item,label,actions){
      const el=document.createElement('div');el.className='item-row';
      const name=document.createElement('div');const word=words.get(item.word);
      const strong=document.createElement('strong');strong.textContent=word?.term??item.word;name.append(strong);
      const small=document.createElement('small');small.textContent=label+' · '+(word?.polish??'');name.append(small);el.append(name);
      const controls=document.createElement('div');controls.className='item-actions';
      for(const [caption,from,to,pos] of actions){
        const b=document.createElement('button');b.type='button';b.textContent=caption;
        b.disabled=(to==='carried'&&carried.length>=loadout.config.carryCapacity)||(to==='truck'&&truck.length>=loadout.config.truckCapacity);
        b.addEventListener('click',()=>{loadout.transfer(item.id,from,to,pos);ui.render();});controls.append(b);
      }
      el.append(controls);list.append(el);
    }
    for(const i of carried)row(i,'Carried',[...(compartment?[['STORE','carried','truck']]:[]),...(fixture===i.fixture?[['RETURN','carried','station']]:[]),['DROP','carried','ground',{...position,location}]]);
    if(fixture)for(const i of loadout.atFixture(fixture))row(i,'Station stock',[['TAKE','station','carried']]);
    if(compartment)for(const i of truck)row(i,'Vehicle compartment',[['TAKE','truck','carried']]);
    for(const i of loadout.nearby(location,position))row(i,'On ground',[['PICK UP','ground','carried']]);
    if(!list.children.length){const p=document.createElement('p');p.textContent='No equipment here.';list.append(p);}
    text('loadout-requirements',loadout.config.required.map(word=>`${truck.some(i=>i.word===word)?'✓':'○'} ${words.get(word)?.term??word}`).join(' · '));
  }};
  document.getElementById('close-loadout').addEventListener('click',()=>ui.close());
  return ui;
}
export function renderLoadoutHUD(shared){
  const h=shared.health,v=Math.round(h.value);
  const meter=document.getElementById('person-meter');
  if(meter.getAttribute('aria-valuenow')!==String(v)){
    const fill=document.getElementById('person-fill');
    fill.style.width=v+'%';
    fill.style.background=v<=30?'#f06a54':v<=70?'#e6b353':'#76c68e';
    document.getElementById('person-value').textContent=v+'%';
    meter.setAttribute('aria-valuenow',String(v));
  }
  document.getElementById('injury-flash').hidden=h.flash<=0;
  document.getElementById('person-down').hidden=v>0;
  const l=shared.loadout, done=l.progress()===l.config.required.length;
  const progress=document.getElementById('loadout-progress'),label=done?'UNIT 01 READY':`LOADOUT ${l.progress()}/${l.config.required.length}`;if(progress.textContent!==label)progress.textContent=label;
}
export function drawDroppedItems(g,loadout,location){
  g.clear();
  for(const i of loadout.list('ground'))if(i.position.location===location){
    const {x,y}=i.position;g.fillStyle(0x282e2e,.85).fillRoundedRect(x-6,y-5,12,10,2);
    g.lineStyle(1.5,0xf3cf88).strokeRoundedRect(x-6,y-5,12,10,2);g.fillStyle(0xf3cf88).fillCircle(x,y,2);
  }
}
