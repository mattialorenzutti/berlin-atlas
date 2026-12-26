import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {boulevardArchitecture} from '../src/boulevard-architecture.js';

const root=new THREE.Group();
root.position.set(230,0,-190);
root.rotation.y=.43;
const plain=new THREE.MeshBasicMaterial();
const architecture=boulevardArchitecture(root,(geometry,x,y,z)=>{
  const meshGeometry=geometry.index?geometry.toNonIndexed():geometry;
  return meshGeometry.translate(x,y,z);
},{stone:plain,metal:plain},false);

const camera=new THREE.PerspectiveCamera(52,.65,.3,5500);
const layer=name=>root.children.filter(mesh=>mesh.name.includes('/'+name+'/'));

function view(eye,target,compact=true){
  camera.position.copy(root.localToWorld(eye.clone()));
  camera.lookAt(root.localToWorld(target.clone()));
  architecture.update(camera,compact);
}

test('street detail follows the transformed camera, its frustum and compact distance',()=>{
  const detail=layer('detail').find(mesh=>mesh.name.includes('/east/'));
  const {min}=detail.geometry.boundingBox;
  const centre=detail.geometry.boundingBox.getCenter(new THREE.Vector3());
  const eye=centre.clone();

  eye.x=min.x-65;
  view(eye,centre);
  assert.ok(detail.visible);

  view(eye,eye.clone().add(new THREE.Vector3(-100,0,0)));
  assert.equal(detail.visible,false);

  eye.x=min.x-220;
  view(eye,centre);
  assert.equal(detail.visible,false);
  view(eye,centre,false);
  assert.ok(detail.visible);

  eye.x=min.x-185;
  view(eye,centre);
  assert.ok(detail.visible);
  eye.x=min.x-215;
  view(eye,centre);
  assert.equal(detail.visible,false);
});

test('aerial views retain roof and street batches while removing decoration',()=>{
  view(new THREE.Vector3(0,1900,2000),new THREE.Vector3(0,17,3100));
  const structure=layer('structure');
  assert.ok(structure.some(mesh=>mesh.name.includes('metal/')));
  assert.ok(structure.some(mesh=>mesh.name.includes('garden/')));
  assert.ok(structure.every(mesh=>mesh.visible));
  assert.ok([...layer('detail'),...layer('relief')].every(mesh=>!mesh.visible));
});
