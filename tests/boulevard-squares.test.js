import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {boulevardBlocks,bx,bz,circle} from '../src/boulevard-plan.js';
import {buildBoulevardSquares,rimplFront,tammsPlan} from '../src/boulevard-squares.js';

function build(tamms){
  const meshes=[];
  const material=new THREE.MeshBasicMaterial();
  const add=(geometry,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.updateMatrixWorld();
    meshes.push(mesh);
  };
  const box=(x,y,z,w,h,d)=>add(new THREE.BoxGeometry(w,h,d),x,y,z);
  const drum=(x,y,z,r,h,_shade,n)=>add(new THREE.CylinderGeometry(r,r,h,n),x,y,z);
  buildBoulevardSquares({add,box,drum,tamms});
  return meshes;
}

test('Tamms is opt-in and fits a four-tower square into the February E11 depth',()=>{
  const baseline=build(false);
  assert.ok(baseline.every(mesh=>mesh.position.x<0));
  const {span,yard,towers,x,z}=tammsPlan;
  assert.ok(x-span/2>bx(401) && x+span/2<bx(461));
  assert.ok(z-span/2>bz(801) && z+span/2<bz(850));
  assert.ok(yard/span>.65 && yard/span<.73);
  const study=build(true).slice(baseline.length);
  const towerRoofs=study.filter(mesh=>mesh.geometry.type==='ConeGeometry');
  assert.equal(towerRoofs.length,towers.length);
  assert.ok(towerRoofs.some(mesh=>mesh.position.x===x && mesh.position.z>z));
  const heights=towerRoofs.map(mesh=>mesh.position.y);
  assert.ok(heights[0]>heights[1]);
  assert.ok(heights[0]>heights[3]);
  const down=new THREE.Vector3(0,-1,0);
  const ray=new THREE.Raycaster(new THREE.Vector3(x+15,100,z+15),down,0,100);
  const roof=ray.intersectObjects(study)[0];
  assert.ok(roof.point.y<1,'the courtyard stays open to the sky');
  for(const garden of tammsPlan.gardens){
    ray.set(new THREE.Vector3(garden.x,5,garden.z),down);
    assert.ok(ray.intersectObjects(study)[0].point.y<1.3);
  }
});

test('Rimpl relief stays on the documented sample and clears the cross street',()=>{
  const edges=boulevardBlocks.flatMap(({name,outer})=>
    outer.flatMap((point,index)=>rimplFront(name,index)?[[point,outer[index+1]]]:[]));
  assert.deepEqual(edges,[
    [[bx(247),bz(874)],[bx(237),bz(854)]],
    [[bx(237),bz(854)],[bx(218),bz(839)]]
  ]);
  const meshes=build(false);
  assert.ok(meshes.length>100);
  const bounds=new THREE.Box3();
  for(const mesh of meshes)bounds.expandByObject(mesh);
  assert.ok(bounds.max.z<circle.z-20,'the sample leaves the cross street open');
  for(const [[x,z],[u,v]] of edges){
    const outward=new THREE.Vector3(v-z,0,x-u).normalize();
    const start=new THREE.Vector3((x+u)/2,10.25,(z+v)/2).addScaledVector(outward,3);
    const ray=new THREE.Raycaster(start,outward.negate(),0,3.1);
    assert.ok(ray.intersectObjects(meshes).length,'both sides of the corner receive visible relief');
  }
});
