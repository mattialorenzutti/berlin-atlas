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

test('WebGPU separates the near granite height search from distant PBR and lamp light',async()=>{
  const {granite}=await import('../src/webgpu-stone.js');
  const maps={map:new THREE.Texture(),normalMap:new THREE.Texture(),roughnessMap:new THREE.Texture()};
  const source=new THREE.MeshStandardMaterial(maps);
  source.userData.granite='parallax';
  const near=granite(source,true,new THREE.Texture());
  source.userData.granite='pbr';
  const far=granite(source,false);
  assert.ok(near.emissiveNode?.isNode);
  assert.equal(far.emissiveNode,null);
  assert.ok(near.normalNode.isNode && far.normalNode.isNode);
  assert.notEqual(near.colorNode,far.colorNode);
  assert.equal(near.map,source.map);
});

test('WebGPU gives the modern portico its own lighting and leaves the model intact',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,100,2000);
  const group=new THREE.Group();
  group.name='Große Halle · exterior';
  scene.add(group);
  const glass=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  glass.name='Glazing';
  const original=glass.material;
  original.sunlit=new THREE.MeshStandardMaterial();
  group.add(glass);
  const draw=lighting(scene,{shadowMap:{},render(){
    assert.ok(glass.material.emissiveNode?.isNode);
    assert.notEqual(glass.material,original.sunlit);
  }},reflectingPool(),true);
  draw(camera,new THREE.Vector3(),'night',true,true,false,true);
  assert.equal(glass.material,original);
  assert.equal(original.sunlit.emissiveNode,undefined);
});
