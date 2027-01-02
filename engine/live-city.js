import {collides,obstacleList} from './vehicle.js?v=010';
import {clearSegment} from './hose.js?v=013';

export function buildLiveCity(map,settings){
  const obstacles=obstacleList(map);
  const walkable=(a,b)=>{
    const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/8));
    for(let i=0;i<=steps;i++){
      const pose={x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps,angle:0};
      if(collides(pose,{length:16,width:16},map.world,obstacles))return false;
    }
    return true;
  };
  const sites=[];
  for(const site of settings.sites){
    const district=map.districts.find(d=>d.id===site.district);
    if(!district)continue;
    const target={x:district.x+site.x,y:district.y+settings.arrivalY,radius:settings.arrivalRadius};
    const scene={x:target.x,y:district.y+settings.sceneY};
    const approach={x:target.x,y:target.y-58};
    const onRoad=map.roads.some(r=>!r.kind&&target.x>=r.x+30&&target.x<=r.x+r.w-30&&target.y>=r.y+20&&target.y<=r.y+r.h-20);
    if(!onRoad||collides({...target,angle:0},map.vehicle,map.world,obstacles)||
      !walkable(target,approach)||!walkable(approach,scene))continue;
    for(const difficulty of settings.difficulty){
      for(const template of settings.templates){
        const safe={x:scene.x+difficulty.carryDistance,y:scene.y};
        if(template.rescue&&!walkable(scene,safe))continue;
        if(template.fire&&(!clearSegment(approach,scene,map.blocks)||
          Math.hypot(approach.x-scene.x,approach.y-scene.y)>template.fire.range||
          Math.hypot(target.x-approach.x,target.y-approach.y)>template.fire.lineLength))continue;
        sites.push({district:district.id,weight:difficulty.weight,
          call:{id:'live-'+template.id+'-'+difficulty.id,title:template.title+' · '+difficulty.name,
            map:map.id,address:site.name+', '+district.name,briefing:template.briefing,
            report:template.report,required:template.required,stopSpeed:8,target,
            difficulty:difficulty.name,responseLimit:difficulty.responseLimit,reward:difficulty.reward,
            ...(template.fire?{fire:{...template.fire,...scene,initial:difficulty.fireIntensity}}:{
              rescue:{casualty:{...scene,radius:template.rescue.pickupRadius,label:'CASUALTY'},
                safe:{...safe,radius:template.rescue.safeRadius,label:'SAFE AREA'}}
            })}});
      }
    }
  }
  const pedestrians=[];
  for(const district of map.districts){
    const options=sites.filter(entry=>entry.district===district.id&&entry.call.rescue);
    if(!options.length)continue;
    const {casualty,safe}=options.reduce((a,b)=>a.call.rescue.safe.x>b.call.rescue.safe.x?a:b).call.rescue;
    const distance=safe.x-casualty.x;
    const {perDistrict,spacing,speed}=settings.pedestrians;
    if(distance<=0)continue;
    const count=Math.min(perDistrict,Math.floor(distance/spacing));
    for(let i=0;i<count;i++)pedestrians.push({x:casualty.x,y:casualty.y,distance,speed,offset:i*spacing*2});
  }
  return {sites,pedestrians};
}

export function createIncoming(sites,settings,random=Math.random){
  const [min,max]=settings.intervalSeconds;
  let wait=min+(max-min)*random(),pending=null;
  return {
    get pending(){return pending;},
    tick(dt,available){
      if(!available||pending||!sites.length)return;
      wait-=dt;
      if(wait>0)return;
      let pick=random()*sites.reduce((sum,site)=>sum+site.weight,0);
      pending=(sites.find(site=>(pick-=site.weight)<0)??sites.at(-1)).call;
    },
    clear(){
      pending=null;
      wait=min+(max-min)*random();
    }
  };
}

export function expandCivilianTraffic(traffic,map,count){
  if(count<=0||!traffic.civilianVehicles.length)return traffic;
  const cars=[...traffic.civilianVehicles];
  for(const district of map.districts.slice(1)){
    const route=traffic.routes.find(r=>r.id===district.id+'-loop');
    if(!route)continue;
    for(let i=0;i<count;i++)cars.push({id:district.id+'-ambient-'+i,route:route.id,
      offset:.55+i*.35/count,colour:'#9caaa8',kind:'compact',speed:82,behaviour:'average'});
  }
  return {...traffic,civilianVehicles:cars};
}
