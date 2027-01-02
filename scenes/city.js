import {createAmbientPedestrians} from './ambient-pedestrians.js?v=019';
import {districtAt} from '../engine/city-map.js?v=017';
import {drawDistrict} from './district-visuals.js?v=017';
import {createFireVisual} from './fire-visual.js?v=020';
import {renderLoadoutHUD,drawDroppedItems} from '../engine/loadout-ui.js?v=020';
import {nearCompartment} from '../engine/loadout.js?v=010';
import {movingCarImpact} from '../engine/person-health.js?v=010';
import {makeVehicle,stepVehicle,obstacleList,collides} from '../engine/vehicle.js?v=010';
import {TrafficSimulation,signalState} from '../engine/traffic.js?v=010';
import {footConfig,stepPedestrian,truckBody,pedestrianBody} from '../engine/pedestrian.js?v=010';
import {beginVehicleInteraction,sampleVehicleInteraction,interactionReservation} from '../engine/vehicle-interaction.js?v=010';
import {createCabDoorVisual} from './door-visual.js?v=010';
import {nearestEntrance} from '../engine/game-state.js?v=010';
import {damageSprite} from '../engine/damage.js?v=010';
import {drawTexturedGround,drawRoof} from './environment.js?v=010';
import {createPedestrianVisual} from './pedestrian-visuals.js?v=010';
import {createMinimap} from '../engine/minimap.js?v=017';
import {drawRoadSurfaces,drawComplexMarkings,nearComplexJunction} from './road-visuals.js?v=010';
import {createTrafficVisuals,createBeaconVisual,createImpactVisual,fitVehicleSprite} from './traffic-visuals.js?v=010';

// All styling here is deliberately provisional. Collision dimensions come from map data.
const hex = value => Number.parseInt(value.replace('#',''),16);
const line = (g,colour,width,x1,y1,x2,y2,alpha=1) => g.lineStyle(width,colour,alpha).beginPath().moveTo(x1,y1).lineTo(x2,y2).strokePath();

function drawMap(scene,map){
  const g=scene.add.graphics();
  const {width,height}=map.world;
  if(!drawTexturedGround(scene,map)){
  g.fillStyle(0x59674e).fillRect(0,0,width,height);
  // Deterministic ground detail; no randomised geometry between launches.
  for(let y=12;y<height;y+=28)for(let x=14;x<width;x+=31){
    const val=(x*13+y*17)%19;
    g.fillStyle(val%2?0x758064:0x485743,0.28).fillRect(x+val%11,y+val%7,3+val%5,2);
  }
  drawRoadSurfaces(g,map);
  }
  for(const r of map.roads.filter(r=>!r.kind)){
    const horizontal=r.w>r.h, length=horizontal?r.w:r.h;
    const crosses=map.roads.filter(o=>!o.kind && (o.w>o.h)!==horizontal);
    for(let d=0;d<length-15;d+=38){
      const x=horizontal?r.x+d:r.x+r.w/2,y=horizontal?r.y+r.h/2:r.y+d;
      if(nearComplexJunction(map,x,y)||crosses.some(o=>x>=o.x-22&&x<=o.x+o.w+22&&y>=o.y-22&&y<=o.y+o.h+22))continue;
      line(g,0xbfbda7,2,x,y,x+(horizontal?19:0),y+(horizontal?0:19),0.8);
    }
    // Pavement edge strip with curb marks away from junctions.
    for(let d=8;d<length-8;d+=36){
      for(const side of [-1,1]){
        const x=horizontal?r.x+d:(side<0?r.x-6:r.x+r.w+6),y=horizontal?(side<0?r.y-6:r.y+r.h+6):r.y+d;
        if(nearComplexJunction(map,x,y)||crosses.some(o=>x>=o.x-12&&x<o.x+o.w+12&&y>=o.y-12&&y<o.y+o.h+12))continue;
        line(g,0x74776f,1,x-(horizontal?0:4),y-(horizontal?4:0),x+(horizontal?0:4),y+(horizontal?4:0),0.65);
      }
    }
  }
  // Zebra crossings at selected junctions, wholly within the carriageway.
  for(const [x,y] of [[1050,700],[1800,1275],[300,825],[1050,395]]){
    for(let i=0;i<8;i++)g.fillStyle(0xcfd0bf,0.75).fillRect(x+12+i*16,y+25,8,18);
  }
  drawComplexMarkings(scene,g,map);
  for(const b of map.blocks){
    const {x,y,w,h,kind}=b;
    g.fillStyle(0x1e2926,0.43).fillRect(x+10,y+13,w,h);
    if(!drawRoof(scene,b)){
    g.fillStyle(kind==='station'?0xb4a59a:0xc2bdb0).fillRect(x,y,w,h);
    g.fillStyle(kind==='station'?0x82473e:kind==='shop'?0x787d77:0x9b9b91).fillRect(x+5,y+5,w-10,h-10);
    g.lineStyle(2,0xd4cbb8,0.9).strokeRect(x+4,y+4,w-8,h-8);
    for(let j=12;j<w-15;j+=24){
      g.fillStyle(0x767a74,0.65).fillRect(x+j,y+10,9,7);
      g.fillStyle(0x545e5d,0.7).fillRect(x+j,y+h-18,9,7);
    }
    if(kind==='station'){
      for(let j=15;j<w-42;j+=53){
        g.fillStyle(0x343b3e).fillRect(x+j,y+h-15,44,12);
        g.fillStyle(0xb3624b).fillRect(x+j,y+h-10,44,6);
      }
    }else if(kind==='flats'){
      line(g,0x70766e,2,x+10,y+h/2,x+w-10,y+h/2);
      for(let j=25;j<w-30;j+=72)g.fillStyle(0x646e69).fillRect(x+j,y+h/2-9,15,18);
    }
    }
    if(b.label)scene.add.text(x+w/2,y+h/2,b.label,{fontFamily:'Arial',fontSize:'14px',fontStyle:'bold',color:'#f5e5cf',backgroundColor:'#303839',padding:{x:6,y:4}}).setOrigin(.5);
  }
  for(const [x,y] of map.trees){
    g.fillStyle(0x263328,.38).fillCircle(x+6,y+9,20);
    g.fillStyle(0x394b36).fillCircle(x,y,19);
    g.fillStyle(0x526d49).fillCircle(x-4,y-5,13);
    g.fillStyle(0x71835c,.65).fillCircle(x-7,y-7,7);
  }
  for(const p of map.parkedCars){
    const key='vehicle-art-'+p.kind;
    if(scene.textures.exists(key)){
      const horizontal=p.w>p.h;
      const sprite=scene.add.image(p.x+p.w/2,p.y+p.h/2,key).setRotation(horizontal?0:Math.PI/2).setDepth(1);
      fitVehicleSprite(sprite,Math.max(p.w,p.h),Math.min(p.w,p.h));
      continue;
    }
    g.fillStyle(0x171d1e,.5).fillRoundedRect(p.x+3,p.y+4,p.w,p.h,4);
    g.fillStyle(hex(p.colour)).fillRoundedRect(p.x,p.y,p.w,p.h,4);
    if(p.w>p.h){
      g.fillStyle(0x3f5157).fillRect(p.x+p.w-12,p.y+3,6,p.h-6).fillRect(p.x+6,p.y+3,5,p.h-6);
    }else{
      g.fillStyle(0x3f5157).fillRect(p.x+3,p.y+6,p.w-6,5).fillRect(p.x+3,p.y+p.h-12,p.w-6,6);
    }
  }
  for(const s of map.streetNames)scene.add.text(s.x,s.y,s.text,{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#c4c8c0'}).setOrigin(.5).setAlpha(.53);
  g.lineStyle(7,0x313d33).strokeRect(3,3,width-6,height-6);
  // Bake the static scenery once rather than replaying thousands of drawing commands per frame.
  g.generateTexture('neighbourhood-background',width,height);
  g.destroy();
  scene.add.image(0,0,'neighbourhood-background').setOrigin(0).setDepth(-1);
}
function makeTruck(scene,config){
  const l=config.length,w=config.width,g=scene.make.graphics({x:0,y:0,add:false}), x=5,y=5;
  g.fillStyle(0x161b1e,0.45).fillRoundedRect(x+3,y+3,l,w,4);
  g.fillStyle(0x151b1c);
  for(const a of [x+9,x+l-18]){g.fillRect(a,y-2,10,5);g.fillRect(a,y+w-3,10,5);}
  g.fillStyle(0xb93528).fillRoundedRect(x,y,l,w,4);
  g.fillStyle(0xe4c6a6).fillRect(x+2,y+2,2,w-4).fillRect(x+l-3,y+2,2,w-4);
  g.fillStyle(0x9ba5a4).fillRect(x+6,y+4,l*.48,w-8);
  for(let j=9;j<l*.43;j+=5)line(g,0x626e6b,1,x+j,y+5,x+j,y+w-5);
  g.fillStyle(0xd04736).fillRect(x+l*.59,y+2,l*.35,w-4);
  g.fillStyle(0x38545f).fillRect(x+l-10,y+4,5,w-8);
  g.fillStyle(0x5ca7ed).fillRect(x+l*.60,y+3,4,8).fillRect(x+l*.60,y+w-11,4,8);
  g.fillStyle(0xffe6a9).fillRect(x+l-2,y+3,2,5).fillRect(x+l-2,y+w-8,2,5);
  g.generateTexture('placeholder-fire-engine',l+10,w+10);g.destroy();
}
export class CityScene extends Phaser.Scene{
  constructor(map,input,traffic,emergency,shared){super('CITY');this.map=map;this.controls=input;this.config=map.vehicle;this.obstacles=obstacleList(map);this.trafficConfig=traffic;this.emergency=emergency;this.shared=shared;this.footConfig={...footConfig,...map.pedestrian};}
  preload(){
    if(this.config.sprite)this.load.image('experimental-fire-engine',this.config.sprite);
    for(const [i,path] of (this.config.cabDoor?.frames??[]).entries())this.load.image("cab-"+i,path);
    if(this.footConfig.stationIdleSprite)this.load.image('firefighter-station-idle',this.footConfig.stationIdleSprite);
    if(this.footConfig.idleSprite)this.load.image('firefighter-idle',this.footConfig.idleSprite);
    for(const [i,path] of (this.footConfig.walkSprites??[]).entries())this.load.image('firefighter-walk-'+i,path);
    for(const [kind,path] of Object.entries(this.config.damageSprites??{}))this.load.image('damage-'+kind,path);
    for(const [kind,path] of Object.entries(this.map.artwork?.surfaces??{}))this.load.image('surface-'+kind,path);
    for(const [kind,path] of Object.entries(this.map.artwork?.roofs??{}))this.load.image('roof-'+kind,path);
    for(const [kind,path] of Object.entries(this.trafficConfig.sprites??{}))this.load.image('vehicle-art-'+kind,path);
  }
  create(){
    this.mode='driving';this.pedestrian=null;this.notice='';this.noticeUntil=0;this.transition=null;this.enteringInterior=false;
    this.v=makeVehicle(this.map);this.accumulator=0;this.hits=0;this.recentCollision=0;this.minimapTime=0;this.lastImpactDamage=0;this.impactFlash=0;
    this.traffic=new TrafficSimulation(this.trafficConfig,this.map,this.obstacles);
    if(collides(this.v,this.config,this.map.world,this.obstacles))throw new Error('Vehicle spawn overlaps an obstacle.');
    drawMap(this,this.map.base??this.map);
    for(const district of this.map.districts?.slice(1)??[])drawDistrict(this,district);
    makeTruck(this,this.config);
    this.trafficVisuals=createTrafficVisuals(this,this.traffic);
    this.beaconVisual=createBeaconVisual(this,this.config);
    this.collisionVisual=createImpactVisual(this,this.config);
    this.drawMinimap=createMinimap(this.map,this.trafficConfig);
    const hasArtwork=this.textures.exists('experimental-fire-engine');
    this.truck=this.add.image(this.v.x,this.v.y,hasArtwork?'experimental-fire-engine':'placeholder-fire-engine').setDepth(10);
    if(hasArtwork)fitVehicleSprite(this.truck,this.config.length,this.config.width);
    this.cameras.main.setBounds(0,0,this.map.world.width,this.map.world.height);
    this.doorVisual=createCabDoorVisual(this,this.config,this.truck);
    for(const e of this.map.entrances??[]){
      this.add.rectangle(e.x,e.y+3,23,5,0xceb975).setDepth(2);
      this.add.text(e.x,e.y+14,'ENTRANCE',{fontFamily:'Arial',fontSize:'9px',fontStyle:'bold',color:'#f9edc3',backgroundColor:'#40483d',padding:{x:3,y:2}}).setOrigin(.5).setDepth(2);
    }
    this.dropVisual=this.add.graphics().setDepth(8);
    this.drawAmbient=createAmbientPedestrians(this,this.ambientPaths??[]);
    this.drawFire=createFireVisual(this);
    this.dispatchMarker=this.add.graphics().setDepth(3);
    this.casualtyMarker=this.add.graphics().setDepth(13);
    this.dispatchLabel=this.add.text(0,0,'ARRIVAL AREA',{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#ffdc92',backgroundColor:'#36312a',padding:{x:5,y:3}}).setOrigin(.5).setDepth(4).setVisible(false);
    this.footVisual=createPedestrianVisual(this,this.footConfig);
    this.fitCamera = () => {
      const {width,height}=this.scale.gameSize;
      this.cameras.main.setZoom(Math.max(.75,Math.min(1.65,Math.min(width/960,height/540)))*(this.mode==='on-foot'?1.25:1));
    };
    this.fitCamera();
    this.scale.on('resize',this.fitCamera);
    this.cameras.main.startFollow(this.truck,true,.12,.12);
    this.cameras.main.centerOn(this.v.x,this.v.y);
    this.trafficVisuals(this.traffic);
    this.ready=true;
    document.getElementById('loading').hidden=true;
    this.renderHud();
  }
  resetVehicle(){
    if(!this.ready)return;
    this.resetFleet?.();
    this.incoming?.clear();
    this.mode='driving';this.pedestrian=null;this.notice='';this.noticeUntil=0;this.transition=null;this.enteringInterior=false;this.shared.reset();this.drawFire();this.loadoutUI.close();this.dispatchUI.close();
    this.cameras.main.off('camerafadeoutcomplete');this.cameras.main.resetFX();this.doorVisual(this.v,null,0);
    this.v=makeVehicle(this.map);this.accumulator=0;this.hits=0;this.recentCollision=0;this.minimapTime=0;this.lastImpactDamage=0;this.impactFlash=0;this.traffic=new TrafficSimulation(this.trafficConfig,this.map,this.obstacles);this.emergency.setDisabled(false);this.emergency.reset();this.truck.setPosition(this.v.x,this.v.y).setRotation(this.v.angle);this.switchMode("driving");this.renderTruck();this.footVisual.render(null);this.cameras.main.centerOn(this.v.x,this.v.y);this.trafficVisuals(this.traffic);this.renderHud();
  }
  switchMode(mode){
    this.mode=mode;document.body.dataset.mode=mode;document.body.dataset.location='city';this.controls.clear();
    this.district=null;
    document.getElementById('location-name').textContent='THE HEART';document.getElementById('location-detail').textContent='Hazardovice · Field test';
    this.emergency.setDisabled(mode==='on-foot'||this.v.destroyed);
    this.footVisual.render(this.pedestrian);
    this.cameras.main.startFollow(mode==='on-foot'?this.footVisual.target:this.truck,true,.12,.12);
    this.fitCamera();
    const foot=mode==='on-foot';
    document.querySelector('[data-control="handbrake"]').hidden=foot;
    document.querySelector('[data-control="run"]').hidden=!foot;document.getElementById('inventory').hidden=!foot;
    for(const [control,label,description] of [['forward',foot?'UP':'ACCEL.',foot?'Walk up':'Accelerate'],['reverse',foot?'DOWN':'BRAKE / R',foot?'Walk down':'Brake or reverse'],['left','LEFT',foot?'Walk left':'Steer left'],['right','RIGHT',foot?'Walk right':'Steer right']]){
      const button=document.querySelector('[data-control="'+control+'"]');button.querySelector('small').textContent=label;button.setAttribute('aria-label',description);
    }
    document.getElementById('control-mode').textContent=foot?'ON FOOT':'DRIVING RANGE';
    document.getElementById('control-help').textContent=foot?'WASD / arrows · F: pace · Shift: sprint · I: inventory · E: interact':'WASD / arrows · Space: handbrake · B: lights · H: siren · E: exit';
  }
  enterInterior(entrance){
    if(entrance.destination!=='station-01')return;
    this.enteringInterior=true;this.controls.clear();this.pedestrian.moving=false;
    this.cameras.main.once('camerafadeoutcomplete',()=>{
      this.shared.location='INTERIOR';this.scene.launch('INTERIOR');this.scene.sleep('CITY');
    });
    this.cameras.main.fadeOut(180,0,0,0);
  }
  returnFromInterior(reset=false){
    this.scene.wake('CITY');this.enteringInterior=false;this.shared.location='CITY';
    if(reset){this.resetVehicle();return;}
    this.switchMode('on-foot');this.cameras.main.fadeIn(180,0,0,0);this.renderHud();
  }
  toggleInventory(){
    if(this.mode!=='on-foot'||this.transition||this.enteringInterior||this.shared.health.value<=0)return;
    const p=this.pedestrian, compartment=nearCompartment(p,this.v,this.config);
    this.loadoutUI.toggle({location:'CITY',position:{x:p.x,y:p.y},compartment});
  }
  toggleInteraction(){
    if(!this.ready||this.transition||this.enteringInterior||this.shared.health.value<=0)return;
    const obstacles=[...this.obstacles,...this.traffic.collisionBodies];
    const notify=message=>{this.notice=message;this.noticeUntil=this.traffic.time+2.5;this.renderHud();};
    if(this.mode==='on-foot'){
      if(this.shared.dispatch.interact(this.dispatchContext())){this.renderHud();return;}
      if(this.shared.dispatch.carrying)return notify('Carry the casualty to the safe area');
      const entrance=nearestEntrance(this.pedestrian,this.map.entrances);
      if(entrance){this.enterInterior(entrance);this.renderHud();return;}
      if(this.v.destroyed)return notify('Vehicle disabled — reset to repair');
    }else if(Math.abs(this.v.speed)>2||Math.hypot(this.v.driftX,this.v.driftY)>2)return notify('Stop the fire engine before exiting');
    const transition=beginVehicleInteraction(this.mode==='driving'?'exit':'enter',this.v,this.config,this.footConfig,this.map.world,obstacles,this.pedestrian);
    if(!transition)return notify(this.mode==='driving'?'No clear space at either cab door':'Move closer to a cab door');
    this.v.speed=this.v.driftX=this.v.driftY=0;this.v.impact=null;this.v.collided=false;
    if(transition.kind==='enter')this.shared.dispatch.fire?.disconnect();
    this.transition=transition;this.notice='';this.controls.clear();this.emergency.setDisabled(true);
    this.renderHud();
  }
  updateInteraction(dt){
    const t=this.transition;t.elapsed=Math.min(t.duration,t.elapsed+dt);
    const sample=sampleVehicleInteraction(t);this.pedestrian=sample.person;this.doorAmount=sample.door;
    if(sample.done){
      this.transition=null;this.doorAmount=0;
      if(t.kind==='enter'){this.pedestrian=null;this.switchMode('driving');}
      else{this.pedestrian={...t.door.outside,moving:false,opacity:1};this.switchMode('on-foot');}
    }
  }
  renderTruck(){
    const variant=damageSprite(this.v),key=variant&&this.textures.exists('damage-'+variant)?'damage-'+variant:this.textures.exists('experimental-fire-engine')?'experimental-fire-engine':'placeholder-fire-engine';
    if(this.truck.texture.key!==key){this.truck.setTexture(key);fitVehicleSprite(this.truck,this.config.length,this.config.width);}
    this.truck.setPosition(this.v.x,this.v.y).setRotation(this.v.angle);
  }
  update(_time,delta){
    if(!this.ready||this.entryPaused)return;
    const dt=Math.min(delta/1000,.1);
    this.accumulator+=dt;
    this.incoming?.tick(dt,this.shared.dispatch.available);
    let input=this.dispatchUI.active?{}:this.controls.read();const step=1/120;
    while(this.accumulator>=step){
      const wasDestroyed=this.v.destroyed;
      this.shared.health.tick(step);
      if(this.shared.health.value<=0){this.accumulator=0;break;}
      if(this.transition){this.updateInteraction(step);input={};}
      else if(this.enteringInterior){/* lock walking while crossing the building doorway */}
      else if(this.mode==='driving')stepVehicle(this.v,input,step,this.config,this.map.world,[...this.obstacles,...this.traffic.collisionBodies]);
      else {
        const fire=this.shared.dispatch.fire,previous=fire?{...this.pedestrian}:null;
        stepPedestrian(this.pedestrian,this.loadoutUI.active?{}:input,step,this.footConfig,this.map.world,[...this.obstacles,...this.traffic.collisionBodies,truckBody(this.v,this.config)]);
        if(fire&&this.pedestrian.moving&&!fire.canMove(this.dispatchContext())){
          Object.assign(this.pedestrian,previous,{moving:false,running:false,brisk:false,moveSpeed:0,contact:null});
        }
        const impact=movingCarImpact(this.pedestrian.contact);if(impact>0)this.shared.health.hit(impact);
      }
      if(this.v.destroyed&&!wasDestroyed)this.emergency.setDisabled(true);
      this.traffic.step(step,this.v,this.config,this.emergency.read(),this.transition?interactionReservation(this.transition,this.footConfig):this.pedestrian?(this.enteringInterior?pedestrianBody(this.pedestrian,this.footConfig):{...pedestrianBody(this.pedestrian,this.footConfig),onImpact:speed=>this.shared.health.hit(speed)}):null);
      if(this.v.impact){this.lastImpactDamage=this.v.impact.damage;this.impactFlash=.24;this.recentCollision=1.5;this.hits++;}
      else if(this.v.collided&&this.recentCollision<=0){this.lastImpactDamage=0;this.recentCollision=.65;}
      this.recentCollision=Math.max(0,this.recentCollision-step);
      this.impactFlash=Math.max(0,this.impactFlash-step);
      this.shared.dispatch.step(step,this.dispatchContext());
      this.accumulator-=step;
    }
    this.renderTruck();const composite=this.doorVisual(this.v,this.transition,this.doorAmount??0);this.footVisual.render(this.pedestrian,composite);
    drawDroppedItems(this.dropVisual,this.shared.loadout,"CITY");
    if(this.shared.health.value<=0){this.shared.dispatch.fail("Firefighter incapacitated");this.loadoutUI.close();this.controls.clear();}
    if(this.v.destroyed){this.shared.dispatch.fail("Unit 01 disabled");}
    this.drawFire();
    this.drawAmbient(this.traffic.time);
    const dispatch=this.shared.dispatch, target=dispatch.target();
    const casualty=dispatch.carrying?this.pedestrian:target===dispatch.config?.rescue?.casualty?target:null;
    if(casualty||this.hadCasualty)this.casualtyMarker.clear();
    this.hadCasualty=!!casualty;
    if(casualty)this.casualtyMarker.fillStyle(0xdff6ff).fillCircle(casualty.x+5,casualty.y-8,5);
    if(this.lastDispatchTarget!==target){this.lastDispatchTarget=target;this.dispatchMarker.clear();this.dispatchLabel.setVisible(!!target);if(target){this.dispatchMarker.fillStyle(0xffc15c,.14).fillCircle(target.x,target.y,target.radius).lineStyle(2,0xffcb70,.95).strokeCircle(target.x,target.y,target.radius);this.dispatchLabel.setText(target.label??'ARRIVAL AREA').setPosition(target.x,target.y-target.radius-10);}}
    this.trafficVisuals(this.traffic);
    this.beaconVisual(this.v,this.emergency.read().beacons,this.traffic.time);
    this.collisionVisual(this.v,this.impactFlash,this.lastImpactDamage,this.traffic.time);
    if(this.traffic.time>=this.minimapTime){this.drawMinimap(this.v,this.traffic.cars,this.cameras.main,this.pedestrian,target);this.minimapTime=this.traffic.time+.10;}
    this.renderHud();
  }
  renderHud(){
    const set=(id,value)=>{const el=document.getElementById(id);if(el.textContent!==String(value))el.textContent=String(value);};
    const district=districtAt(this.map.districts??[],this.pedestrian??this.v);
    if(this.district!==district){this.district=district;set('location-name',district?.name??'THE HEART');if(district&&!this.entryPaused)this.shared.journal?.discover('district:'+district.id);}
    set('speed',Math.round(Math.abs(this.pedestrian?(this.pedestrian.moving?(this.pedestrian.moveSpeed??this.footConfig.speed):0):this.v.speed)/this.map.world.pixelsPerMetre*3.6));
    set('gear',this.pedestrian?(this.pedestrian.running?'SPRINT':this.pedestrian.brisk?'BRISK':'WALK'):this.v.destroyed?'—':this.v.speed>1?'D':this.v.speed< -1?'R':'N');
    const emergency=this.emergency.read();
    const response=emergency.beacons&&emergency.siren;
    const nearby=this.traffic.cars.some(c=>c.yielding&&Math.hypot(c.x-this.v.x,c.y-this.v.y)<this.trafficConfig.yielding.range);
    const foot=this.mode==='on-foot';
    const near=foot&&Math.hypot(this.pedestrian.x-this.v.x,this.pedestrian.y-this.v.y)<60;
    const entrance=foot&&!this.transition?nearestEntrance(this.pedestrian,this.map.entrances):null;
    const busy=this.transition||this.enteringInterior||this.shared.health.value<=0;
    renderLoadoutHUD(this.shared);this.dispatchUI.render();
    document.getElementById('inventory').disabled=!!busy;
    document.getElementById('inventory').firstChild.textContent=foot&&nearCompartment(this.pedestrian,this.v,this.config)?'COMPARTMENT ':'INVENTORY ';
    document.getElementById('interact').disabled=!!busy;
    set('interact-label',this.transition?(this.transition.kind==='exit'?'EXITING…':'BOARDING…'):this.enteringInterior?'ENTERING…':foot?(this.shared.dispatch.rescueAction(this.dispatchContext())??(entrance?'ENTER STATION':'ENTER VEHICLE')):'EXIT VEHICLE');
    set('status',this.shared.health.flash>0?'Impact · −'+this.shared.health.lastDamage+'% health':this.transition?(this.transition.kind==='exit'?'Exiting the cab…':'Boarding the cab…'):this.enteringInterior?'Entering the station…':entrance?'Fire station · Entrance':this.notice&&this.traffic.time<this.noticeUntil?this.notice:foot?(this.v.destroyed?'Firefighter · Vehicle disabled':near?'Firefighter · Near Unit 01':'Firefighter · On foot'):this.v.destroyed?'Unit 01 · Out of service':
      this.recentCollision>0?(this.lastImpactDamage>0?'Impact · −'+this.lastImpactDamage+'% condition':'Obstacle — manoeuvre clear'):
      response?(nearby?'Traffic yielding':'Unit 01 · Emergency response'):
      this.v.health<=30?'Critical condition':'Unit 01 · Free driving');
    const health=Math.round(this.v.health),meter=document.getElementById('condition-meter');
    if(meter.getAttribute('aria-valuenow')!==String(health)){
      meter.setAttribute('aria-valuenow',String(health));
      document.getElementById('condition-fill').style.width=health+'%';
    }
    set('condition-value',health+'%');
    const unitLabel=this.stationUnit?.()+' condition';
    if(this.stationUnit&&meter.getAttribute('aria-label')!==unitLabel)meter.setAttribute('aria-label',unitLabel);
    const panel=meter.parentElement;
    panel.classList.toggle('damaged',health<=75&&health>30);
    panel.classList.toggle('critical',health<=30);
    document.getElementById('wreck').hidden=!this.v.destroyed||foot||!!this.transition;
    set('wreck-message',this.notice&&this.traffic.time<this.noticeUntil?this.notice:'Vehicle condition: 0%. Unit 01 is out of service.');
  }
  snapshot(){
    if(!this.ready)return {ready:false};
    const camera=this.cameras.main;
    return {ready:true,...this.v,unit:this.stationUnit?.(),mode:this.mode,transition:this.transition?{kind:this.transition.kind,elapsed:this.transition.elapsed,duration:this.transition.duration,door:this.transition.door.side}:null,location:this.shared.location,pedestrian:this.pedestrian?{...this.pedestrian}:null,vehicleTexture:this.truck.texture.key,cabArtwork:this.doorVisual.active??null,collisions:this.hits,camera:{x:camera.scrollX,y:camera.scrollY},map:this.map.id,traffic:this.traffic.snapshot(),simulationTime:this.traffic.time,emergency:this.emergency.read(),signals:this.trafficConfig.intersections.filter(i=>!i.kind||i.kind==='signal').map(i=>({id:i.id,ew:signalState(i,this.traffic.time,this.trafficConfig.signalTiming,'ew'),ns:signalState(i,this.traffic.time,this.trafficConfig.signalTiming,'ns')}))};
  }
}
