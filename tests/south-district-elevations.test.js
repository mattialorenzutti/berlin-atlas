import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {districtElevations} from '../src/south-district-elevations.js';
import {districtPoint,districtWings} from '../src/south-district-plan.js';

function scene(){
  const parent=new T.Group();
  parent.position.set(-1450,0,-230);
  parent.rotation.y=-.047;
  const update=districtElevations(parent);
  const meshes=parent.children[0].children;
  const camera=new T.PerspectiveCamera();
  const centre=districtPoint(369,246);
  camera.position.copy(parent.localToWorld(new T.Vector3(centre.x,4,centre.z)));
  return {update,meshes,camera};
}

test('quarter roofs, window courses and 2026 fittings use bounded batches',()=>{
  const {update,meshes,camera}=scene();
  const category=kind=>meshes.filter(mesh=>mesh.name.includes(` · ${kind} · `));
  assert.ok(meshes.length<districtWings.length);
  const roofs=category('shell');
  assert.ok(roofs.length>1);
  assert.ok(roofs.some(mesh=>mesh.geometry.boundingBox.max.y>Math.max(...districtWings.map(({h})=>h))));
  assert.ok(meshes.every(({geometry})=>Number.isFinite(geometry.boundingSphere.radius)));
  assert.ok(meshes.reduce((count,mesh)=>count+mesh.geometry.index.count/3,0)<160_000);

  const storefronts=category('adaptations').concat(category('reusedGlazing'));
  assert.ok(storefronts.length>4);
  update(false,'day',camera);
  assert.ok(storefronts.every(mesh=>!mesh.visible));
  assert.ok(roofs.some(mesh=>mesh.visible));

  const occupied=category('occupied')[0].material.sunlit;
  assert.equal(occupied.emissiveIntensity,0);
  update(true,'night',camera);
  assert.ok(storefronts.some(mesh=>mesh.visible));
  assert.ok(occupied.emissiveIntensity>1);
  const modernEmission=occupied.emissive.getHex();
  update(false,'night',camera);
  assert.notEqual(occupied.emissive.getHex(),modernEmission);
  assert.ok(storefronts.every(mesh=>!mesh.visible));

  camera.position.x+=6000;
  update(true,'day',camera);
  assert.ok(meshes.every(mesh=>!mesh.visible));
  assert.equal(occupied.emissiveIntensity,0);
});

test('architectural surfaces keep the SW06 circular court centre open',()=>{
  const {meshes}=scene();
  const centre=districtPoint(285,204);
  for(const {geometry} of meshes){
    const position=geometry.attributes.position;
    for(let i=0;i<position.count;i++){
      const radius=Math.hypot(position.getX(i)-centre.x,position.getZ(i)-centre.z);
      assert.ok(radius>=38);
    }
  }
});
