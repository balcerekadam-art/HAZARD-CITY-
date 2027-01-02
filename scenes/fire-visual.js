export function createFireVisual(scene){
  const g=scene.add.graphics().setDepth(12),panel=document.getElementById('fire-panel');
  const button=document.getElementById('fire-action'),info=document.getElementById('fire-info');
  const m=scene.shared.dispatch;
  const supply=document.createElement('button');
  supply.id='supply';supply.textContent='CONNECT HYDRANT';supply.hidden=true;
  panel.append(supply);
  supply.onclick=()=>m.fire?.attach(scene.dispatchContext());
  const label=scene.add.text(0,0,'HYDRANT',{fontFamily:'Arial',fontSize:'10px',backgroundColor:'#15558a',color:'#ffffff',padding:{x:4,y:2}}).setOrigin(.5).setDepth(9).setVisible(false);
  const hoses=scene.add.graphics().setDepth(7);
  const detach=document.createElement('button');
  detach.id='detach-line';detach.hidden=true;panel.append(detach);
  detach.onclick=()=>{release();m.fire?.disconnect();};
  function drawLine(line,colour){
    if(line.points.length<2)return;
    for(const [width,tint] of [[4,0x35312b],[2.5,colour]]){
      hoses.lineStyle(width,tint).beginPath().moveTo(line.points[0].x,line.points[0].y);
      for(const p of line.points.slice(1))hoses.lineTo(p.x,p.y);
      hoses.strokePath();
    }
  }
  let pointer=null;
  const release=()=>{pointer=null;scene.spray=false;};
  button.onclick=()=>m.fire?.connect(scene.dispatchContext());
  button.onpointerdown=e=>{
    e.preventDefault();
    if(pointer!==null||!m.fire)return;
    const c=scene.dispatchContext();
    if(m.fire.status(c)==='Hold to spray'){
      pointer=e.pointerId;button.setPointerCapture(pointer);scene.spray=true;
    }
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,e=>{if(pointer===e.pointerId)release();});
  button.addEventListener('keydown',e=>{
    if((e.code!=='Space'&&e.code!=='Enter')||m.fire?.status(scene.dispatchContext())!=='Hold to spray')return;
    e.preventDefault();e.stopPropagation();
    if(pointer===null){pointer='keyboard';scene.spray=true;}
  });
  button.addEventListener('keyup',e=>{
    if((e.code==='Space'||e.code==='Enter')&&pointer==='keyboard'){
      e.preventDefault();e.stopPropagation();release();
    }
  });
  button.addEventListener('blur',()=>{if(pointer==='keyboard')release();});
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  return ()=>{
    g.clear();hoses.clear();
    const fire=m.fire;
    const f=m.config?.fire,h=f?.hydrant;
    panel.hidden=!fire;label.setVisible(!!fire&&!!h);
    if(!fire){release();return;}
    const c=scene.dispatchContext(),s=fire.snapshot(),p=c.person;
    supply.hidden=!fire.canSupply(c);
    if(s.supply)drawLine(s.feed,0x55baff);
    detach.hidden=!s.connected;
    if(s.connected){
      const pct=Math.min(100,Math.round(100*s.attack.length/s.attack.limit));
      const caption=(s.taut?'AT LIMIT':'HOSE '+pct+'%')+' · DISCONNECT';
      if(detach.textContent!==caption)detach.textContent=caption;
      drawLine(s.attack,s.taut?0xff7850:0xe6be78);
    }
    if(h){
      label.setPosition(h.x,h.y-16);
      g.fillStyle(0x1666ba).fillCircle(h.x,h.y,8).lineStyle(2,0xffffff).strokeCircle(h.x,h.y,8);
    }
    const hint=fire.status(c);
    if(hint!=='Hold to spray')release();
    button.textContent=hint.toUpperCase();
    button.disabled=hint!=='Connect hose'&&hint!=='Hold to spray';
    const flames=s.zones.filter(z=>z.intensity>0).length;
    const hotSpots=s.zones.filter(z=>z.intensity===0&&z.heat>=f.ignitionHeat).length;
    const line='FLAMES '+flames+' · HOT SPOTS '+hotSpots+' · WATER '+Math.ceil(100*s.water/fire.capacity)+'%'+(s.supply?' · HYDRANT ON':'');
    if(info.textContent!==line)info.textContent=line;

    for(const z of s.zones){
      const r=5+14*z.intensity/100;
      if(z.intensity===0&&z.heat>=f.ignitionHeat){
        g.lineStyle(2,0xf5a33e,.9).strokeCircle(z.x,z.y,10);
      }
      for(let i=0;i<5;i++){
        const a=i*1.257+s.time*.6,x=z.x+Math.cos(a)*r*.55,y=z.y+Math.sin(a)*r*.55;
        if(z.intensity>0){
          g.fillStyle(0xed5423,.88).fillCircle(x,y,r*(.58+.14*Math.sin(s.time*9+i)));
          g.fillStyle(0xffcd55,.95).fillCircle(x,y,r*.33);
        }
        const t=(s.time*.48+i/5)%1;
        g.fillStyle(0x424442,z.smoke*.7*(1-t)).fillCircle(z.x+t*22,z.y-t*46,r*(.5+t));
      }
    }
    if(s.jet&&p)g.lineStyle(4,0x93dfff,.9).lineBetween(p.x,p.y,s.jet.x,s.jet.y);
  };
}
