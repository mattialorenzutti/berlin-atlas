import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/lighting.js';
import {pointOnAxis} from '../src/alignment.js';

test('local lighting caches static shadows and restores the original view',()=>{
  const scene=new THREE.Scene();
  const original=scene.background=new THREE.Color('#121214');
  scene.fog=new THREE.Fog(original,100,5000);
  const object=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  const base=object.material;
  scene.add(object);
  const frames=[];
  const renderer={shadowMap:{},render(){
    const sun=scene.children.find(o=>o.isDirectionalLight);
    frames.push([sun.visible,sun.shadow.needsUpdate,object.material.isMeshLambertMaterial===true]);
    sun.shadow.needsUpdate=false;
  }};
  const render=lighting(scene,renderer,[object],true);
  const {x,z}=pointOnAxis(282,-220);
  const target=new THREE.Vector3(x,2,z);
  const camera=new THREE.PerspectiveCamera();
  camera.position.copy(target).addScalar(20);
  render(camera,target,'day');
  camera.position.x+=2;
  render(camera,target,'day');
  render(camera,target,'late');
  object.geometry=new THREE.BoxGeometry(2,2,2);
  render(camera,target,'late');
  render(camera,target,'flat');
  assert.deepEqual(frames,[[true,true,true],[true,false,true],[true,true,true],[true,true,true],[false,false,false]]);
  assert.equal(object.material,base);
  assert.equal(object.castShadow,false);
  assert.equal(renderer.shadowMap.enabled,false);
  assert.equal(scene.background,original);
  assert.ok(scene.fog.color.equals(original));
});
