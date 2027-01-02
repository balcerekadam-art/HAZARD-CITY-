// One session shared across scenes; no persistence across reloads is promised yet.
import {createPersonHealth} from './person-health.js?v=010';
import {createLoadout} from './loadout.js?v=010';
import {createDispatch} from './dispatch.js?v=019';
export function createGameState(config,missionConfig,onResult,tuneFire){
  const inspected=new Set();
  const health=createPersonHealth(),loadout=createLoadout(config);
  const dispatch=createDispatch(missionConfig,onResult,tuneFire);
  return {inspected,health,loadout,dispatch,visits:0,location:'CITY',reset(){inspected.clear();health.reset();loadout.reset();dispatch.reset();this.visits=0;this.location='CITY';},
    snapshot(){return {location:this.location,visits:this.visits,inspected:[...inspected]};}};
}
export function nearestEntrance(p,entrances=[]){
  return entrances.filter(e=>Math.hypot(p.x-e.approach.x,p.y-e.approach.y)<=e.range)
    .sort((a,b)=>Math.hypot(p.x-a.approach.x,p.y-a.approach.y)-Math.hypot(p.x-b.approach.x,p.y-b.approach.y))[0]??null;
}
function distanceToRect(p,r){
  return Math.hypot(Math.max(r.x-p.x,0,p.x-r.x-r.w),Math.max(r.y-p.y,0,p.y-r.y-r.h));
}
export function nearbyFixture(p,fixtures,range=18){
  return fixtures.filter(f=>f.vocabulary&&distanceToRect(p,f)<=range)
    .sort((a,b)=>distanceToRect(p,a)-distanceToRect(p,b))[0]??null;
}
