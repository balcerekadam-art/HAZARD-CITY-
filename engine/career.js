import {readExpenses,standardUnit,stationState} from './station.js?v=018';
export const careerKey='hazard-city-career-v1';
const empty=()=>({version:3,name:'Firefighter',history:[],expenses:[],selected:standardUnit,words:[]});
const amount=value=>Number.isSafeInteger(value)&&value>=0;
const label=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
export function createCareer(config,storage,shop=null){
  let profile=empty(),message='',protectedSave=false,knownSave;
  function decode(text){
    const value=JSON.parse(text);
    if(![1,2,3].includes(value?.version)||!label(value.name,40)||!Array.isArray(value.history))throw new Error();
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
    const expenses=value.version===1?[]:readExpenses(value.expenses,pln);
    const selected=value.version===1?standardUnit:value.selected;
    if(!stationState(expenses,selected).vehicles.includes(selected))throw new Error('Invalid vehicle selection');
    const words=value.version<3?[]:value.words;
    if(!Array.isArray(words)||!words.every(id=>label(id,80))||new Set(words).size!==words.length)throw new Error('Invalid vocabulary journal');
    return {version:3,name:value.name.trim(),history,expenses,selected,words};
  }
  function persist(candidate,success,replace=false){
    try{
      if(!replace&&(protectedSave||(knownSave!==undefined&&storage.getItem(careerKey)!==knownSave))){
        message='Local save is unreadable or has changed. Export a backup before replacing it.';
        return false;
      }
      const text=JSON.stringify(candidate);
      storage.setItem(careerKey,text);
      knownSave=text;protectedSave=false;
      message=success;
      return true;
    }catch{
      message='Local save unavailable. Export a JSON backup to keep this career.';
      return false;
    }
  }
  const api={
    get message(){return message;},
    words(){return [...profile.words];},
    discover(ids){
      const added=[...new Set(ids)].filter(id=>!profile.words.includes(id));
      if(!added.length)return false;
      profile.words.push(...added);
      persist(profile,'Vocabulary updated.');
      return true;
    },
    station(){return {...stationState(profile.expenses,profile.selected),id:shop?.stationId??'station-01'};},
    purchase(id,{needsService=false}={}){
      const item=shop?.catalogue.find(entry=>entry.id===id),station=api.station();
      if(!item||!Number.isSafeInteger(item.price)||item.price<=0){message='Invalid purchase.';return false;}
      if(station.owned.includes(id)){message='Already purchased.';return false;}
      if(id==='reserve'&&station.vehicles.length>=station.capacity){message='Expand the garage first.';return false;}
      if(id==='service'&&!needsService){message='A damaged engine must be parked at the station.';return false;}
      if(api.snapshot().pln<item.price){message='Insufficient funds.';return false;}
      const expenses=[...profile.expenses,{item:id,pln:item.price,date:new Date().toISOString()}];
      try{readExpenses(expenses,api.snapshot().earnedPLN);}
      catch{message='Invalid purchase.';return false;}
      const candidate={...profile,expenses};
      if(!persist(candidate,item.name+' purchased.'))return false;
      profile=candidate;return true;
    },
    selectVehicle(selected){
      if(!api.station().vehicles.includes(selected)){message='Vehicle unavailable.';return false;}
      const candidate={...profile,selected};
      if(!persist(candidate,selected+' selected.'))return false;
      profile=candidate;return true;
    },
    rename(name){
      if(!label(name,40)){message='Enter a name of 1 to 40 characters.';return false;}
      profile.name=name.trim();message='Name updated.';return true;
    },
    snapshot(){
      let xp=0,pln=0,completed=0;
      for(const row of profile.history){xp+=row.xp;pln+=row.pln;if(row.outcome==='complete')completed++;}
      const spentPLN=profile.expenses.reduce((total,row)=>total+row.pln,0);
      return {name:profile.name,xp,pln:pln-spentPLN,earnedPLN:pln,spentPLN,
        expenses:profile.expenses.map(row=>({...row})),level:config.levels.filter(threshold=>xp>=threshold).length,
        completed,failed:profile.history.length-completed,history:profile.history.map(row=>({...row}))};
    },
    record(id,mission,outcome){
      if(profile.history.some(row=>row.id===id))return false;
      const reward=outcome==='complete'?(mission.reward??config.rewards[mission.id]):null;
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
        if(text===null){knownSave=null;protectedSave=false;message='No local career save found.';return false;}
        profile=decode(text);knownSave=text;protectedSave=false;message='Career loaded.';return true;
      }catch{protectedSave=true;message='Local career save is unavailable or invalid. Automatic replacement is blocked.';return false;}
    },
    exportJSON(){return JSON.stringify(profile,null,2);},
    importJSON(text,confirmReplace=()=>true){
      let candidate;
      try{candidate=decode(text);}
      catch{message='Invalid career file. Current progress kept.';return false;}
      if(!confirmReplace()){message='Import cancelled. Current progress kept.';return false;}
      if(storage&&!persist(candidate,'Career imported and saved.',true))return false;
      profile=candidate;
      return true;
    },
    newCareer(){
      const candidate=empty();
      if(!persist(candidate,'New career started.',true))return false;
      profile=candidate;return true;
    }
  };
  return api;
}
