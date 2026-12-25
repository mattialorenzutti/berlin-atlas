import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/webgpu.js';
import {reflectingPool} from '../src/reflecting-pool.js';

test('WebGPU preview converts finish IDs once and restores shared materials across light settings',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,100,2000);
  const water=reflectingPool();
  const source=new THREE.ShaderMaterial();
  source.sunlit=new THREE.MeshStandardMaterial();
  const wall=new THREE.InstancedMesh(new THREE.BoxGeometry(),source,2);
  wall.setColorAt(0,new THREE.Color(1,0,0));
  wall.setColorAt(1,new THREE.Color(3,0,0));
  scene.add(wall,water);
  let active;
  const renderer={shadowMap:{},render(){
    assert.ok(wall.material.isNodeMaterial);
    assert.equal(wall.instanceColor,null);
    assert.deepEqual([...wall.geometry.attributes.finishId.array],[1,3]);
    if(active)assert.equal(wall.material,active);
    active=wall.material;
  }};
  const draw=lighting(scene,renderer,water,true);
  for(const setting of ['day','late','flat','night']){
    draw(camera,new THREE.Vector3(),setting);
    assert.equal(wall.material,source);
    assert.equal(wall.castShadow,false);
    assert.equal(Boolean(scene.backgroundNode),setting!=='flat');
  }
});

test('WebGPU preview restores the scene when a frame fails',()=>{
  const scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0,100,2000);
  const water=reflectingPool(),original=water.material;
  scene.add(water);
  const camera=new THREE.PerspectiveCamera();
  camera.position.copy(water.position);
  const draw=lighting(scene,{shadowMap:{},render(){
    assert.ok(water.material.isNodeMaterial);
    throw Error('lost');
  }},water,true);
  assert.throws(()=>draw(camera,new THREE.Vector3(),'day'),/lost/);
  assert.equal(water.material,original);
  assert.equal(water.receiveShadow,false);
});
