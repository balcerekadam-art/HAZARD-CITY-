import test from 'node:test';
import assert from 'node:assert/strict';
import {clearSegment,createHose} from '../engine/hose.js';
const start={x:0,y:5},end={x:20,y:5},blocks=[{x:5,y:0,w:10,h:10}];
test('building interiors block spans, edges and grazing corners remain legal',()=>{
 assert.ok(!clearSegment(start,end,blocks));
 assert.ok(!clearSegment({x:10,y:-1},{x:10,y:15},blocks));
 assert.ok(clearSegment({x:0,y:0},{x:20,y:0},blocks));
 assert.ok(clearSegment(start,{x:10,y:-5},blocks));
});
test('two bends count towards length and unwind when retraced',()=>{
 const line=createHose(30);
 for(const p of [{x:2,y:-4},{x:10,y:-4},{x:20,y:-4},end])assert.ok(line.route(start,p,blocks));
 const s=line.snapshot();
 assert.deepEqual(s.points,[start,{x:5,y:0},{x:15,y:0},end]);
 assert.ok(Math.abs(s.length-10-10*Math.SQRT2)<1e-8);
 assert.ok(line.route(start,{x:10,y:-4},blocks));assert.equal(line.snapshot().points.length,3);
 assert.ok(line.route(start,{x:2,y:1},blocks));assert.equal(line.snapshot().points.length,2);
});
test('no length shortcut through a wall and rejected movement preserves last valid line',()=>{
 const line=createHose(21);
 assert.ok(line.route(start,{x:0,y:26},blocks));
 const before=line.snapshot();
 assert.equal(line.route(start,end,blocks),false);
 assert.deepEqual(line.snapshot(),before);
 assert.ok(line.route(start,{x:1,y:5},blocks,false));assert.deepEqual(line.snapshot(),before);
 line.clear();assert.deepEqual(line.snapshot().points,[]);
});
test('multiple buildings never intersect routed segments',()=>{
 const walls=[...blocks,{x:17,y:-5,w:6,h:13}],line=createHose(60);
 assert.ok(line.route(start,{x:30,y:4},walls));
 const {points}=line.snapshot();
 for(let i=1;i<points.length;i++)assert.ok(clearSegment(points[i-1],points[i],walls));
});
