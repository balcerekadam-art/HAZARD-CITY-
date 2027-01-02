export const careerKey='hazard-city-career-v1';
const empty=()=>({version:1,name:'Firefighter',history:[]});
const amount=value=>Number.isSafeInteger(value)&&value>=0;
const label=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
export function createCareer(config,storage){
  let profile=empty(), message='';
  function decode(text){
    const value=JSON.parse(text);
    if(value?.version!==1||!label(value.name,40)||!Array.isArray(value.history))throw new Error();
    const ids=new Set();
    let xp=0,pln=0;
    const history=value.history.map(entry=>{
      if(!entry)throw new Error();
      const {id,mission,title,outcome,date,xp:earned,pln:paid}=entry;
      if(!label(id,80)||ids.has(id)||!label(mission,80)||!label(title,120)||
        !['complete','failed'].includes(outcome)||!label(date,40)||!Number.isFinite(Date.parse(date))||
        !amount(earned)||!amount(paid)||(outcome==='failed'&&(earned||paid)))throw new Error();
      ids.add(id);xp+=earned;pln+=paid;
      if(!amount(xp)||!amount(pln))throw new Error();
      return {id,mission,title,outcome,date,xp:earned,pln:paid};
    });
    return {version:1,name:value.name.trim(),history};
  }
  function persist(candidate,success){
    try{
      storage.setItem(careerKey,JSON.stringify(candidate));
      message=success;
      return true;
    }catch{
      message='Local save unavailable. Export a JSON backup to keep this career.';
      return false;
    }
  }
  const api={
    get message(){return message;},
    rename(name){
      if(!label(name,40)){message='Enter a name of 1 to 40 characters.';return false;}
      profile.name=name.trim();message='Name updated.';return true;
    },
    snapshot(){
      let xp=0,pln=0,completed=0;
      for(const row of profile.history){xp+=row.xp;pln+=row.pln;if(row.outcome==='complete')completed++;}
      return {name:profile.name,xp,pln,level:config.levels.filter(threshold=>xp>=threshold).length,
        completed,failed:profile.history.length-completed,history:profile.history.map(row=>({...row}))};
    },
    record(id,mission,outcome){
      if(profile.history.some(row=>row.id===id))return false;
      const reward=outcome==='complete'?config.rewards[mission.id]:null;
      const entry={id,mission:mission.id,title:mission.title,outcome,date:new Date().toISOString(),
        xp:reward?.xp??0,pln:reward?.pln??0};
      profile.history.push(entry);
      persist(profile,'Career saved.');
      return true;
    },
    save(){return persist(profile,'Career saved.');},
    load(){
      try{
        const text=storage.getItem(careerKey);
        if(text===null){message='No local career save found.';return false;}
        profile=decode(text);message='Career loaded.';return true;
      }catch{message='Local career save is unavailable or invalid.';return false;}
    },
    exportJSON(){return JSON.stringify(profile,null,2);},
    importJSON(text){
      let candidate;
      try{candidate=decode(text);}
      catch{message='Invalid career file. Current progress kept.';return false;}
      profile=candidate;
      persist(profile,'Career imported and saved.');
      return true;
    },
    newCareer(){
      const candidate=empty();
      if(!persist(candidate,'New career started.'))return false;
      profile=candidate;return true;
    }
  };
  return api;
}
