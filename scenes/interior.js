import {renderLoadoutHUD,drawDroppedItems} from '../engine/loadout-ui.js?v=010';
import {stepPedestrian,footConfig} from '../engine/pedestrian.js?v=010';
import {nearbyFixture} from '../engine/game-state.js?v=010';
import {createPedestrianVisual} from './pedestrian-visuals.js?v=010';
const set=(id,value)=>{const e=document.getElementById(id);if(e.textContent!==String(value))e.textContent=String(value);};
function drawInterior(scene,map){
  const g=scene.add.graphics().setDepth(-1);
  scene.add.graphics().setDepth(-3).fillStyle(0x1d2426).fillRect(0,0,map.world.width,map.world.height);
  const surface={bay:0x727770,store:0x8c8271,office:0x88755e};
  for(const a of map.areas){
    if(scene.textures.exists("station-floor"))scene.add.tileSprite(a.x,a.y,a.w,a.h,"station-floor").setOrigin(0).setDepth(-2).setTileScale(.5);
    g.fillStyle(surface[a.kind],scene.textures.exists("station-floor")?.26:1).fillRect(a.x,a.y,a.w,a.h);
    for(let x=a.x;x<a.x+a.w;x+=16)g.lineStyle(.6,0x3e4441,.3).lineBetween(x,a.y,x,a.y+a.h);
    for(let y=a.y;y<a.y+a.h;y+=16)g.lineStyle(.6,0x3e4441,.3).lineBetween(a.x,y,a.x+a.w,y);
    if(a.kind!=='bay')scene.add.text(a.x+a.w/2,a.kind==='office'?a.y+92:a.y+a.h-19,a.name,{fontFamily:'Arial',fontSize:'10px',color:'#f5e9d1',fontStyle:'bold',backgroundColor:'#353a39',padding:{x:4,y:3}}).setOrigin(.5).setDepth(1);
  }
  g.lineStyle(2,0xe5cc69,.8).strokeRect(55,99,150,194);
  g.lineStyle(1.5,0xe5cc69,.7).lineBetween(130,100,130,292);
  scene.add.text(130,193,'UNIT 01\nAPPLIANCE BAY',{fontFamily:'Arial',fontSize:'12px',color:'#e4d7b4',align:'center',fontStyle:'bold'}).setOrigin(.5);
  for(const w of map.walls){
    g.fillStyle(0x242c2c,.55).fillRect(w.x+2,w.y+4,w.w,w.h);
    g.fillStyle(0xc1b3a0).fillRect(w.x,w.y,w.w,w.h);
    g.lineStyle(1,0x776b5b).strokeRect(w.x,w.y,w.w,w.h);
  }
  const exit=map.exit;
  g.fillStyle(0x364b3e).fillRect(exit.x-23,348,46,12);
  g.lineStyle(2,0xd4e3ba).lineBetween(exit.x-23,348,exit.x+23,348);
  scene.add.text(exit.x,exit.y-9,'EXIT',{fontFamily:'Arial',fontSize:'10px',fontStyle:'bold',color:'#e2f6cc',backgroundColor:'#365341',padding:{x:4,y:2}}).setOrigin(.5).setDepth(1);
  for(const f of map.fixtures){
    const {x,y,w,h,kind}=f;
    g.fillStyle(0x202323,.5).fillRect(x+3,y+4,w,h);
    g.fillStyle(kind==='desk'||kind==='bench'?0x75614d:0x3c4748).fillRoundedRect(x,y,w,h,2);
    g.lineStyle(1,0xb8aa91).strokeRect(x,y,w,h);
    if(kind==='lockers'){
      for(let i=0;i<4;i++){const q=x+i*w/4;g.fillStyle(i%2?0x826b4b:0x9b8054).fillRect(q+1,y+2,w/4-2,h-4);g.fillStyle(0xccba93).fillRect(q+w/4-6,y+12,2,7);}
    }else if(kind==='hose-rack'){
      for(const q of [x+17,x+36,x+55]){g.fillStyle(0xa38852).fillCircle(q,y+h/2,9);g.lineStyle(2,0x615230).strokeCircle(q,y+h/2,5);g.fillStyle(0xd0c8b7).fillRect(q+5,y+h/2+5,6,3);}
    }else if(kind==='scba-rack'){
      for(const q of [x+13,x+36,x+59]){g.fillStyle(0x202627).fillRoundedRect(q-7,y+6,14,h-12,3);g.fillStyle(0xb9c69e).fillRoundedRect(q-4,y+11,8,h-22,4);g.fillStyle(0x4a4b40).fillRect(q-6,y+13,12,4);}
    }else if(kind==='extinguisher'){
      g.fillStyle(0xbd392c).fillRoundedRect(x+6,y+7,10,h-10,4);g.fillStyle(0x191f21).fillRect(x+8,y+3,7,5);g.lineStyle(2,0x25292a).lineBetween(x+15,y+5,x+19,y+15);
    }else if(kind==='desk'){
      g.fillStyle(0x202729).fillRoundedRect(x+5,y+5,27,17,2);g.fillStyle(0x7d9c8b).fillRect(x+9,y+8,15,9);
      g.fillStyle(0xddd4b8).fillRect(x+40,y+6,35,22);g.lineStyle(1,0x646e69).lineBetween(x+42,y+13,x+70,y+13);g.lineBetween(x+42,y+19,x+65,y+19);
      g.fillStyle(0x383b3c).fillRoundedRect(x+10,y+26,18,8,2);
    }else if(kind==='map'){
      g.fillStyle(0xb4b9a2).fillRect(x+3,y+3,w-6,h-6);
      g.lineStyle(2,0x66706c).lineBetween(x+7,y+10,x+w-7,y+10);g.lineBetween(x+18,y+4,x+18,y+h-4);g.lineBetween(x+40,y+4,x+40,y+h-4);
    }else{
      g.fillStyle(0xa6a7a5).fillRect(x+10,y+9,w-20,7);g.fillStyle(0x56595a).fillRect(x+14,y+21,13,4);
    }
    if(f.vocabulary){g.fillStyle(0xe4c56f).fillCircle(x+w/2,y+h/2,3);}
  }
}
export class InteriorScene extends Phaser.Scene{
  constructor(map,vocabulary,input,shared,pedestrian,city){
    super('INTERIOR');Object.assign(this,{map,vocabulary,controls:input,shared,foot:{...footConfig,...pedestrian,visualSize:26},city});this.entries=new Map(vocabulary.entries.map(e=>[e.id,e]));
  }
  preload(){if(this.map.floorSprite&&!this.textures.exists("station-floor"))this.load.image("station-floor",this.map.floorSprite);}
  create(){
    this.active=true;this.exiting=false;this.openItem=null;this.p={...this.map.spawn};this.accumulator=0;
    this.obstacles=[...this.map.walls,...this.map.fixtures];drawInterior(this,this.map);
    this.visual=createPedestrianVisual(this,this.foot);
    this.visual.render(this.p);
    this.marker=this.add.graphics().setDepth(4);this.dropVisual=this.add.graphics().setDepth(8);
    document.getElementById("fixture-loadout").onclick=()=>{const t=this.target();if(t?.fixture){this.closeItem();this.loadoutUI.open({location:"INTERIOR",position:{x:this.p.x,y:this.p.y},fixture:t.fixture.id});}};
    const cam=this.cameras.main;cam.setBackgroundColor('#1b2326').setBounds(0,0,this.map.world.width,this.map.world.height);
    this.fit=()=>{const {width,height}=this.scale.gameSize;cam.setZoom(height>width?Math.max(1.1,Math.min(2.8,height/this.map.world.height*1.1)):Math.max(.9,Math.min(2.5,Math.min(width/430,height/285))));};
    this.fit();this.scale.on('resize',this.fit);this.events.once('shutdown',()=>{this.scale.off('resize',this.fit);this.active=false;this.closeItem();});
    cam.startFollow(this.visual.target,true,.15,.15);cam.centerOn(this.p.x,this.p.y);cam.fadeIn(180,0,0,0);
    this.shared.location='INTERIOR';this.shared.visits++;
    document.body.dataset.location='interior';document.body.dataset.mode='on-foot';
    set('location-name','FIRE STATION 01');set('location-detail','Hazardovice · Station interior');
    set('control-mode','FIRE STATION');set('control-help','WASD / arrows · F: pace · Shift: sprint · I: inventory · E: inspect / exit');
    this.controls.clear();this.renderHud();
  }
  closeItem(){this.openItem=null;document.getElementById('equipment-card').hidden=true;}
  target(){
    if(Math.hypot(this.p.x-this.map.exit.x,this.p.y-this.map.exit.y)<=this.map.exit.range)return {kind:'exit'};
    const fixture=nearbyFixture(this.p,this.map.fixtures);return fixture?{kind:'fixture',fixture,entry:this.entries.get(fixture.vocabulary)}:null;
  }
  toggleInventory(){if(!this.active||this.exiting)return;const t=this.target();this.closeItem();this.loadoutUI.toggle({location:"INTERIOR",position:{x:this.p.x,y:this.p.y},fixture:t?.fixture?.id});}
  toggleInteraction(){
    if(!this.active||this.exiting)return;
    if(this.openItem){this.closeItem();this.renderHud();return;}
    const target=this.target();if(!target)return;
    if(target.kind==='exit'){
      this.exiting=true;this.controls.clear();this.cameras.main.once('camerafadeoutcomplete',()=>{this.scene.stop();this.city.returnFromInterior();});this.cameras.main.fadeOut(180,0,0,0);return;
    }
    if(!target.entry)return;
    this.openItem=target.entry.id;this.shared.inspected.add(target.entry.id);
    this.shared.journal?.discover('inspect:'+target.entry.id);
    set('equipment-term',target.entry.term);set('equipment-definition',target.entry.definition);set('equipment-polish',target.entry.polish);
    document.getElementById('fixture-loadout').hidden=!this.shared.loadout.config.items.some(i=>i.fixture===target.fixture.id);
    document.getElementById('equipment-card').hidden=false;this.renderHud();
  }
  resetTest(){if(!this.active)return;this.closeItem();this.loadoutUI.close();this.scene.stop();this.city.returnFromInterior(true);}
  renderHud(){
    const t=this.target();
    set('speed',Math.round((this.p.moveSpeed??0)*.36));set('gear',this.p.running?'SPRINT':this.p.brisk?'BRISK':'WALK');renderLoadoutHUD(this.shared);this.dispatchUI.render();
    document.getElementById('inventory').firstChild.textContent='INVENTORY ';
    set('status',this.exiting?'Leaving the station…':t?.kind==='exit'?'Fire station · Exit':t?.entry?'Inspect · '+t.entry.term:'Firefighter · Explore the station');
    set('interact-label',this.openItem?'CLOSE':this.exiting?'LEAVING…':t?.kind==='exit'?'EXIT STATION':t?.entry?'INSPECT':'INTERACT');
    document.getElementById('interact').disabled=this.exiting||(!t&&!this.openItem);
    set('station-count',this.shared.inspected.size+'/'+this.vocabulary.entries.length);
    this.marker.clear();
    if(t?.fixture){const f=t.fixture;this.marker.lineStyle(2,0xf6d888).strokeRoundedRect(f.x-3,f.y-3,f.w+6,f.h+6,4);}
  }
  update(_time,delta){
    if(!this.active||this.exiting)return;
    this.accumulator+=Math.min(delta/1000,.1);
    while(this.accumulator>=1/120){
      this.shared.health.tick(1/120);
      stepPedestrian(this.p,this.openItem||this.loadoutUI.active||this.dispatchUI.active?{}:this.controls.read(),1/120,this.foot,this.map.world,this.obstacles);
      this.shared.dispatch.step(1/120,this.dispatchContext());
      this.accumulator-=1/120;
    }
    drawDroppedItems(this.dropVisual,this.shared.loadout,"INTERIOR");this.visual.render(this.p);this.renderHud();
  }
  snapshot(){return this.active?{id:this.map.id,player:{...this.p},openItem:this.openItem,progress:this.shared.snapshot()}:null;}
}
