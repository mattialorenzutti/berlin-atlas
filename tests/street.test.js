import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {promenade,lamps} from '../src/promenade.js';
import {surface} from '../src/street.js';

test('street finishes repeat deterministically with mipmaps',()=>{
  for(const kind of ['stone','asphalt','wood','metal','glass']){
    const map=surface(kind);
    assert.deepEqual(map.image.data,surface(kind).image.data);
    assert.equal(map.wrapS,THREE.RepeatWrapping);
    assert.equal(map.wrapT,THREE.RepeatWrapping);
    assert.ok(map.generateMipmaps);
  }
});

test('era and material switches share the walk and keep its centre free',()=>{
  const model=new THREE.MeshBasicMaterial({vertexColors:true});
  const group=new THREE.Group();
  const setWalk=promenade(group,model,{add(){},box(){},drum(){}});
  const modern=group.getObjectByName('Street furniture 2026');
  const paving=group.children.find(o=>o.isInstancedMesh);
  setWalk(1942,true);
  const original=paving.instanceColor;
  assert.ok(paving.material.map);
  assert.equal(modern.visible,false);
  setWalk(2026,true);
  assert.equal(modern.visible,true);
  assert.notDeepEqual(paving.instanceColor.array,original.array);
  const limits=[
    [-38,395,-36,473],[-228,394,-37,396],[-229,282,-227,395],[-254,281,-228,283]
  ].map(([a,b,c,d])=>new THREE.Box3(new THREE.Vector3(a,.7,b),new THREE.Vector3(c,3,d)));
  for(const [x,z] of lamps)limits.push(new THREE.Box3(
    new THREE.Vector3(x-.5,.7,z-.5),new THREE.Vector3(x+.5,.87,z+.5)));
  const matrix=new THREE.Matrix4();
  for(const mesh of modern.children){
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const bounds=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
      for(const limit of limits)assert.ok(!bounds.intersectsBox(limit),JSON.stringify(bounds));
    }
  }
  setWalk(2026,false);
  assert.equal(paving.material,model);
  assert.ok(modern.visible);
  setWalk(1942,true);
  assert.equal(paving.instanceColor,original);
  assert.equal(modern.visible,false);
});

import {addGermaniaFacades} from '../src/germania-facades.js';
import {pointOnAxis} from '../src/alignment.js';

test('façade finishes follow the era, material toggle and camera distance',()=>{
  const project=new THREE.Group(),model=new THREE.MeshBasicMaterial();
  const update=addGermaniaFacades(project,model);
  const group=project.children[0];
  const camera=new THREE.PerspectiveCamera();
  const p=pointOnAxis(370,-153);
  camera.position.set(p.x,7,p.z);
  update.setFinishes(1942,true);
  update(camera);
  const detailed=()=>group.children.filter(m=>m.visible && m.material!==model);
  const bays=detailed().filter(m=>m.geometry.hasAttribute('finishId'));
  const counts=[0,0],matrix=new THREE.Matrix4();
  for(const bay of bays)for(let i=0;i<bay.count;i++){
    bay.getMatrixAt(i,matrix);
    counts[Number(matrix.elements[12]>0)]++;
  }
  assert.deepEqual(counts,[47,23]); // Chancellery and OKW from this camera
  for(const b of bays){
    assert.deepEqual(new Set(b.geometry.attributes.finishId.array),new Set([0,1,2,3]));
    assert.equal(b.material.uniforms.modern.value,0);
  }
  const historic=detailed().length;
  assert.ok(detailed().some(m=>m.count===44 && m.geometry.type==='CylinderGeometry'));
  update.setFinishes(2026,true);
  update(camera);
  assert.equal(detailed().length,historic+1);
  assert.equal(bays[0].material.uniforms.modern.value,1);
  camera.position.y=1300;
  update(camera);
  assert.equal(detailed().length,0);
  camera.position.y=7;
  update.setFinishes(2026,false);
  update(camera);
  assert.equal(detailed().length,0);
});
