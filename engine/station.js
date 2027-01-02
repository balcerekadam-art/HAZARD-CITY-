export const standardUnit='Unit 01';
export const reserveUnit='Unit 02';
const items=['service','tank','hose','pump','garage','reserve'];

export function stationState(expenses,selected){
  const owned=new Set(expenses.filter(e=>e.item!=='service').map(e=>e.item));
  return {owned:[...owned],capacity:owned.has('garage')?2:1,
    vehicles:owned.has('reserve')?[standardUnit,reserveUnit]:[standardUnit],selected};
}

export function readExpenses(entries,earned){
  if(!Array.isArray(entries))throw new Error('Invalid station expenses');
  const owned=new Set();
  let total=0;
  return entries.map(entry=>{
    if(!entry)throw new Error('Invalid station expense');
    const {item,pln,date}=entry;
    if(!items.includes(item)||!Number.isSafeInteger(pln)||pln<=0||
      typeof date!=='string'||!Number.isFinite(Date.parse(date))||
      owned.has(item)||(item==='reserve'&&!owned.has('garage')))throw new Error('Invalid station expense');
    total+=pln;
    if(!Number.isSafeInteger(total)||total>earned)throw new Error('Invalid station balance');
    if(item!=='service')owned.add(item);
    return {item,pln,date};
  });
}

export function upgradeFire(fire,station,catalogue){
  const find=id=>station.owned.includes(id)?catalogue.find(item=>item.id===id):null;
  return {...fire,capacity:fire.capacity*(find('tank')?.capacityMultiplier??1),
    lineLength:fire.lineLength+(find('hose')?.extraLength??0),
    flow:fire.flow*(find('pump')?.flowMultiplier??1)};
}

export function createFleet(){
  const parked=new Map();
  function service(vehicle){
    Object.assign(vehicle,{health:100,destroyed:false,damageRegions:{},impactCooldown:0});
  }
  return {
    service,
    switchUnit(vehicle,current,next){
      if(current===next)return;
      parked.set(current,{health:vehicle.health,destroyed:!!vehicle.destroyed,damageRegions:{...vehicle.damageRegions}});
      service(vehicle);
      Object.assign(vehicle,parked.get(next));
    },
    reset(){parked.clear();}
  };
}
