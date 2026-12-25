import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decode,footprintIndex} from '../src/geography.js';
import {starts,walkerCollision} from '../src/walking.js';
import {sonyRecords} from '../src/sony-records.js';

test('Sony Center embeds facade and membrane photos above the surveyed roof outline',()=>{
  const glb=readFileSync('public/data/sony-center.glb');
  assert.equal(glb.readUInt32LE(8),glb.length);
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  const buildings=json.nodes.filter(n=>n.extras.cityGML);
  const canopy=json.nodes.find(n=>n.extras.sectors);
  assert.equal(new Set(buildings.map(n=>n.extras.cityGML)).size,8);
  assert.equal(new Set(canopy.extras.sectors).size,24);
  assert.equal(canopy.extras.panels,48);
  assert.equal(sonyRecords.size,32);
  assert.ok(json.images.length>=4 && json.images.every(i=>i.bufferView!=null && !i.uri));
  const parts=json.meshes[canopy.mesh].primitives;
  assert.ok(parts.some(p=>json.materials[p.material].alphaMode==='BLEND'));
  const bounds=parts.map(p=>json.accessors[p.attributes.POSITION]);
  assert.ok(bounds.every(b=>b.min[1]>30));
  assert.ok(Math.max(...bounds.map(b=>b.max[1]))>=68);
  assert.ok(Math.min(...bounds.map(b=>b.min[0]))< -154);
  assert.ok(Math.max(...bounds.map(b=>b.max[0]))> -48);
});

test('the Forum is walkable through both roof tiles and the passage towards Potsdamer Platz',()=>{
  const layers=[5818,5819].map(y=>{
    const data=readFileSync('public/data/detail/389_'+y+'.bin');
    const {buckets,sonyWalls,sonyRoof}=decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),-2000,(5820-y)*1000);
    // Every roof wedge and facade must match the streamed tile, even at rounding ties.
    assert.deepEqual([sonyWalls.length/9,sonyRoof.length/9],y===5818?[1224,1778]:[569,774]);
    return footprintIndex(buckets[2].concat(sonyWalls));
  });
  const blocked=walkerCollision({germania:true,modern:true,cityBlocked:(x,z)=>layers.some(f=>f(x,z))});
  const start=starts(true,true).find(s=>s.view==='sony');
  assert.ok(!starts(true,false).some(s=>s.view==='sony'));
  for(const [x,z] of [[-1445,995],[-1393,1037],[-1410,950]])assert.ok(blocked(x,z));
  const path=[[start.x,start.z],[-1386,1002],[-1400,990],[-1386,1002],[-1364,1010],
    [-1331,1030],[-1320,1040],[-1310,1052],[-1240,1059]];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i];
    for(let j=0;j<=100;j++)assert.ok(!blocked(x+(u-x)*j/100,z+(v-z)*j/100),[i,j].join());
  }
});
