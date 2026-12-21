import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const map=JSON.parse(readFileSync(new URL('data/maps/the-heart.json',root),'utf8'));
const traffic=JSON.parse(readFileSync(new URL('data/traffic/the-heart.json',root),'utf8'));
test('all experimental vehicle sprite references resolve to compact RGBA PNGs',()=>{
  const paths=[map.vehicle.sprite,...Object.values(traffic.sprites)];
  assert.equal(new Set(paths).size,4);
  for(const path of paths){
    const bytes=readFileSync(new URL(path,root));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes[25],6,'RGBA PNG');
    assert.ok(bytes.readUInt32BE(16)<=256&&bytes.readUInt32BE(20)<=128);
    assert.ok(bytes.length<60000);
  }
  assert.ok([...traffic.civilianVehicles,...map.parkedCars].every(c=>traffic.sprites[c.kind]));
});

test('all damage variants share the original vehicle canvas; environment references resolve',()=>{
  const original=readFileSync(new URL(map.vehicle.sprite,root));
  assert.equal(Object.keys(map.vehicle.damageSprites).length,5);
  for(const path of Object.values(map.vehicle.damageSprites)){
    const bytes=readFileSync(new URL(path,root));
    assert.equal(bytes.subarray(16,26).toString('hex'),original.subarray(16,26).toString('hex'));
    assert.ok(bytes.length<60000);
  }
  assert.equal(Object.keys(map.artwork.surfaces).length,4);
  assert.equal(Object.keys(map.artwork.roofs).length,3);
  for(const path of [...Object.values(map.artwork.surfaces),...Object.values(map.artwork.roofs)]){
    const bytes=readFileSync(new URL(path,root));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.ok(bytes.readUInt32BE(16)<=256&&bytes.readUInt32BE(20)<=256);
  }
});

test('all firefighter assets use the same transparent canvas and six walk frames',()=>{
  assert.equal(map.pedestrian.walkSprites.length,6);
  for(const path of [map.pedestrian.idleSprite,map.pedestrian.stationIdleSprite,...map.pedestrian.walkSprites]){
    const bytes=readFileSync(new URL(path,root));
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16),96);assert.equal(bytes.readUInt32BE(20),96);assert.equal(bytes[25],6);
  }
});

test('five single cab frames share the same crop and station floor resolves',()=>{
  assert.equal(map.vehicle.cabDoor.frames.length,5);
  for(const path of map.vehicle.cabDoor.frames){
    const b=readFileSync(new URL(path,root));
    assert.equal(b.readUInt32BE(16),320);assert.equal(b.readUInt32BE(20),200);assert.equal(b[25],6);
  }
  const station=JSON.parse(readFileSync(new URL('data/maps/station-01.json',root)));
  const b=readFileSync(new URL(station.floorSprite,root));
  assert.equal(b.readUInt32BE(16),128);assert.equal(b.readUInt32BE(20),128);
});
