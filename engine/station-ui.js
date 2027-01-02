export function createStationUI({career,shop,fleet,context,vehicleAtStation,input,scene,interior,dispatchUI}){
  const el=id=>document.getElementById(id);
  const panel=el('station-panel'),select=el('station-vehicle');
  let active=career.station().selected;
  const accessible=()=>interior.active&&!dispatchUI.active&&!context().busy;
  function switchUnit(next){
    fleet.switchUnit(scene.v,active,next);
    active=next;
  }
  scene.stationUnit=()=>active;
  scene.resetFleet=()=>{fleet.reset();active=career.station().selected;};
  function render(status=''){
    const station=career.station(),s=career.snapshot(),parked=vehicleAtStation();
    el('station-balance').textContent='Balance '+s.pln.toLocaleString('en-GB')+' PLN';
    el('station-garage').textContent='Garage '+station.vehicles.length+' / '+station.capacity+' bays · '+active+' in service';
    select.replaceChildren(...station.vehicles.map(unit=>new Option(unit,unit)));
    select.value=active;
    select.disabled=!parked||station.vehicles.length<2;
    el('station-status').textContent=status||(!parked?'Park the engine by the station to service it or change units.':'');
    el('station-catalogue').replaceChildren(...shop.catalogue.map(item=>{
      const row=document.createElement('div'),desc=document.createElement('p'),button=document.createElement('button');
      desc.textContent=item.description;
      button.type='button';button.id='station-buy-'+item.id;
      const owned=station.owned.includes(item.id);
      button.textContent=item.name+' · '+(owned?'Owned':item.price.toLocaleString('en-GB')+' PLN');
      button.disabled=owned||(item.id==='service'&&(!parked||scene.v.health>=100))||
        (item.id==='reserve'&&station.vehicles.length>=station.capacity)||s.pln<item.price;
      button.onclick=()=>{
        if(!accessible())return;
        if(career.purchase(item.id,{needsService:vehicleAtStation()&&scene.v.health<100})&&item.id==='service')fleet.service(scene.v);
        render(career.message);
      };
      row.append(button,desc);return row;
    }));
    el('station-expenses').replaceChildren(...s.expenses.slice().reverse().map(expense=>{
      const item=document.createElement('li');
      item.textContent=(shop.catalogue.find(row=>row.id===expense.item)?.name??expense.item)+' · '+expense.pln+' PLN';
      return item;
    }));
  }
  select.onchange=()=>{
    if(accessible()&&vehicleAtStation()&&career.selectVehicle(select.value))switchUnit(select.value);
    render(career.message);
  };
  el('station-open').onclick=()=>{
    if(!accessible())return;
    if(vehicleAtStation())switchUnit(career.station().selected);
    input.clear();render();panel.showModal();
  };
  for(const event of ['keydown','keyup'])panel.addEventListener(event,e=>e.stopPropagation());
  panel.addEventListener('close',input.clear);
  el('station-close').onclick=()=>panel.close();
}
