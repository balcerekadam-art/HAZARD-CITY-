export function createCareerUI(career,canOpen,clear){
  const element=id=>document.getElementById(id);
  const panel=element('career-panel'), name=element('career-name'), file=element('career-file');
  function render(){
    const s=career.snapshot();
    name.value=s.name;
    element('career-stats').textContent=
      'Level '+s.level+' · '+s.xp+' XP · '+s.pln.toLocaleString('en-GB')+' PLN';
    element('career-finances').textContent='Earned '+s.earnedPLN+' PLN · Expenses '+s.spentPLN+' PLN';
    element('career-totals').textContent=s.completed+' completed · '+s.failed+' failed';
    element('career-history').replaceChildren(...s.history.slice().reverse().map(row=>{
      const item=document.createElement('li');
      item.textContent=row.title+' · '+(row.outcome==='complete'
        ?'Completed · +'+row.xp+' XP · +'+row.pln+' PLN':'Failed');
      return item;
    }));
    element('career-status').textContent=career.message;
  }
  element('career-open').onclick=()=>{
    if(!canOpen())return;
    clear();render();panel.showModal();name.focus();
  };
  panel.addEventListener('keydown',event=>event.stopPropagation());
  panel.addEventListener('keyup',event=>event.stopPropagation());
  panel.addEventListener('close',clear);
  name.onchange=()=>{career.rename(name.value);render();};
  element('career-save').onclick=()=>{if(career.rename(name.value))career.save();render();};
  element('career-load').onclick=()=>{
    if(window.confirm('Load the local save? Unsaved changes in this session will be replaced.'))career.load();
    render();
  };
  element('career-close').onclick=()=>panel.close();
  element('career-new').onclick=()=>{
    if(window.confirm('Start a new career? This replaces your current career and local save.')){
      career.newCareer();render();
    }
  };
  element('career-export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([career.exportJSON()],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;link.download='hazard-city-career.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  file.onchange=async()=>{
    const selected=file.files[0];
    file.value='';
    if(!selected)return;
    try{career.importJSON(await selected.text(),()=>window.confirm('Replace the current career with this backup?'));render();}
    catch{element('career-status').textContent='Could not read the file. Current progress kept.';}
  };
}
