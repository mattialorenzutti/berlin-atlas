import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Mesh,PerspectiveCamera,PlaneGeometry,Vector3} from 'three';
import {waterMotion} from '../src/water-motion.js';
import {waterBounds} from '../src/water-geometry.js';
import {pointOnAxis} from '../src/alignment.js';
import {plinthCoversWater} from '../src/tiergarten-plan.js';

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

test('only the reconstructed plaza hides the mapped water below the Apollo walk',()=>{
  const eye=new PerspectiveCamera(66,1.6,.3,2000);
  const {x,z}=pointOnAxis(1540,49);
  eye.position.set(x,2.13,z);
  const river=layer('river');
  river.userData.waterBounds=waterBounds(new Float32Array([
    x-4,-.07,z-8,x+4,-.07,z-8,x+3,-.07,z-45]));
  let model=true;
  const motion=waterMotion(false,(...args)=>model && plinthCoversWater(...args));
  motion.add(river);
  motion.update(eye,0,true,true);
  assert.equal(river.userData.waterNear,false);
  model=false;
  motion.update(eye,16,true,true);
  assert.equal(river.userData.waterNear,true);
  model=true;
  eye.position.y=60;
  eye.lookAt(x,0,z-26);
  motion.update(eye,32,true,true);
  assert.equal(river.userData.waterNear,true);
  assert.equal(plinthCoversWater(eye.position,.93,20),false);
  const outside=pointOnAxis(1540,310);
  assert.equal(plinthCoversWater({...outside,y:2.13},-.07,90),false);
});

test('one part of the water must be both visible and within reach of the mirror',()=>{
  const motion=waterMotion(false),eye=camera(),river=layer('river');
  eye.position.set(0,1,0);
  eye.lookAt(0,1,-1);
  const bank=(...corners)=>waterBounds(new Float32Array(corners));
  // The close tip is to the right. The far tip is in view, beyond 90 m.
  river.userData.waterBounds=bank(80,0,-2, 20,0,-190, 100,0,-190);
  motion.add(river);
  motion.update(eye,0,true,true);
  assert.equal(river.userData.waterRange,90);
  assert.equal(river.userData.waterNear,false);
  eye.lookAt(80,0,-10);
  motion.update(eye,1,true,true);
  assert.equal(river.userData.waterNear,true);
  // From above, the same far tip moves inside the reflection range.
  eye.position.y=12;
  eye.lookAt(0,0,-80);
  motion.update(eye,2,true,true);
  assert.equal(river.userData.waterNear,true);
  // The lens cuts through a large face even with all three vertices
  // outside the view. Visible water in its interior must still reflect.
  river.userData.waterBounds=bank(-150,0,-120, 150,0,-120, 0,0,150);
  eye.position.y=1;
  eye.lookAt(0,0,-10);
  motion.update(eye,3,true,true);
  assert.equal(river.userData.waterNear,true);
});
