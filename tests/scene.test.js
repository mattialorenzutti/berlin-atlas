import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {treeIndex} from '../src/trees.js';
import {customBuilding,landmarks} from '../src/landmarks.js';

test('tree blocks contain valid local positions and positive dimensions',()=>{
  const buf=readFileSync('public/data/trees.bin');
  const data=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length);
  let count=0;
  for(const {n,start} of treeIndex(data).values()){
    count+=n;
    for(let i=start;i<start+n*6;i+=6){
      assert.ok(buf.readUInt16LE(i)<2500 && buf.readUInt16LE(i+2)<2500);
      assert.ok(buf[i+4] && buf[i+5]);
    }
  }
  assert.ok(count>900000);
  assert.throws(()=>treeIndex(data.slice(0,-1)));
});

test('custom buildings replace exactly six LoD2 records',()=>{
  const city=JSON.parse(readFileSync('public/data/city.json'));
  const bounds=readFileSync('public/data/overview.bin');
  let i=0,count=0;
  for(const [x,y,n] of city.tiles){
    for(let j=0;j<n;j++,i+=10){
      const a=bounds.readInt16LE(i),b=bounds.readInt16LE(i+2);
      const c=bounds.readInt16LE(i+4),d=bounds.readInt16LE(i+6);
      if(customBuilding((x-391)*1000+(a+c)/20,(5820-y)*1000+(b+d)/20,(c-a)/10,(d-b)/10))count++;
    }
  }
  assert.equal(count,6);
});

test('landmarks have finite meshes and stay within expected height ranges',()=>{
  const scene=new THREE.Scene();
  landmarks(scene);
  const tops=scene.children.map(mesh=>new THREE.Box3().setFromObject(mesh).max.y);
  assert.deepEqual(tops.map(Math.round),[26,51,368]);
});

test('Reichstag includes four towers, west steps and two open courtyards',()=>{
  const scene=new THREE.Scene();
  landmarks(scene);
  const building=scene.children[1];
  building.updateMatrixWorld();
  const elevation=(x,z)=>{
    const start=building.localToWorld(new THREE.Vector3(x,80,z));
    const ray=new THREE.Raycaster(start,new THREE.Vector3(0,-1,0));
    return ray.intersectObject(building)[0]?.point.y;
  };
  for(const z of [-59.7,59.7]) for(const x of [-39,37]){
    assert.ok(elevation(x+3,z)>37);
  }
  for(const z of [-35,35])assert.ok(elevation(0,z)<1);
  assert.ok(elevation(-59,0)>elevation(-68,0));
  assert.ok(elevation(-51,0)>33);
});

test('Alexanderplatz façades follow five LoD2 buildings and fit their wall heights',async()=>{
  const {decode}=await import('../src/geography.js');
  const {facadeMesh}=await import('../src/facades.js');
  const tile=readFileSync('public/data/detail/392_5820.bin');
  const {walls}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),1000,0);
  assert.equal(new Set(walls.map(w=>w.cx)).size,5);
  assert.equal(new Set(walls.filter(w=>w.entry).map(w=>w.cx)).size,5);
  const matrix=new THREE.Matrix4();
  for(const wall of walls){
    const mesh=facadeMesh([wall]);
    assert.ok(mesh.count>0);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      const y=matrix.elements[13],h=matrix.elements[5];
      assert.ok(y-h/2>=wall.bottom-.001 && y+h/2<=wall.top+.001);
    }
  }
});
