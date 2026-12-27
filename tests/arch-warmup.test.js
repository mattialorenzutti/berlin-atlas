import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Mesh,PerspectiveCamera,Scene} from 'three';
import {archNorth} from '../src/walking.js';
import {archWarmup} from '../src/arch-warmup.js';

function setup(){
  const scene=new Scene(),camera=new PerspectiveCamera(66,1.6,.3,19000);
  camera.position.set(archNorth.x,2,archNorth.z-1500);
  camera.updateMatrixWorld();
  function add(){
    const mesh=new Mesh(new BoxGeometry(6,6,6));
    mesh.position.set(archNorth.x-10,22,archNorth.z+230);
    mesh.geometry.computeBoundingBox();
    scene.add(mesh);
    return mesh;
  }
  return {scene,camera,add};
}

test('only the approach is prepared, without drawing hidden facades or altering the next frame',()=>{
  const {scene,camera,add}=setup(),warm=archWarmup();
  const visible=add(),hidden=add(),far=add(),disabled=add(),elsewhere=add();
  hidden.visible=far.visible=disabled.visible=false;
  hidden.userData.warmRange=300;
  hidden.geometry.setDrawRange(3,9);
  far.userData.warmRange=10;
  elsewhere.position.x+=2000;
  warm.prepare(scene,camera,false);
  assert.equal(visible.frustumCulled,false);
  assert.equal(hidden.visible,true);
  assert.equal(hidden.geometry.drawRange.count,0);
  assert.equal(visible.geometry.drawRange.count,Infinity);
  assert.ok(!far.visible && !disabled.visible && elsewhere.frustumCulled);
  warm.restore();
  assert.ok(visible.frustumCulled && hidden.frustumCulled && !hidden.visible);
  assert.deepEqual(hidden.geometry.drawRange,{start:3,count:9});
  warm.prepare(scene,camera,false);
  assert.ok(visible.frustumCulled && !hidden.visible);
});

test('the queue respects its per-frame limit and a camera turn between batches',()=>{
  const {scene,camera,add}=setup(),warm=archWarmup();
  const meshes=Array.from({length:21},add);
  warm.prepare(scene,camera,false);
  assert.equal(meshes.filter(m=>!m.frustumCulled).length,10);
  warm.restore();
  camera.lookAt(meshes[0].position);
  camera.updateMatrixWorld();
  warm.prepare(scene,camera,false);
  assert.ok(meshes.every(m=>m.frustumCulled));
});

test('direct arrivals skip speculative uploads',()=>{
  const {scene,camera,add}=setup(),warm=archWarmup(),mesh=add();
  camera.position.z=archNorth.z;
  camera.updateMatrixWorld();
  warm.prepare(scene,camera,true);
  assert.ok(mesh.frustumCulled);
});

test('changing era prepares the waiting passengers once and never shows them at the wrong location',()=>{
  const {scene,camera,add}=setup(),warm=archWarmup(),crowd=add();
  crowd.visible=false;
  let steps=0;
  crowd.userData.warmPassengers=()=>++steps===2;
  warm.prepare(scene,camera,false);
  warm.restore();
  assert.equal(steps,0);
  warm.prepare(scene,camera,true);
  assert.equal(crowd.visible,false);
  warm.restore();
  warm.prepare(scene,camera,true);
  assert.equal(crowd.geometry.drawRange.count,0);
  warm.restore();
  assert.equal(crowd.visible,false);
  assert.equal(crowd.geometry.drawRange.count,Infinity);
  warm.prepare(scene,camera,false);
  warm.restore();
  warm.prepare(scene,camera,true);
  warm.restore();
  assert.equal(steps,2);
});
