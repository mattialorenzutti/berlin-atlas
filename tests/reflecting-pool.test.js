import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {pool,poolMotion,mirroredView,reflectingPool,poolPass} from '../src/reflecting-pool.js';
import {civicSquare,crossing,fountain} from '../src/civic-square.js';
import {historicSquare} from '../src/historic-square.js';

test('the axial pool is flush and limited to 2026, with clear routes around it',()=>{
  const civic=civicSquare(true),historic=historicSquare();
  assert.equal(pool.x,0);
  assert.equal(pool.y,historic.civicPaving.position.y);
  assert.equal(crossing.z-crossing.d/2-pool.z-pool.d/2,10);
  assert.ok(fountain.x-fountain.w/2>pool.w/2);
  const ray=new THREE.Raycaster(new THREE.Vector3(pool.x,5,pool.z),new THREE.Vector3(0,-1,0));
  for(const m of [historic.civicPaving,civic.water,historic.group])m.updateMatrixWorld();
  assert.equal(ray.intersectObject(historic.civicPaving).length,0);
  assert.ok(ray.intersectObject(civic.water).length);
  assert.ok(ray.intersectObject(historic.group).length);
  const visitors=civic.group.getObjectByName('Großer Platz · visitors');
  const area=new THREE.Box3().setFromObject(civic.water);
  area.max.y=3;
  for(const {bounds} of visitors.userData.lampCaster)assert.ok(!area.intersectsBox(bounds));
});

test('mirror projection matches the horizontal plane at oblique and vertical angles',()=>{
  const source=new THREE.PerspectiveCamera(66,1.5,.3,4000);
  source.position.set(15,8,252);
  const mirror=new THREE.PerspectiveCamera();
  for(const pitch of [-.3,-Math.PI/2]){
    source.rotation.set(pitch,.18,0,'YXZ');
    mirroredView(source,mirror);
    assert.ok(Math.abs(mirror.position.y+source.position.y-2*pool.y)<1e-6);
    const p=new THREE.Vector3(12,pool.y,241);
    const a=p.clone().project(source),b=p.clone().project(mirror);
    assert.ok(Math.abs(a.x-b.x)<1e-6 && Math.abs(a.y+b.y)<1e-6);
  }
});

test('only visible close water renders, reusing a static view and restoring the target',()=>{
  const scene=new THREE.Scene(),water=reflectingPool(),plain=water.material;
  const hall=new THREE.Mesh();
  hall.receiveShadow=true;
  scene.add(water,hall);
  const camera=new THREE.PerspectiveCamera(65,1.6,.3,2000);
  camera.position.set(0,2,266);
  const original={},preset={horizon:0xddddff};
  let output=original,count=0;
  const renderer={capabilities:{maxSamples:4},shadowMap:{enabled:true},getDrawingBufferSize:v=>v.set(2400,1500),
    getRenderTarget:()=>output,setRenderTarget:target=>{output=target},
    render(world,mirror){
      assert.equal(world,scene);
      assert.equal(output.width,2400);
      assert.equal(output.height,1500);
      assert.equal(output.samples,4);
      assert.equal(output.texture.colorSpace,THREE.SRGBColorSpace);
      assert.equal(renderer.shadowMap.enabled,false);
      assert.equal(hall.receiveShadow,false);
      assert.ok(mirror.layers.test(hall.layers));
      assert.ok(!mirror.layers.test(water.layers));
      count++;
    }};
  const pass=poolPass(renderer,scene,water,[hall],false);
  const render=(setting='day')=>pass.capture(camera,preset,setting,()=>{});
  pass.setActive(true);
  assert.ok(render());
  assert.equal(output,original);
  assert.equal(hall.receiveShadow,true);
  assert.equal(renderer.shadowMap.enabled,true);
  water.userData.waveTime.value=2;
  assert.equal(water.material.uniforms.waveTime.value,2);
  assert.ok(!render());
  assert.ok(render('late'));
  camera.rotation.y=Math.PI;
  assert.ok(!render());
  camera.position.y=400;
  camera.rotation.set(-Math.PI/2,0,0);
  assert.ok(!render());
  pass.setActive(false);
  assert.equal(water.material,plain);
  assert.equal(count,2);
});

test('ripples follow elapsed time and only request idle frames for visible nearby water',()=>{
  const water=reflectingPool(),tick=poolMotion(water);
  const camera=new THREE.PerspectiveCamera(65,1,.3,2000);
  camera.position.set(0,2,pool.z+30);
  assert.ok(tick(camera,1000,true,true,true));
  assert.equal(water.userData.waveTime.value,1);
  assert.ok(!tick(camera,1020,true,false,true));
  assert.ok(tick(camera,1100,true,false,true));
  assert.equal(water.userData.waveTime.value,1.1);
  camera.rotation.y=Math.PI;
  assert.ok(!tick(camera,1200,true,true,true));
  assert.ok(!tick(camera,1300,true,false,true));
  camera.rotation.y=0;
  assert.ok(!tick(camera,1400,false,true,true));
  camera.position.z+=200;
  assert.ok(!tick(camera,1500,true,true,false));
});
