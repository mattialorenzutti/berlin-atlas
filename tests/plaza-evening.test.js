import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/lighting.js';
import {pointOnAxis} from '../src/alignment.js';
import {elevations} from '../src/elevations.js';

test('interior light survives year changes at dusk without triggering the pavement bake',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,50,8000);
  const group=new THREE.Group();
  const {arcade}=elevations(group);
  const sash=group.getObjectByName('Palace garden and court glazing');
  sash.visible=true;
  const bay=new THREE.InstancedMesh(new THREE.BoxGeometry(),arcade,1);
  bay.userData.bays=true;
  group.add(bay);
  scene.add(group);
  const camera=new THREE.PerspectiveCamera();
  const {x,z}=pointOnAxis(280);
  const target=new THREE.Vector3(x,0,z);
  camera.position.copy(target).addScalar(60);
  const renderer={shadowMap:{},render(){}};
  const draw=lighting(scene,renderer,[group],true);
  const set=(setting,civic)=>draw(camera,target,setting,false,true,false,civic);
  set('late',false);
  const compile=mesh=>{
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    mesh.material.sunlit.onBeforeCompile(shader,renderer);
    return shader;
  };
  const palace=compile(sash),arcades=compile(bay);
  assert.match(palace.vertexShader,/panelCentre=instanceMatrix/);
  assert.match(palace.fragmentShader,/if\(finish==1\.\)/);
  assert.match(arcades.fragmentShader,/if\(windowBay.w>\.5\)/);
  const {atlasInterior,atlasNight,lampLight}=arcades.uniforms;
  assert.equal(atlasInterior,palace.uniforms.atlasInterior);
  const early=atlasInterior.value.x;
  assert.ok(early>0);
  assert.equal(atlasInterior.value.y,0);
  set('late',true);
  const modern=atlasInterior.value.x;
  assert.ok(modern>early);
  assert.equal(atlasInterior.value.y,1);
  assert.equal(atlasNight.value,0);
  assert.equal(lampLight.value,null);
  set('night',true);
  assert.ok(atlasInterior.value.x>modern);
  set('night',false);
  assert.ok(atlasInterior.value.x>early);
  for(const setting of ['day','original']){
    set(setting,true);
    assert.equal(atlasInterior.value.x,0);
  }
});
