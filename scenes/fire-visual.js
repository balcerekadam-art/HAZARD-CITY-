export function createFireVisual(scene){
  const g=scene.add.graphics().setDepth(12),panel=document.getElementById('fire-panel');
  const button=document.getElementById('fire-action'),info=document.getElementById('fire-info');
  const m=scene.shared.dispatch,f=m.config.fire;
  let pointer=null;
  const release=()=>{pointer=null;scene.spray=false;};
  button.onpointerdown=e=>{
    e.preventDefault();
    if(pointer!==null||!m.fire)return;
    const c=scene.dispatchContext();
    if(m.fire.connect(c))return;
    if(m.fire.status(c)==='Hold to spray'){
      pointer=e.pointerId;button.setPointerCapture(pointer);scene.spray=true;
    }
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>{if(pointer===e.pointerId)release();});
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  return ()=>{
    g.clear();
    const fire=m.fire;
    panel.hidden=!fire;
    if(!fire){release();return;}
    const c=scene.dispatchContext(),s=fire.snapshot(),p=c.person;
    const hint=fire.status(c);
    if(hint!=='Hold to spray')release();
    button.textContent=hint.toUpperCase();
    button.disabled=hint!=='Connect hose'&&hint!=='Hold to spray';
    const line='FIRE '+Math.ceil(s.intensity)+'% · WATER '+Math.ceil(100*s.water/f.capacity)+'%';
    if(info.textContent!==line)info.textContent=line;
    if(s.connected&&p)g.lineStyle(3,0xd3ae65).lineBetween(c.vehicle.x,c.vehicle.y,p.x,p.y);
    const r=5+14*s.intensity/100;
    for(let i=0;i<5;i++){
      const a=i*1.257+s.time*.6,x=f.x+Math.cos(a)*r*.55,y=f.y+Math.sin(a)*r*.55;
      g.fillStyle(0xed5423,.88).fillCircle(x,y,r*(.58+.14*Math.sin(s.time*9+i)));
      g.fillStyle(0xffcd55,.95).fillCircle(x,y,r*.33);
      const t=(s.time*.48+i/5)%1;
      g.fillStyle(0x424442,.55*(1-t)).fillCircle(f.x+t*22,f.y-t*46,r*(.5+t));
    }
    if(s.spraying&&p)g.lineStyle(4,0x93dfff,.9).lineBetween(p.x,p.y,f.x,f.y);
  };
}
