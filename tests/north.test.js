import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {conflicts} from '../src/scenario.js';
import {basin,northWings,northPoint,northStation,river,reaches,northConflict} from '../src/north-plan.js';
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
  const axis=new THREE.Line3(new THREE.Vector3().fromBufferAttribute(points,0),
    new THREE.Vector3().fromBufferAttribute(points,points.count-1));
  for(let i=0;i<points.count;i++){
    const point=new THREE.Vector3().fromBufferAttribute(points,i);
    assert.ok(axis.closestPointToPoint(point,true,new THREE.Vector3()).distanceTo(point)<.001);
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

test('1938 open reaches flare from the portals and clear the occupied banks',()=>{
  const project=new THREE.Group();
  buildNorth(project,new THREE.MeshBasicMaterial({vertexColors:true}));
  project.updateMatrixWorld();
  for(const [i,reach] of reaches.entries()){
    const [x,n,s]=reach[0];
    assert.deepEqual([x,(s+n)/2],river[i+1]);
    let area=0;
    for(let j=1;j<reach.length;j++){
      const [x0,n0,s0]=reach[j-1],[x1,n1,s1]=reach[j];
      area+=Math.abs(x1-x0)*(s0-n0+s1-n1)/2;
      const mid=(x0+x1)/2,z=(n0+n1+s0+s1)/4;
      assert.ok(northConflict(mid,z,1,1));
      assert.equal(northConflict(mid,Math.min(n0,n1)-15,1,1),false);
      const ray=new THREE.Raycaster(new THREE.Vector3(mid,100,z),new THREE.Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(project)[0].point.y-.24)<.01);
    }
    // OSM water in matching X windows, Z from −310 to +40 m.
    const ratio=area/[10176,11675][i];
    assert.ok(ratio>2.75 && ratio<3);
  }
});
