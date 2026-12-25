import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {decode,footprintIndex} from '../src/geography.js';
import {pointOnAxis} from '../src/alignment.js';
import {promenadeLine,lights} from '../src/tiergarten-plan.js';
import {shopArcades,shopFrame} from '../src/potsdamer-shops.js';
import {floorAt,walkerCollision} from '../src/walking.js';
import {buildPrecincts} from '../src/germania.js';
import {southApproach} from '../src/south-approach.js';
import {parkRows,treeIndex} from '../src/trees.js';
import {westWalk,eastWalk,towerWalk} from '../src/potsdamer-edge.js';

test('photographic towers match all three LoD2 envelopes and embed their own images',()=>{
  const glb=readFileSync('public/data/potsdamer-towers.glb');
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(8),glb.length);
  const json=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  assert.equal(json.nodes.length,3);
  assert.equal(new Set(json.nodes.map(n=>n.extras.cityGML)).size,3);
  assert.ok(json.images.length>=6 && json.images.every(i=>i.bufferView!=null && !i.uri));
  const [east,north]=json.scenes[0].extras.origin;
  const tile=readFileSync('public/data/detail/389_5818.bin');
  const {towerRanges,buckets}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),-2000,2000);
  assert.equal(towerRanges.length,3);
  const envelopes=towerRanges.map(([start,n])=>new THREE.Box3().setFromArray(buckets[2].slice(start,start+n)));
  for(const node of json.nodes){
    const bounds=new THREE.Box3();
    for(const part of json.meshes[node.mesh].primitives){
      const pos=json.accessors[part.attributes.POSITION];
      assert.equal(json.accessors[part.attributes.TEXCOORD_0].count,pos.count);
      for(const corner of [pos.min,pos.max])bounds.expandByPoint(new THREE.Vector3(...corner));
    }
    bounds.translate(new THREE.Vector3(east-391000,0,5820000-north));
    assert.ok(envelopes.some(box=>box.min.distanceTo(bounds.min)<.1 && box.max.distanceTo(bounds.max)<.1),node.name);
  }
});

test('the garden walks clear both the city footprints and the original tree rows',()=>{
  const data=readFileSync('public/data/trees.bin');
  const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.length);
  const {positions:rows,records}=parkRows(treeIndex(buffer),new DataView(buffer));
  assert.ok(rows.length>30);
  assert.equal(rows.length,records.size);
  const tile=readFileSync('public/data/detail/389_5819.bin');
  const {buckets}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),-2000,1000);
  const city=footprintIndex(buckets[0]),towers=footprintIndex(buckets[2]);
  const blocked=walkerCollision({germania:true,modern:true,rows,cityBlocked:(x,z)=>city(x,z)||towers(x,z)});
  const trunk=pointOnAxis(rows[0][1],rows[0][0]);
  assert.ok(blocked(trunk.x,trunk.z));
  for(const path of [towerWalk,westWalk,eastWalk]){
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z);
      for(let j=0;j<=length;j++)for(const side of [-1,0,1]){
        const p=pointOnAxis(z+((v-z)*j+(u-x)*side)/length,x+((u-x)*j-(v-z)*side)/length);
        assert.ok(!blocked(p.x,p.z),[x,z,j,side].join());
        assert.ok(floorAt(p.x,p.z,true,true)>=.28,[x,z,j,side].join());
      }
    }
  }
  for(const [x,z] of [[315,1390],[292,1480],[252,1600],[320,1607]]){
    const p=pointOnAxis(z,x);
    assert.ok(floorAt(p.x,p.z,true,true)>.18);
  }
});

test('ground floors follow exposed municipal walls and leave a path under the arcades',()=>{
  const tile=readFileSync('public/data/detail/389_5818.bin');
  const {buckets,potsdamerWalls}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),-2000,2000);
  const fronts=potsdamerWalls.filter(w=>w.shop);
  assert.equal(fronts.length,12);
  assert.equal(new Set(fronts.map(w=>w.shop.index)).size,12);
  const shops=shopArcades(fronts),city=footprintIndex(buckets[2]);
  const blocked=walkerCollision({germania:true,modern:true,cityBlocked:(x,z)=>city(x,z)||shops.blocked(x,z)});
  for(const wall of fronts){
    const {point}=shopFrame(wall);
    assert.ok(shops.blocked(...point(wall.width/2,.46)));
    for(let u=.1;u<wall.width;u+=.3)for(const d of [1.35,1.8,2.2]){
      const [x,z]=point(u,d);
      assert.ok(!blocked(x,z),[wall.shop.index,u,d].join());
      assert.equal(floorAt(x,z,true,true),.39);
    }
  }
  for(const [u,v] of lights){
    const p=pointOnAxis(v,u);
    assert.ok(!shops.blocked(p.x,p.z));
  }
  const cafe=shopFrame(fronts.find(w=>w.shop.label==='CAFÉ'));
  assert.ok(shops.blocked(...cafe.point(.34,2.99)));
  const bistro=shopFrame(fronts.find(w=>w.shop.label==='BISTRO'));
  assert.ok(shops.blocked(...bistro.point(2.2,3.6)));
  shops.dispose();
});

test('retained LoD2 towers flank a walkable promenade all the way to Potsdamer Platz',()=>{
  const layers=[5818,5819].map(y=>{
    const tile=readFileSync('public/data/detail/389_'+y+'.bin');
    const {buckets,potsdamerWalls}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),-2000,(5820-y)*1000);
    assert.ok(potsdamerWalls.length>0);
    const buildings=footprintIndex(buckets[2]),shops=shopArcades(potsdamerWalls);
    return (x,z)=>buildings(x,z)||shops.blocked(x,z);
  });
  const blocked=walkerCollision({germania:true,modern:true,cityBlocked:(x,z)=>layers.some(f=>f(x,z))});
  for(const [x,z] of [[222,1258],[219,1336],[234,1172]]){
    const p=pointOnAxis(z,x);
    assert.ok(blocked(p.x,p.z),[x,z].join());
  }
  for(let i=1;i<promenadeLine.length;i++){
    const [x,z]=promenadeLine[i-1],[u,v]=promenadeLine[i];
    const length=Math.hypot(u-x,v-z);
    for(let j=0;j<=length;j++)for(const side of [-2,0,2]){
      const p=pointOnAxis(z+((v-z)*j+(u-x)*side)/length,x+((u-x)*j-(v-z)*side)/length);
      assert.ok(!blocked(p.x,p.z),[x,z,j,side].join());
      assert.ok(floorAt(p.x,p.z,true,true)>=.38);
    }
  }
});

test('year switch swaps the northeast wings, paving and collision together',()=>{
  const root=new THREE.Group();
  const precincts=buildPrecincts(root,new THREE.MeshBasicMaterial());
  const south=southApproach(precincts);
  root.updateMatrixWorld();
  for(const modern of [false,true,false]){
    precincts.setPotsdamer(modern);
    south.setYear(modern?2026:1942);
    const blocked=walkerCollision({germania:true,modern});
    for(const [x,z,solid] of [[60,1364,true],[61,1260,!modern],[159,1401,false],[0,1307,false]]){
      const p=pointOnAxis(z,x);
      const ray=new THREE.Raycaster(new THREE.Vector3(p.x,70,p.z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObject(root).find(h=>h.object.visible);
      assert.equal(blocked(p.x,p.z),solid);
      assert.equal(hit.point.y>10,solid);
      if(!solid && x!==0)assert.ok(Math.abs(hit.point.y-floorAt(p.x,p.z,true,modern))<.001);
    }
  }
});
