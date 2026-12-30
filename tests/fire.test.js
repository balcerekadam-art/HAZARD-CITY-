import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createGameState} from '../engine/game-state.js';
const read=p=>JSON.parse(readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
function setup(){
 const cfg=read('missions/first-fire'),state=createGameState(read('equipment/loadout-01'),cfg);
 const {loadout,dispatch:m}=state;
 for(const i of loadout.config.items)loadout.transfer(i.id,'station','truck');
 const c={loadout,health:100,vehicle:{x:1540,y:823,speed:0,driftX:0,driftY:0,angle:0,health:90},dimensions:read('maps/the-heart').vehicle,driving:true};
 m.accept();assert.ok(m.deploy(c));m.step(2,c);
 assert.equal(m.snapshot().phase,'onscene');
 c.driving=false;c.person={x:1530,y:795};
 return {m,c,state};
}
function ready(){
 const {m,c,state}=setup();c.loadout.transfer('hose-1','truck','carried');assert.ok(m.fire.connect(c));c.spray=true;return {m,c,state};
}
test('hose required at compartment',()=>{const {m,c}=setup();assert.ok(!m.fire.connect(c));c.loadout.transfer('hose-1','truck','carried');c.person.x+=100;assert.ok(!m.fire.connect(c));});
test('arrival clock freezes, fire grows and spray consumes water',()=>{const {m,c}=ready();c.spray=false;m.step(2,c);assert.ok(m.fire.snapshot().intensity>60);c.spray=true;m.step(1,c);assert.equal(m.fire.snapshot().water,92);assert.equal(m.snapshot().elapsed,2);});
test('distance, interactions and dropping the hose stop spray',()=>{const {m,c}=ready();c.person.x-=200;m.step(1,c);c.person.x+=200;c.busy=true;m.step(1,c);c.busy=false;c.loadout.transfer('hose-1','carried','truck');m.step(1,c);assert.equal(m.fire.snapshot().water,100);assert.ok(!m.fire.snapshot().connected);});
test('fire out closes call and preserves arrival time',()=>{const {m,c}=ready();for(let i=0;i<720;i++)m.step(1/120,c);assert.equal(m.snapshot().phase,'complete');assert.equal(m.snapshot().report.fire.intensity,0);assert.equal(m.snapshot().elapsed,2);});
test('intermittent water use can exhaust tank',()=>{const {m,c}=ready();for(let i=0;i<13;i++){c.spray=false;m.step(30,c);c.spray=true;m.step(1,c);}assert.equal(m.snapshot().phase,'onscene');
 assert.equal(m.fire.snapshot().water,0);assert.ok(!m.fire.attach(c));
 c.person={x:1480,y:800};assert.ok(m.fire.attach(c));c.spray=false;m.step(9,c);
 assert.equal(m.fire.snapshot().water,100);c.person.x=1550;c.spray=true;
 for(let i=0;i<1200;i++)m.step(1/120,c);
 assert.equal(m.snapshot().phase,'complete');});
test('injury and reset clear active line',()=>{const {m,c,state}=ready();c.health=0;m.step(1,c);assert.equal(m.snapshot().phase,'failed');state.reset();assert.equal(m.fire,null);assert.equal(m.snapshot().phase,'available');});
test('supply detaches beyond range and cannot be attached remotely',()=>{
 const {m,c}=ready();c.person={x:1480,y:800};assert.ok(m.fire.attach(c));
 c.vehicle.x+=200;m.step(.1,c);assert.ok(!m.fire.snapshot().supply);assert.ok(!m.fire.attach(c));
});
test('taut line rejects a step, permits return and can be detached',()=>{
 const {m,c}=ready();c.person={x:1706,y:823};assert.equal(m.fire.canMove(c),false);
 assert.ok(m.fire.snapshot().taut);
 c.person.x=1704;assert.ok(m.fire.canMove(c));m.step(.01,c);
 assert.equal(m.fire.snapshot().attack.length,164);
 m.fire.disconnect();assert.ok(!m.fire.snapshot().connected);assert.ok(m.fire.canMove(c));
});
test('water jet cannot pass through a wall and feed uses the routed distance',()=>{
 const {m,c}=ready();c.blocks=[{x:1550,y:780,w:10,h:20}];
 m.step(.1,c);assert.equal(m.fire.snapshot().water,100);
 c.person={x:1480,y:800};c.blocks=[{x:1500,y:780,w:10,h:60}];
 assert.ok(m.fire.attach(c));assert.ok(m.fire.snapshot().feed.points.length>2);
});
