import test from 'node:test';import assert from 'node:assert/strict';import {HALL,SOUTH,AXIS_LENGTH,pointOnAxis,conflicts} from '../src/scenario.js';
test('axis connects the two control points',()=>{const p=pointOnAxis(AXIS_LENGTH);assert.ok(Math.abs(p.x-SOUTH.x)<1e-6);assert.ok(Math.abs(p.z-SOUTH.z)<1e-6)});
test('planned footprint conflicts with buildings on the axis and not remote ones',()=>{assert.equal(conflicts(HALL.x,HALL.z,20,20),true);const p=pointOnAxis(800,200);assert.equal(conflicts(p.x,p.z,10,10),false);assert.equal(conflicts(15000,12000,30,50),false)});
test('building partly overlapping corridor is detected',()=>{const p=pointOnAxis(1500,65);assert.equal(conflicts(p.x,p.z,20,20),true)});

import {wings,courts,circle,precinctCount} from '../src/precincts.js';
import {buildPrecincts} from '../src/germania.js';
import * as THREE from 'three';

test('proposed wings, internal courts and plaza are covered by the scenario mask',()=>{
  assert.equal(precinctCount,80);
  for(const {x,z} of [...wings,...courts,circle]){
    const p=pointOnAxis(z,x);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  for(const [i,a] of wings.entries())for(const b of wings.slice(i+1)){
    assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.01 || Math.abs(a.z-b.z)>=(a.d+b.d)/2-.01);
  }
});

test('precincts share one finite mesh with a raised lantern',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  const {position,color}=mesh.geometry.attributes;
  assert.equal(position.count,color.count);
  assert.ok(position.array.every(Number.isFinite));
  assert.equal(new THREE.Box3().setFromObject(mesh).max.y,289);
});

import {addGermaniaFacades} from '../src/germania-facades.js';

test('avenue bays have recessed glazing and simplify with distance',()=>{
  const project=new THREE.Group();
  const update=addGermaniaFacades(project,new THREE.MeshBasicMaterial());
  const group=project.children[0];
  const camera=new THREE.PerspectiveCamera();
  const p=pointOnAxis(1943,-20);
  camera.position.set(p.x,22,p.z);
  update(camera);
  const visible=group.children.filter(m=>m.visible);
  const bay=visible.find(m=>m.geometry.attributes.position.count>500);
  assert.ok(bay);
  const near=bay.geometry;
  function depth(x){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,12,8),new THREE.Vector3(0,0,-1));
    return ray.intersectObject(new THREE.Mesh(near))[0].point.z;
  }
  assert.ok(depth(2)-depth(.5)>.8);
  camera.position.y=1100;
  update(camera);
  assert.ok(bay.visible && bay.geometry.attributes.position.count<100);
  camera.position.y=5000;
  update(camera);
  assert.ok(group.children.every(m=>!m.visible));
  camera.position.y=22;
  update(camera);
  assert.equal(bay.geometry,near);
});

import {ARCH,ARCH_DISTANCE,RUNDER_PLATZ,crossingAt,streetZ,stationAt} from '../src/alignment.js';
import {addAvenue} from '../src/germania.js';
import {sidewalks} from '../src/precincts.js';

test('the axis fits the mapped crossing, Potsdamer Straße and southern forecourt',()=>{
  const crossing=pointOnAxis(crossingAt(0));
  assert.ok(Math.hypot(crossing.x+1473,crossing.z-335)<20);
  assert.equal(RUNDER_PLATZ.r,105);
  const p=pointOnAxis(RUNDER_PLATZ.z);
  assert.ok(Math.hypot(p.x+1515,p.z-1294)<25);
  assert.ok(ARCH.z>3762 && ARCH.z<4090);
  assert.ok(Math.abs(AXIS_LENGTH-ARCH_DISTANCE-119/2-180/2-800)<.01);
  assert.equal(stationAt(139),AXIS_LENGTH);
  assert.equal(stationAt(294),ARCH_DISTANCE);
  assert.equal(stationAt(675),RUNDER_PLATZ.z);
});

test('the east–west road remains open across both carriageways and the gate approach',()=>{
  const group=new THREE.Group();
  addAvenue(group,new THREE.MeshBasicMaterial());
  group.updateMatrixWorld();
  function paved(x,z){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,10,z),new THREE.Vector3(0,-1,0));
    return ray.intersectObject(group).length>0;
  }
  for(const x of [-60,0,60]){
    for(const f of [...wings,...courts,...sidewalks]){
      if(Math.abs(f.x-x)<f.w/2+5)assert.ok(Math.abs(f.z-crossingAt(x))>f.d/2+45);
    }
  }
  for(let x=-1950;x<-1100;x+=4)for(const dz of [-16,0,16]){
    assert.equal(paved(x,streetZ(x)+dz),false);
  }
  for(const sign of [-1,1]){
    const p=pointOnAxis(crossingAt(0)+sign*40);
    assert.ok(paved(p.x,p.z));
  }
  for(const f of [...wings,...courts,...sidewalks]){
    for(const side of [-1,1]){
      const x=f.x+side*f.w/2;
      assert.ok(Math.abs(f.z-crossingAt(x))>f.d/2+40);
    }
  }
});

test('Großer Platz has three built sides and a central opening to the south',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld();
  const height=(x,z)=>{
    const start=mesh.localToWorld(new THREE.Vector3(x,350,z));
    return new THREE.Raycaster(start,new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y??0;
  };
  assert.ok(height(-235,282)>40);
  assert.ok(height(185,140)>25);
  assert.ok(height(0,0)>250);
  for(const sign of [-1,1]){
    assert.ok(height(sign*65,440)>45);
    assert.ok(height(sign*140,415)>25);
  }
  for(const x of [-38,0,38])for(let z=190;z<575;z+=10)assert.ok(height(x,z)<1);
  for(const x of [-165,0,165])for(const z of [205,280,380])assert.ok(height(x,z)<1);
});
