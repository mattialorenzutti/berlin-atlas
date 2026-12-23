import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {conflicts} from '../src/scenario.js';
import {basin,northWings,northPoint,northStation,river} from '../src/north-plan.js';
import {buildNorth} from '../src/north.js';

test('waterfront extends northwest with clear water between both banks',()=>{
  const end=northPoint(0,-basin.length);
  assert.ok(end.x<basin.x && end.z<basin.z);
  assert.equal(basin.length*basin.width,480000);
  assert.ok(northStation.z+northStation.d/2 < -basin.length);
  for(const {x,z,w,d} of northWings){
    assert.ok(Math.abs(x)-w/2>=200 || z+d/2 < -1200);
    const p=northPoint(x,z);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  for(const x of [-200,0,200])for(const z of [0,-600,-1200]){
    const p=northPoint(x,z);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  const outside=northPoint(500,-600);
  assert.equal(conflicts(outside.x,outside.z,1,1),false);
});

test('the water surface, tunnel and trace use the same world coordinates as the plan',()=>{
  const project=new THREE.Group();
  const north=buildNorth(project,new THREE.MeshBasicMaterial({vertexColors:true}));
  project.updateMatrixWorld();
  const surface=project.getObjectByName('Großes Becken');
  const middle=northPoint(0,-600);
  const ray=new THREE.Raycaster(new THREE.Vector3(middle.x,100,middle.z),new THREE.Vector3(0,-1,0));
  assert.equal(ray.intersectObject(project)[0].object,surface);
  const tube=project.getObjectByName('Spree tunnel');
  assert.ok(new THREE.Box3().setFromObject(tube).max.y<0);
  const points=north.trace.geometry.attributes.position;
  for(const [i,[x,z]] of [[0,river[1]],[points.count-1,river.at(-2)]]){
    assert.equal(points.getX(i),x);
    assert.equal(points.getZ(i),z);
  }
  assert.ok(north.trace.material.depthTest===false);
  const camera=new THREE.PerspectiveCamera();
  camera.position.set(middle.x,80,middle.z);
  north.update(camera);
  const seen=new Set();
  project.traverse(mesh=>{
    if(mesh.geometry && !seen.has(mesh.geometry)){
      seen.add(mesh.geometry);
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
    }
  });
});
