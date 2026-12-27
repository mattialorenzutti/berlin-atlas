import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {pool,poolMotion,mirroredView,reflectingPool,poolPass} from '../src/reflecting-pool.js';
import {forecourtStudy,gardens} from '../src/forecourt.js';

test('four open basins share one surface, each with local border coordinates',()=>{
  const historic=new THREE.Group(),civic=new THREE.Group();
  const {water,proposal}=forecourtStudy(historic,civic);
  const {uv,position}=water.geometry.attributes;
  assert.equal(water.parent,civic);
  assert.equal(historic.getObjectByName(water.name),undefined);
  assert.equal(water.position.y,.71);
  assert.equal(water.userData.poolBounds.length,4);
  assert.deepEqual(water.userData.poolExtent.toArray(),[78,52]);
  assert.equal(uv.count,16);
  for(let i=0;i<4;i++){
    const corners=[0,1,2,3].map(j=>[uv.getX(i*4+j),uv.getY(i*4+j)]);
    assert.deepEqual(corners,[[0,1],[1,1],[0,0],[1,0]]);
    const basin=water.userData.poolBounds[i],garden=gardens[i];
    assert.equal(water.position.x+basin.min.x+39,garden.x);
    assert.equal(water.position.z+basin.min.z+26,garden.z);
  }
  for(let i=0;i<position.count;i++)assert.ok(Math.abs(position.getY(i))<1e-8);
  civic.updateMatrixWorld();
  const rayAt=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,5,z),new THREE.Vector3(0,-1,0));
  assert.equal(rayAt(0,water.position.z).intersectObject(water).length,0);
  for(const {x,z,w} of gardens){
    assert.ok(rayAt(x,z).intersectObject(water).length);
    const rim=rayAt(x-w/2+.5,z);
    assert.equal(rim.intersectObject(water).length,0);
    assert.ok(rim.intersectObject(proposal,true).length);
  }
});

test('island trees use the grove LOD and obey Trees and Pavilion visibility',()=>{
  const study=forecourtStudy(new THREE.Group(),new THREE.Group());
  const trees=study.proposal.getObjectByName('Water gardens · island trees');
  const camera=new THREE.PerspectiveCamera();
  camera.position.set(131,4,gardens[1].z);
  assert.ok(study.update(camera,1,true,true));
  assert.ok(trees.children.some(child=>child.isInstancedMesh && child.count>0));
  assert.ok(study.reflectors.includes(trees.children[0]));
  const liveTrunk=trees.children.find(child=>child.count && child.name.includes('trunk'));
  const matrix=new THREE.Matrix4(),base=new THREE.Vector3();
  liveTrunk.getMatrixAt(0,matrix);
  base.setFromMatrixPosition(matrix);
  assert.ok(Math.abs(trees.localToWorld(base).y-1.17)<1e-6);
  assert.equal(study.update(camera,1,false,true),false);
  assert.equal(trees.visible,false);
  study.proposal.visible=false;
  assert.equal(study.update(camera,1,true,true),false);
  assert.equal(trees.visible,false);
});

test('mirror projection matches the horizontal plane at oblique and vertical angles',()=>{
  const source=new THREE.PerspectiveCamera(66,1.5,.3,4000);
  source.position.set(15,8,252);
  const mirror=new THREE.PerspectiveCamera();
  for(const pitch of [-.3,-Math.PI/2]){
    source.rotation.set(pitch,.18,0,'YXZ');
    const waterY=.71;
    mirroredView(source,mirror,waterY);
    assert.ok(Math.abs(mirror.position.y+source.position.y-2*waterY)<1e-6);
    const p=new THREE.Vector3(12,waterY,241);
    const a=p.clone().project(source),b=p.clone().project(mirror);
    assert.ok(Math.abs(a.x-b.x)<1e-6 && Math.abs(a.y+b.y)<1e-6);
  }
});

test('only visible close water renders, reusing a static view and restoring the target',()=>{
  const scene=new THREE.Scene(),civic=new THREE.Group();
  const {water}=forecourtStudy(new THREE.Group(),civic);
  const plain=water.material,hall=new THREE.Mesh();
  hall.receiveShadow=true;
  scene.add(civic,hall);
  const camera=new THREE.PerspectiveCamera(65,1.6,.3,2000);
  camera.position.set(gardens[1].x,2,gardens[1].z+28);
  const original={},preset={horizon:0xddddff,zenith:0x638abb,dir:[1,1,0],sun:0xffeedd};
  let output=original,count=0;
  const renderer={capabilities:{maxSamples:4},shadowMap:{enabled:true},getDrawingBufferSize:v=>v.set(2400,1500),
    getRenderTarget:()=>output,setRenderTarget:target=>{output=target},
    render(world,mirror){
      assert.equal(world,scene);
      assert.ok(Math.abs(mirror.position.y+camera.position.y-2*water.position.y)<1e-6);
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
  water.visible=false;
  assert.ok(!render('day'));
  water.visible=true;
  camera.rotation.y=Math.PI;
  assert.ok(!render());
  camera.position.y=400;
  camera.rotation.set(-Math.PI/2,0,0);
  assert.ok(!render());
  assert.equal(water.material.uniforms.strength.value,0);
  assert.equal(water.material.uniforms.zenith.value.getHex(),0x638abb);
  assert.ok(Math.abs(water.material.uniforms.solar.value.length()-1)<1e-6);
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
