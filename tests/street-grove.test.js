import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {streetGrove,streetHabit} from '../src/grove.js';

test('street trees keep the same habit and tint across tile and close-up representations',()=>{
  const scene=new THREE.Group(),update=streetGrove(scene);
  const x=-40.1,z=24.7,work=new THREE.Color(),expected=streetHabit(x,z,work);
  assert.equal(expected.tint,work);
  assert.deepEqual(streetHabit(Math.fround(x),Math.fround(z)),expected);
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeScale(8,11,8).setPosition(x,0,z));
  update(new Map([[{x:-1,z:0},{mesh}]]),new THREE.Vector3(x,2,z));
  const crown=scene.children.find(o=>o.visible && o.name.endsWith('crown'));
  const tint=new THREE.Color();
  crown.getColorAt(0,tint);
  assert.equal(tint.getHex(),work.getHex());
  const sites=Array.from({length:48},(_,i)=>streetHabit(0,12*i));
  assert.equal(new Set(sites.map(s=>s.type)).size,4);
  assert.ok(new Set(sites.map(s=>s.tint.getHex())).size>32);
});

test('a rotated tile keeps its full crown diameter, then returns exactly when the viewer leaves',()=>{
  const parent=new THREE.Group(),update=streetGrove(parent,2);
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),1);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeRotationY(Math.PI/2).scale(new THREE.Vector3(8,10,8)).setPosition(11,0,9));
  const original=mesh.instanceMatrix.array.slice();
  const open=new Map([[{x:0,z:0},{mesh}]]);
  update(open,new THREE.Vector3(12,2,10));
  assert.equal(mesh.instanceMatrix.array[2],0);
  assert.equal(mesh.instanceMatrix.array[8],0);
  const crown=parent.children.find(m=>m.visible && m.name.endsWith('crown'));
  const matrix=new THREE.Matrix4();
  crown.getMatrixAt(0,matrix);
  assert.ok(new THREE.Vector3().setFromMatrixScale(matrix).x>.8);
  update(open,new THREE.Vector3(12,120,10));
  assert.deepEqual(mesh.instanceMatrix.array,original);
});

test('street detail follows the closest visible trees and restores the original tile',()=>{
  const scene=new THREE.Group();
  const update=streetGrove(scene,1);
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial(),2);
  mesh.setMatrixAt(0,new THREE.Matrix4().makeScale(5,12,5).setPosition(20,0,0));
  mesh.setMatrixAt(1,new THREE.Matrix4().makeScale(7,15,7).setPosition(60,0,0));
  const original=mesh.instanceMatrix.array.slice();
  const open=new Map([[{x:0,z:0},{mesh}]]);
  const crowns=()=>scene.children.filter(o=>o.visible && o.name.endsWith('crown'));
  update(open,new THREE.Vector3(58,2,0));
  assert.equal(crowns().length,1);
  assert.equal(crowns()[0].instanceMatrix.array[12],60);
  assert.equal(mesh.instanceMatrix.array[16],0);
  const version=mesh.instanceMatrix.version;
  update(open,new THREE.Vector3(59,2,0));
  assert.equal(mesh.instanceMatrix.version,version);
  mesh.count=1;
  update(open,new THREE.Vector3(59,2,0));
  assert.equal(crowns()[0].instanceMatrix.array[12],20);
  assert.equal(mesh.instanceMatrix.array[16],7);
  update(open,new THREE.Vector3(20,120,0));
  assert.equal(crowns().length,0);
  assert.deepEqual(mesh.instanceMatrix.array,original);
  update(open,new THREE.Vector3(20,2,0));
  open.clear();
  update(open,new THREE.Vector3(20,2,0));
  assert.deepEqual(mesh.instanceMatrix.array,original);
  assert.equal(crowns().length,0);
});
