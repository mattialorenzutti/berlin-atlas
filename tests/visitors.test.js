import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {visitors} from '../src/visitors.js';
import {civicSquare} from '../src/civic-square.js';
import {bakeLampLight} from '../src/lamp-shadows.js';

const poses=['walk','stand','sit','talk','phone'].map((pose,i)=>
  ({pose,base:.52,x:i*2,z:270,angle:i*.7}));

test('visitor detail follows distance without changing static lamp shadows',()=>{
  const group=new THREE.Group();
  const update=visitors(group,poses,true);
  assert.equal(group.children.length,1);
  const mesh=group.children[0],g=mesh.geometry;
  const camera=new THREE.Vector3(0,1.6,272);
  update(camera);
  const count=g.drawRange.count,version=g.index.version;
  const close=g.index.array.slice(0,count);
  const lamp={x:0,z:275,y:6,floor:.52,width:6,dx:0,dz:0,power:.6};
  const before=bakeLampLight(group,true,[lamp]);
  update(camera);
  assert.equal(g.index.version,version);
  update(new THREE.Vector3(0,1.6,325));
  assert.ok(g.drawRange.count<count);
  update(new THREE.Vector3(0,330,270));
  assert.equal(mesh.visible,false);
  const after=bakeLampLight(group,true,[lamp]);
  assert.deepEqual(before.image.data,after.image.data);
  update(camera);
  assert.equal(mesh.visible,true);
  assert.deepEqual(g.index.array.slice(0,count),close);
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  for(const [i,{bounds}] of mesh.userData.lampCaster.entries()){
    assert.ok(Math.abs(bounds.min.y-poses[i].base)<.001);
    assert.equal(bounds.max.y<2,poses[i].pose==='sit');
  }
});

test('mobile crowds avoid the fountain and fit the shared index buffer across the square',()=>{
  const plaza=civicSquare(true),camera=new THREE.PerspectiveCamera();
  plaza.group.visible=true;
  const mesh=plaza.group.getObjectByName('Großer Platz · visitors');
  assert.equal(mesh.userData.lampCaster.length,194);
  const fountain=new THREE.Box3(new THREE.Vector3(24.5,.5,218.5),new THREE.Vector3(45.5,3,251.5));
  for(const {bounds} of mesh.userData.lampCaster){
    assert.ok(!bounds.intersectsBox(fountain));
    bounds.getCenter(camera.position);
    plaza.updateTrees(camera);
    assert.ok(mesh.geometry.drawRange.count<=mesh.geometry.index.count);
  }
});

test('close visitors carry smooth normals and keep their shoes on the paving in every pose',()=>{
  for(const person of poses){
    const group=new THREE.Group();
    const update=visitors(group,[person],false);
    update(new THREE.Vector3(person.x,2,person.z));
    const mesh=group.children[0],g=mesh.geometry;
    assert.equal(mesh.userData.visitors,true);
    const {position,normal}=g.attributes;
    assert.equal(normal.count,position.count);
    assert.ok(normal.normalized);
    const vector=new THREE.Vector3();
    let floor=Infinity;
    for(const i of new Set(g.index.array.subarray(0,g.drawRange.count))){
      floor=Math.min(floor,position.getY(i));
      assert.ok(Math.abs(vector.fromBufferAttribute(normal,i).length()-1)<.01);
    }
    assert.ok(Math.abs(floor-person.base)<.002);
  }
});

test('promenade animation updates the visible LOD only and restores the original pose',()=>{
  const group=new THREE.Group(),camera=new THREE.Vector3(0,1.6,281);
  const update=visitors(group,[{pose:'walk',angle:Math.PI/2,x:0,z:281,base:.54}],true);
  const g=group.children[0].geometry,p=g.attributes.position;
  const rest=p.array.slice(),indices=g.index.version;
  assert.ok(update(camera,1));
  assert.notDeepEqual(p.array,rest);
  const moved=p.array.slice(),version=p.version;
  update(camera,1.001);
  assert.equal(p.version,version);
  update(camera,1.6);
  assert.notDeepEqual(p.array,moved);
  assert.equal(g.index.version,indices);
  assert.ok(p.array.every(Number.isFinite));
  assert.ok(update(new THREE.Vector3(0,2,320),2));
  assert.equal(update(camera),false);
  assert.deepEqual(p.array,rest);
});

test('phone portrait detail stays stable when moving around the distance threshold',()=>{
  const group=new THREE.Group();
  const update=visitors(group,[{pose:'stand',base:.54,x:0,z:281,angle:0}],true);
  const g=group.children[0].geometry;
  const at=x=>update(new THREE.Vector3(x,1.54,281));
  at(2);
  const close=g.drawRange.count;
  at(17);
  assert.equal(g.drawRange.count,close);
  at(19);
  const distant=g.drawRange.count;
  assert.ok(distant<close);
  at(17);
  assert.equal(g.drawRange.count,distant);
  at(15);
  assert.equal(g.drawRange.count,close);
});
