import {makeVehicle,stepVehicle,obstacleList,collides} from '../engine/vehicle.js';
import {TrafficSimulation,signalState} from '../engine/traffic.js';
import {createMinimap} from '../engine/minimap.js';
import {drawRoadSurfaces,drawComplexMarkings,nearComplexJunction} from './road-visuals.js';
import {createTrafficVisuals,createBeaconVisual,createImpactVisual,fitVehicleSprite} from './traffic-visuals.js';

// All styling here is deliberately provisional. Collision dimensions come from map data.
const hex = value => Number.parseInt(value.replace('#',''),16);
const line = (g,colour,width,x1,y1,x2,y2,alpha=1) => g.lineStyle(width,colour,alpha).beginPath().moveTo(x1,y1).lineTo(x2,y2).strokePath();

function drawMap(scene,map){
  const g=scene.add.graphics();
  const {width,height}=map.world;
  g.fillStyle(0x59674e).fillRect(0,0,width,height);
  // Deterministic ground detail; no randomised geometry between launches.
  for(let y=12;y<height;y+=28)for(let x=14;x<width;x+=31){
    const val=(x*13+y*17)%19;
    g.fillStyle(val%2?0x758064:0x485743,0.28).fillRect(x+val%11,y+val%7,3+val%5,2);
  }
  drawRoadSurfaces(g,map);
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
  constructor(map,input,traffic,emergency){super('CITY');this.map=map;this.controls=input;this.config=map.vehicle;this.obstacles=obstacleList(map);this.trafficConfig=traffic;this.emergency=emergency;}
  preload(){
    if(this.config.sprite)this.load.image('experimental-fire-engine',this.config.sprite);
    for(const [kind,path] of Object.entries(this.trafficConfig.sprites??{}))this.load.image('vehicle-art-'+kind,path);
  }
  create(){
    this.v=makeVehicle(this.map);this.accumulator=0;this.hits=0;this.recentCollision=0;this.minimapTime=0;this.lastImpactDamage=0;this.impactFlash=0;
    this.traffic=new TrafficSimulation(this.trafficConfig,this.map,this.obstacles);
    if(collides(this.v,this.config,this.map.world,this.obstacles))throw new Error('Vehicle spawn overlaps an obstacle.');
    drawMap(this,this.map);makeTruck(this,this.config);
    this.trafficVisuals=createTrafficVisuals(this,this.traffic);
    this.beaconVisual=createBeaconVisual(this,this.config);
    this.collisionVisual=createImpactVisual(this,this.config);
    this.drawMinimap=createMinimap(this.map,this.trafficConfig);
    const hasArtwork=this.textures.exists('experimental-fire-engine');
    this.truck=this.add.image(this.v.x,this.v.y,hasArtwork?'experimental-fire-engine':'placeholder-fire-engine').setDepth(10);
    if(hasArtwork)fitVehicleSprite(this.truck,this.config.length,this.config.width);
    this.cameras.main.setBounds(0,0,this.map.world.width,this.map.world.height);
    const fitCamera = () => {
      const {width,height}=this.scale.gameSize;
      this.cameras.main.setZoom(Math.max(.75,Math.min(1.65,Math.min(width/960,height/540))));
    };
    fitCamera();
    this.scale.on('resize',fitCamera);
    this.cameras.main.startFollow(this.truck,true,.12,.12);
    this.cameras.main.centerOn(this.v.x,this.v.y);
    this.trafficVisuals(this.traffic);
    this.ready=true;
    document.getElementById('loading').hidden=true;
    this.renderHud();
  }
  resetVehicle(){
    if(!this.ready)return;
    this.v=makeVehicle(this.map);this.accumulator=0;this.hits=0;this.recentCollision=0;this.minimapTime=0;this.lastImpactDamage=0;this.impactFlash=0;this.traffic=new TrafficSimulation(this.trafficConfig,this.map,this.obstacles);this.emergency.setDisabled(false);this.emergency.reset();this.truck.setPosition(this.v.x,this.v.y).setRotation(this.v.angle);this.cameras.main.centerOn(this.v.x,this.v.y);this.trafficVisuals(this.traffic);this.renderHud();
  }
  update(_time,delta){
    if(!this.ready)return;
    this.accumulator+=Math.min(delta/1000,.1);
    const input=this.controls.read(), step=1/120;
    while(this.accumulator>=step){
      const wasDestroyed=this.v.destroyed;
      stepVehicle(this.v,input,step,this.config,this.map.world,[...this.obstacles,...this.traffic.collisionBodies]);
      if(this.v.destroyed&&!wasDestroyed)this.emergency.setDisabled(true);
      this.traffic.step(step,this.v,this.config,this.emergency.read());
      if(this.v.impact){this.lastImpactDamage=this.v.impact.damage;this.impactFlash=.24;this.recentCollision=1.5;this.hits++;}
      else if(this.v.collided&&this.recentCollision<=0){this.lastImpactDamage=0;this.recentCollision=.65;}
      this.recentCollision=Math.max(0,this.recentCollision-step);
      this.impactFlash=Math.max(0,this.impactFlash-step);
      this.accumulator-=step;
    }
    this.truck.setPosition(this.v.x,this.v.y).setRotation(this.v.angle);
    this.trafficVisuals(this.traffic);
    this.beaconVisual(this.v,this.emergency.read().beacons,this.traffic.time);
    this.collisionVisual(this.v,this.impactFlash,this.lastImpactDamage,this.traffic.time);
    if(this.traffic.time>=this.minimapTime){this.drawMinimap(this.v,this.traffic.cars,this.cameras.main);this.minimapTime=this.traffic.time+.10;}
    this.renderHud();
  }
  renderHud(){
    const set=(id,value)=>{const el=document.getElementById(id);if(el.textContent!==String(value))el.textContent=String(value);};
    set('speed',Math.round(Math.abs(this.v.speed)/this.map.world.pixelsPerMetre*3.6));
    set('gear',this.v.destroyed?'—':this.v.speed>1?'D':this.v.speed< -1?'R':'N');
    const emergency=this.emergency.read();
    const response=emergency.beacons&&emergency.siren;
    const nearby=this.traffic.cars.some(c=>c.yielding&&Math.hypot(c.x-this.v.x,c.y-this.v.y)<this.trafficConfig.yielding.range);
    set('status',this.v.destroyed?'Unit 01 · Out of service':
      this.recentCollision>0?(this.lastImpactDamage>0?'Impact · −'+this.lastImpactDamage+'% condition':'Obstacle — manoeuvre clear'):
      response?(nearby?'Traffic yielding':'Unit 01 · Emergency response'):
      this.v.health<=30?'Critical condition':'Unit 01 · Free driving');
    const health=Math.round(this.v.health),meter=document.getElementById('condition-meter');
    if(meter.getAttribute('aria-valuenow')!==String(health)){
      meter.setAttribute('aria-valuenow',String(health));
      document.getElementById('condition-fill').style.width=health+'%';
    }
    set('condition-value',health+'%');
    const panel=meter.parentElement;
    panel.classList.toggle('damaged',health<=75&&health>30);
    panel.classList.toggle('critical',health<=30);
    document.getElementById('wreck').hidden=!this.v.destroyed;
  }
  snapshot(){
    if(!this.ready)return {ready:false};
    const camera=this.cameras.main;
    return {ready:true,...this.v,collisions:this.hits,camera:{x:camera.scrollX,y:camera.scrollY},map:this.map.id,traffic:this.traffic.snapshot(),simulationTime:this.traffic.time,emergency:this.emergency.read(),signals:this.trafficConfig.intersections.filter(i=>!i.kind||i.kind==='signal').map(i=>({id:i.id,ew:signalState(i,this.traffic.time,this.trafficConfig.signalTiming,'ew'),ns:signalState(i,this.traffic.time,this.trafficConfig.signalTiming,'ns')}))};
  }
}
