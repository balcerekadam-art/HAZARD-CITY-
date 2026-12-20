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
