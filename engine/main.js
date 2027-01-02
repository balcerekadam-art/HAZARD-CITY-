import {createAlphaMenu} from './alpha-menu.js?v=020';
import {buildLiveCity,createIncoming,expandCivilianTraffic} from './live-city.js?v=020';
import {createJournal,createJournalUI} from './journal.js?v=019';
import {createStationUI} from './station-ui.js?v=018';
import {createFleet,upgradeFire} from './station.js?v=018';
import {buildCity} from './city-map.js?v=017';
import {createCareer} from './career.js?v=020';
import {createCareerUI} from './career-ui.js?v=020';
import {createDispatchUI} from './dispatch-ui.js?v=020';
import {createLoadoutUI} from './loadout-ui.js?v=020';
import {createInput} from './input.js?v=020';
import {scaleMapVehicles} from './vehicle-scale.js?v=010';
import {createGameState} from './game-state.js?v=020';
import {createEmergencyControls} from './emergency.js?v=010';
const loading = document.getElementById('loading');
try {
  if (!window.Phaser) throw new Error('Phaser could not be loaded. Check your connection and reload.');
  const {CityScene} = await import('../scenes/city.js?v=020');
  const response = await fetch(new URL('../data/maps/the-heart.json?v=010',import.meta.url));
  if (!response.ok) throw new Error('The neighbourhood map could not be loaded.');
  const base = scaleMapVehicles(await response.json());
  const trafficResponse=await fetch(new URL('../data/traffic/the-heart.json?v=010',import.meta.url));
  if(!trafficResponse.ok)throw new Error('Traffic data could not be loaded.');
  const baseTraffic=await trafficResponse.json();
  if(baseTraffic.map!==base.id)throw new Error('Traffic configuration does not match the map.');
  const {InteriorScene}=await import('../scenes/interior.js?v=020');
  const loadJSON=async path=>{const r=await fetch(new URL(path,import.meta.url));if(!r.ok)throw new Error('Missing game data: '+path);return r.json();};
  const [station,vocabulary,loadoutConfig,fireMission,rescueMission,progression,expansion,shop,liveData,journalData]=await Promise.all([loadJSON('../data/maps/station-01.json?v=010'),loadJSON('../data/education/station-vocab.json?v=010'),loadJSON('../data/equipment/loadout-01.json?v=010'),loadJSON('../data/missions/first-fire.json?v=014'),loadJSON('../data/missions/courtyard-rescue.json?v=015'),loadJSON('../data/career/progression.json?v=017'),loadJSON('../data/maps/hazardovice.json?v=017'),loadJSON('../data/career/station-shop.json?v=018'),loadJSON('../data/city/live-incidents.json?v=019'),loadJSON('../data/education/journal.json?v=019')]);
  const {map,traffic,missions}=buildCity(base,baseTraffic,expansion);
  const missionConfig=[fireMission,rescueMission,...missions];
  if(missionConfig.some(m=>m.map!==map.id))throw new Error("Dispatch map mismatch.");
  const career=createCareer(progression,{
    getItem:key=>window.localStorage.getItem(key),
    setItem:(key,value)=>window.localStorage.setItem(key,value)
  },shop);
  const continued=career.load();
  const live=buildLiveCity(map,liveData),incoming=createIncoming(live.sites,liveData);
  const journal=createJournal(career,journalData);
  const record=(id,mission,outcome)=>{
    if(career.record(id,mission,outcome)&&outcome==='complete'){
      journal.discover(mission.fire?'mission:fire':mission.rescue?'mission:rescue':'');
    }
  };
  const shared=createGameState(loadoutConfig,missionConfig,record,fire=>upgradeFire(fire,career.station(),shop.catalogue));const loadoutUI=createLoadoutUI(shared,vocabulary);let scene,interior;
  const input = createInput(()=>interior?.active?interior.resetTest():scene?.resetVehicle(),()=>{if(dispatchUI.active)dispatchUI.close();else if(loadoutUI.active)loadoutUI.close();else if(interior?.active)interior.toggleInteraction();else scene?.toggleInteraction();},()=>{if(dispatchUI.active)dispatchUI.close();else if(interior?.active)interior.toggleInventory();else scene?.toggleInventory();});
  const emergency=createEmergencyControls();
  document.getElementById("restart-person").addEventListener("click",()=>{input.clear();interior?.active?interior.resetTest():scene?.resetVehicle();});
  shared.journal=journal;
  scene = new CityScene(map,input,expandCivilianTraffic(traffic,map,liveData.extraCarsPerDistrictRoute),emergency,shared);
  scene.entryPaused=true;
  scene.ambientPaths=live.pedestrians;
  scene.incoming=incoming;
  interior=new InteriorScene(station,vocabulary,input,shared,map.pedestrian,scene);
  scene.loadoutUI=interior.loadoutUI=loadoutUI;
  const context=()=>({blocks:map.blocks,person:interior.active?null:scene.pedestrian,dimensions:scene.config,spray:scene.spray&&!dispatchUI.active,ready:!!scene.ready,driving:!interior.active&&scene.mode==='driving',busy:!!(scene.transition||scene.enteringInterior&&!interior.active||interior.active&&interior.exiting||loadoutUI.active||interior.active&&interior.openItem),vehicle:scene.v,health:shared.health.value,loadout:shared.loadout});
  const dispatchUI=createDispatchUI(shared,context,input.clear,incoming);
  createCareerUI(career,()=>!dispatchUI.active&&!context().busy,input.clear);
  createJournalUI(journal);
  scene.dispatchUI=interior.dispatchUI=dispatchUI;
  scene.dispatchContext=interior.dispatchContext=context;
  const fleet=createFleet();
  function vehicleAtStation(){
    const entrance=map.entrances.find(e=>e.destination===shop.stationId);
    return entrance&&Math.hypot(scene.v.x-entrance.approach.x,scene.v.y-entrance.approach.y)<=180;
  }
  createStationUI({career,shop,fleet,context,vehicleAtStation,input,scene,interior,dispatchUI});
  const game = new Phaser.Game({
    type:Phaser.CANVAS, parent:'game', backgroundColor:'#414d3e',
    width:960,height:540,
    scale:{mode:Phaser.Scale.RESIZE},
    render:{antialias:true,roundPixels:false},
    scene:[scene,interior],audio:{noAudio:true}
  });
  createAlphaMenu(career,continued,()=>{
    scene.resetFleet?.();
    scene.entryPaused=false;
    scene.district=null;
    input.clear();
  });
  // Read-only snapshot for automated engine diagnostics.
  window.hazardCity = Object.freeze({snapshot:()=>({...scene.snapshot(),interior:interior.snapshot(),progress:shared.snapshot(),health:shared.health.value,loadout:shared.loadout.snapshot(),dispatch:shared.dispatch.snapshot(),career:career.snapshot(),vocabulary:career.words(),incoming:incoming.pending})});
  new ResizeObserver(()=>game.scale.refresh()).observe(document.getElementById('game'));
} catch (error) {
  console.error(error);
  loading.textContent = 'ENGINE START FAILED — '+error.message;
}
