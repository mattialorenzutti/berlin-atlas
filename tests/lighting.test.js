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

test('AO only captures close lit views and leaves the camera and shadow pass intact',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color('#121214');
  scene.fog=new THREE.Fog(scene.background,100,5000);
  const object=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  scene.add(object);
  const camera=new THREE.PerspectiveCamera();
  const {x,z}=pointOnAxis(282,-220);
  const target=new THREE.Vector3(x,2,z);
  camera.position.copy(target).addScalar(20);
  const passes=[];
  let buffer=null;
  const renderer={
    shadowMap:{},
    getDrawingBufferSize:v=>v.set(800,450),
    getRenderTarget:()=>buffer,
    setRenderTarget:value=>buffer=value,
    render(){
      if(buffer){
        assert.equal(buffer.width,800);
        assert.equal(buffer.height,450);
        assert.ok(buffer.depthTexture);
        assert.ok(scene.overrideMaterial.isMeshDepthMaterial);
        assert.equal(this.shadowMap.enabled,false);
        assert.ok(camera.layers.test(object.layers));
        passes.push('depth');
      }else{
        assert.equal(camera.layers.mask,1);
        assert.equal(object.layers.mask,1);
        assert.equal(scene.overrideMaterial,null);
        passes.push('color');
      }
    }
  };
  const render=lighting(scene,renderer,[object],false);
  render(camera,target,'day',true);
  assert.equal(renderer.shadowMap.enabled,true);
  render(camera,target,'day',false);
  render(camera,target,'flat',true);
  render(camera,target,'late',true);
  camera.position.y=900;
  render(camera,target,'day',true);
  camera.position.y=10;
  target.z+=1200;
  camera.position.z+=1200;
  render(camera,target,'late',true);
  assert.deepEqual(passes,['depth','color','color','color','depth','color','color','color']);
});
