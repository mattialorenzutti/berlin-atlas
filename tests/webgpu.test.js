import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/webgpu.js';
import {presets} from '../src/lighting.js';
import {reflectingPool} from '../src/reflecting-pool.js';

test('WebGPU converts finish IDs once and restores shared materials across light settings',()=>{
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

test('WebGPU only mirrors visible basins, using the nearest edge on a wide water garden',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,.2,2000);
  camera.coordinateSystem=THREE.WebGPUCoordinateSystem;
  camera.updateProjectionMatrix();
  scene.fog=new THREE.Fog(0,100,2000);
  const water=reflectingPool([-210,210].map(x=>({x,z:0,w:78,d:52})),{x:0,y:.71,z:0});
  scene.add(water);
  let material;
  const draw=lighting(scene,{shadowMap:{},render(){material=water.material}},water,false);
  function view(z,away=false){
    camera.position.set(210,3,z);
    camera.rotation.y=away?Math.PI:0;
    draw(camera,new THREE.Vector3(210,0,0),'day');
    return material;
  }
  const mirror=view(35);
  assert.equal(mirror.reflectionStrength.value,1);
  assert.equal(view(35,true),mirror.distant);
  assert.equal(view(310),mirror.distant);
  assert.equal(view(35),mirror);
});

test('WebGPU restores the scene when a frame fails',()=>{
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

test('Reichstag uses the merged surface palette on both roofs and glass only on the modern dome',async()=>{
  const {landmarks,places}=await import('../src/landmarks.js');
  const scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0,100,2000);
  const update=landmarks(scene);
  const hall=scene.children.find(m=>m.position.x===places.reichstag.x);
  const [roof,glass]=hall.children;
  const camera=new THREE.PerspectiveCamera();
  camera.position.copy(hall.position);
  const draw=lighting(scene,{shadowMap:{},render(){
    for(const part of [hall,roof]){
      assert.equal(part.geometry.attributes.parliamentSurface.itemSize,4);
      assert.ok(part.material.colorNode && part.material.roughnessNode && part.material.metalnessNode);
    }
    if(glass.visible)assert.ok(glass.material.opacityNode);
  }},reflectingPool(),true);
  for(const historical of [true,false]){
    update(camera,historical,true);
    assert.equal(glass.visible,!historical);
    draw(camera,hall.position,'late');
  }
});

test('mobile motion reuses the shadow map and the pool camera excludes unrelated city meshes',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  scene.fog=new THREE.Fog(0,100,2000);
  const water=reflectingPool(),near=new THREE.Mesh(),remote=new THREE.Mesh();
  scene.add(water,near,remote);
  camera.position.copy(water.position);
  const updates=[];
  const draw=lighting(scene,{shadowMap:{},render(){
    const mirror=water.material.mirror.getVirtualCamera(camera);
    assert.ok(mirror.layers.test(near.layers));
    assert.ok(!mirror.layers.test(remote.layers));
    const {shadow}=scene.children.find(obj=>obj.isDirectionalLight);
    // A reflection rendered first must not exclude ordinary lamp posts
    // from the sun pass. A default-only mask inherits the mirror layers.
    assert.ok(shadow.camera.layers.test(remote.layers));
    assert.ok(shadow.camera.layers.test(mirror.layers));
    assert.equal(shadow.camera.right,100);
    assert.equal(shadow.camera.far,800);
    updates.push(shadow.autoUpdate || shadow.needsUpdate);
    shadow.needsUpdate=false;
  }},water,true,null,[near]);
  const frame=(x,move)=>draw(camera,new THREE.Vector3(x,0,camera.position.z-30),'day',true,true,false,true,true,false,move);
  frame(0,true);
  frame(.15,true);
  frame(8,true);
  frame(8,false);
  assert.deepEqual(updates,[true,false,true,true]);
});

test('WebGPU shadow refits move a stationary point by whole texels without rotating the sun',()=>{
  for(const [mobile,setting,height] of [[true,'day',10],[false,'late',10],[false,'day',2800],[true,'late',1200]]){
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),water=reflectingPool();
    scene.fog=new THREE.Fog(0,100,2000);
    scene.add(water);
    const draw=lighting(scene,{shadowMap:{},render(){}},water,mobile);
    const sun=scene.children.find(obj=>obj.isDirectionalLight);
    const {shadow}=sun;
    shadow.camera.coordinateSystem=THREE.WebGPUCoordinateSystem;
    const direction=new THREE.Vector3().fromArray(presets[setting].dir).normalize();
    const marker=water.position.clone();
    function project(offset,moving){
      const target=marker.clone();
      target.x+=offset;
      camera.position.copy(target);
      camera.position.y+=height;
      draw(camera,target,setting,true,true,false,true,true,false,moving);
      scene.updateMatrixWorld();
      shadow.updateMatrices(sun);
      shadow.needsUpdate=false;
      assert.ok(sun.position.clone().sub(sun.target.position).normalize().distanceTo(direction)<1e-10);
      const point=marker.clone().applyMatrix4(shadow.matrix);
      return new THREE.Vector2(point.x,point.y).multiply(shadow.mapSize);
    }
    const start=project(0,true);
    assert.deepEqual(project(5.99,true),start);
    for(const point of [project(6.01,true),project(6.19,false)]){
      const shift=point.sub(start);
      assert.ok(shift.length()>1);
      assert.ok(shift.distanceTo(shift.clone().round())<1e-7,`fractional shadow shift ${shift.toArray()}`);
    }
  }
});

test('scanned Reichstag masonry adds a normal node while procedural finish remains available',async()=>{
  const {parliament}=await import('../src/webgpu-reichstag.js');
  const {uniform}=await import('three/tsl');
  const maps={map:new THREE.Texture(),normalMap:new THREE.Texture(),roughnessMap:new THREE.Texture()};
  const stone=parliament(uniform(0),maps);
  assert.ok(stone.normalNode.isNode && stone.roughnessNode.isNode);
  assert.equal(parliament(uniform(0)).normalNode,null);
});

test('sky radiance is shared across frames, switches by light and clears for flat views',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),water=reflectingPool();
  scene.fog=new THREE.Fog(0,100,2000);
  scene.add(water);
  const draw=lighting(scene,{shadowMap:{},render(){}},water,true);
  const render=setting=>draw(camera,new THREE.Vector3(),setting);
  render('day');
  const day=scene.environment;
  assert.equal(day.type,THREE.HalfFloatType);
  assert.equal(day.mapping,THREE.EquirectangularReflectionMapping);
  render('late');
  assert.notEqual(scene.environment,day);
  render('flat');
  assert.equal(scene.environment,null);
  render('day');
  assert.equal(scene.environment,day);
});

test('WebGPU keeps halo billboards visible and restores their source shaders',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),water=reflectingPool();
  scene.fog=new THREE.Fog(0,100,2000);
  const source=new THREE.ShaderMaterial(),halo=new THREE.Mesh(new THREE.PlaneGeometry(),source);
  halo.userData.lampHalo=true;
  scene.add(halo,water);
  const draw=lighting(scene,{shadowMap:{},render(){
    assert.equal(halo.visible,true);
    assert.equal(halo.material.blending,THREE.AdditiveBlending);
    assert.ok(halo.material.positionNode.isNode);
    assert.equal(halo.castShadow,false);
  }},water,true);
  draw(camera,new THREE.Vector3(),'night',true,true,false,true);
  assert.equal(halo.material,source);
});
