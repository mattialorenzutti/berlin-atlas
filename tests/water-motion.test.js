import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Mesh,PerspectiveCamera,PlaneGeometry,Vector3} from 'three';
import {waterMotion} from '../src/water-motion.js';

function layer(kind,z=-80){
  const mesh=new Mesh(new PlaneGeometry(120,100).rotateX(-Math.PI/2));
  mesh.position.z=z;
  mesh.geometry.computeBoundingBox();
  mesh.userData.waterKind=kind;
  mesh.userData.waterBounds=[new Box3().setFromObject(mesh)];
  return mesh;
}
function camera(){
  const camera=new PerspectiveCamera(50,1,.3,2000);
  camera.position.set(0,12,0);
  camera.lookAt(0,0,-70);
  return camera;
}
test('a thin band of distant water skips the city mirror until it grows on screen',()=>{
  const motion=waterMotion(false),eye=camera(),river=layer('river',-310),basin=layer('basin',-520);
  motion.add(river);
  motion.add(basin);
  eye.position.y=2;
  eye.lookAt(0,0,-420);
  motion.update(eye,0,true,true);
  assert.equal(river.userData.waterNear,false);
  assert.equal(basin.userData.waterNear,false);
  assert.ok(river.userData.waterRange<260);
  eye.zoom=3;
  eye.updateProjectionMatrix();
  motion.update(eye,10,true,true);
  assert.equal(river.userData.waterNear,true);
  assert.equal(basin.userData.waterNear,true);
  eye.zoom=1;
  eye.updateProjectionMatrix();
  eye.position.y=15;
  motion.update(eye,20,true,true);
  assert.equal(river.userData.waterRange,360);
  assert.equal(basin.userData.waterRange,720);
  eye.position.set(0,2,-245);
  motion.update(eye,30,true,true);
  assert.equal(river.userData.waterNear,true);
  assert.equal(basin.userData.waterNear,false);
});

test('late map load, mapped water and planned reaches share one throttled clock',()=>{
  const motion=waterMotion(false),eye=camera(),map=layer('river'),root=new Group();
  const reach=layer('river'),basin=layer('basin',-520);
  root.add(reach,basin);
  motion.add(root);
  motion.update(eye,0,true,true);
  assert.ok(reach.userData.waterNear && basin.userData.waterNear);
  assert.equal(motion.update(eye,25,false,true),false);
  assert.equal(motion.update(eye,55,false,true),true);
  motion.add(map);
  assert.equal(map.userData.waterTime,reach.userData.waterTime);
  motion.update(eye,110,true,true);
  assert.equal(map.userData.waterTime,basin.userData.waterTime);
  root.visible=false;
  motion.update(eye,160,true,true);
  assert.ok(!basin.userData.waterNear && !reach.userData.waterNear && map.userData.waterNear);
  eye.lookAt(0,0,80);
  assert.equal(motion.update(eye,215,true,true),false);
  assert.equal(map.userData.waterNear,false);
});
test('reduced motion retains reflections, pauses without catch-up and respects mobile range',()=>{
  const motion=waterMotion(true),eye=camera(),map=layer('river'),far=layer('basin',-500);
  motion.add(map);
  motion.add(far);
  assert.equal(motion.update(eye,0,true,false),false);
  assert.ok(map.userData.waterNear && !far.userData.waterNear);
  motion.update(eye,1e5,false,true);
  assert.equal(motion.update(eye,1e5+55,false,true),false);
  assert.equal(motion.update(eye,1e5+80,false,true),true);
  const t=map.userData.waterTime;
  assert.equal(t,.08);
  motion.update(eye,2e5,true,false);
  assert.equal(map.userData.waterTime,t);
  eye.position.y=1300;
  eye.lookAt(new Vector3(0,0,-100));
  assert.equal(motion.update(eye,3e5,true,true),false);
  assert.equal(map.userData.waterNear,false);
});
