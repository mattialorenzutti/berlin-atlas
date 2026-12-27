import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting,renderRatio,avenueHorizon} from '../src/lighting.js';
import {pointOnAxis,ARCH_DISTANCE} from '../src/alignment.js';

test('local lighting caches static shadows and restores the original view',()=>{
  const scene=new THREE.Scene();
  const original=scene.background=new THREE.Color('#121214');
  scene.fog=new THREE.Fog(original,100,5000);
  const object=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  const base=object.material;
  scene.add(object);
  const frames=[];
  const renderer={shadowMap:{},render(){
    const sun=scene.children.find(o=>o.isSunLight);
    frames.push([sun.visible,sun.shadow.needsUpdate,object.material.isMeshLambertMaterial===true]);
    sun.shadow.needsUpdate=false;
  }};
  const render=lighting(scene,renderer,[object],true);
  const {x,z}=pointOnAxis(282,-220);
  const target=new THREE.Vector3(x,2,z);
  const camera=new THREE.PerspectiveCamera();
  camera.position.copy(target).addScalar(20);
  render(camera,target,'day');
  render(camera,target,'day');
  camera.position.x+=2;
  render(camera,target,'day');
  render(camera,target,'late');
  object.geometry=new THREE.BoxGeometry(2,2,2);
  render(camera,target,'late');
  render(camera,target,'flat');
  assert.deepEqual(frames,[[true,true,true],[true,false,true],[true,true,true],[true,true,true],[true,true,true],[false,false,false]]);
  assert.equal(object.material,base);
  assert.equal(object.castShadow,false);
  assert.equal(renderer.shadowMap.enabled,false);
  assert.equal(scene.background,original);
  assert.ok(scene.fog.color.equals(original));
});

test('AO follows the camera across districts and leaves the camera and shadow pass intact',()=>{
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
  camera.position.y=2800;
  render(camera,target,'day',true);
  camera.position.y=5200;
  render(camera,target,'day',true);
  camera.position.y=10;
  target.z+=1200;
  camera.position.z+=1200;
  render(camera,target,'late',true);
  assert.deepEqual(passes,['depth','color','color','color','depth','color','depth','color','color','depth','color']);
});

test('daylight tracks streamed tiles, hidden scenario groups and changing instance counts',()=>{
  const scene=new THREE.Scene(),tiles=new THREE.Group();
  scene.add(tiles);
  scene.background=new THREE.Color('#121214');
  scene.fog=new THREE.Fog(scene.background,100,5000);
  const camera=new THREE.PerspectiveCamera();
  const target=new THREE.Vector3(3400,0,-2700);
  camera.position.copy(target).addScalar(60);
  const frames=[];
  const original=new THREE.MeshBasicMaterial({color:'#ff644d',side:THREE.DoubleSide});
  const lateTile=new THREE.InstancedMesh(new THREE.BoxGeometry(),original,5);
  const renderer={shadowMap:{},render(){
    const sun=scene.children.find(o=>o.isSunLight);
    assert.equal(sun.shadow.getViewportCount(),2);
    frames.push([lateTile.material!==original,sun.shadow.needsUpdate]);
    assert.equal(lateTile.material.color.getHex(),0xff644d);
    assert.equal(lateTile.material.side,THREE.DoubleSide);
    sun.shadow.needsUpdate=false;
  }};
  const render=lighting(scene,renderer,[tiles],false);
  const draw=()=>render(camera,target,'day');
  draw();
  tiles.add(lateTile);
  draw();
  draw();
  lateTile.count=2;
  draw();
  tiles.visible=false;
  draw();
  tiles.remove(lateTile);
  tiles.visible=true;
  draw();
  assert.deepEqual(frames,[[false,true],[true,true],[true,false],[true,true],[false,true],[false,false]]);
});

test('plaza shadows and reflected skylight follow the preset and reuse the probe',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,50,8000);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  const finish=mesh.material.sunlit=new THREE.MeshStandardMaterial();
  scene.add(mesh);
  const camera=new THREE.PerspectiveCamera(),centre=pointOnAxis(250);
  const target=new THREE.Vector3(centre.x,4,centre.z);
  camera.position.copy(target).addScalar(30);
  const renderer={shadowMap:{},extensions:{has:()=>true},render(){}};
  const draw=lighting(scene,renderer,[mesh],true);
  const sun=scene.children.find(o=>o.isSunLight);
  draw(camera,target,'day',false,true);
  const day=finish.envMap;
  assert.equal(day.mapping,THREE.EquirectangularReflectionMapping);
  assert.equal(day.type,THREE.HalfFloatType);
  assert.equal(day.image.width,256);
  assert.ok(finish.envMapIntensity>0);
  assert.ok(sun.shadow.normalBias<.13);
  assert.ok(sun.position.z>0);
  const direction=sun.position.clone();
  draw(camera,target,'late',false,true);
  assert.notEqual(finish.envMap,day);
  assert.ok(sun.position.x<0);
  draw(camera,target,'day',false,true);
  assert.equal(finish.envMap,day);
  target.x+=2000;
  camera.position.x+=2000;
  draw(camera,target,'day',false,true);
  assert.equal(finish.envMapIntensity,0);
  finish.userData.asphalt=true;
  draw(camera,target,'day',false,true);
  assert.equal(finish.envMap,day);
  assert.ok(finish.envMapIntensity>0 && finish.envMapIntensity<.2);
  assert.ok(sun.position.equals(direction));
});

test('a stationary breeze keeps the depth buffer and excludes leaf cutouts from opaque AO',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,50,8000);
  const leaves=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial());
  leaves.material.sunlit=new THREE.MeshStandardMaterial({alphaTest:.42});
  const trunk=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  scene.add(trunk,leaves);
  const camera=new THREE.PerspectiveCamera();
  camera.position.set(0,3,20);
  const target=new THREE.Vector3();
  const calls=[];
  let buffer=null;
  const renderer={shadowMap:{},getDrawingBufferSize:v=>v.set(600,400),
    getRenderTarget:()=>buffer,setRenderTarget:b=>buffer=b,render(){
      if(buffer){
        assert.equal(camera.layers.test(leaves.layers),false);
        assert.equal(camera.layers.test(trunk.layers),true);
      }
      calls.push(buffer?'depth':'colour');
    }};
  const draw=lighting(scene,renderer,[trunk,leaves],false);
  draw(camera,target,'day',true,true);
  draw(camera,target,'day',true,true,true);
  assert.deepEqual(calls,['depth','colour','colour']);
  assert.equal(leaves.layers.mask,1);
  assert.equal(trunk.layers.mask,1);
});

test('night lighting follows the civic year and resets when switching to daylight',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,50,8000);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  const finish=mesh.material.sunlit=new THREE.MeshStandardMaterial();
  finish.userData.nightKind='hallGlass';
  scene.add(mesh);
  const camera=new THREE.PerspectiveCamera(),target=new THREE.Vector3(-1445,0,-235);
  camera.position.copy(target).addScalar(100);
  const renderer={shadowMap:{},render(){}};
  const draw=lighting(scene,renderer,[mesh],true);
  draw(camera,target,'night',false,true,false,true);
  const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  finish.onBeforeCompile(shader,renderer);
  const state=shader.uniforms.atlasNight;
  assert.equal(state.value,2);
  assert.match(shader.fragmentShader,/float band=pos.y/);
  assert.equal(scene.background.getHex(),0x344361);
  draw(camera,target,'night',false,true,false,false);
  assert.equal(state.value,1);
  draw(camera,target,'day',false,true,false,true);
  assert.equal(state.value,0);
  assert.notEqual(scene.background.getHex(),0x344361);
});

test('zoom keeps the sun fixed with two cascades and a smaller mobile atlas',()=>{
  for(const compact of [true,false]){
    const scene=new THREE.Scene();
    scene.background=new THREE.Color();
    scene.fog=new THREE.Fog(0,50,8000);
    const camera=new THREE.PerspectiveCamera(45,1,2,20000);
    const {x,z}=pointOnAxis(226);
    const target=new THREE.Vector3(x,0,z);
    const draw=lighting(scene,{shadowMap:{},render(){}},[],compact);
    const sun=scene.children.find(o=>o.isSunLight);
    assert.equal(sun.shadow.getViewportCount(),2);
    assert.equal(sun.shadow.mapSize.x,compact ? 1024 : 3072);
    for(const preset of ['day','late','night']){
      let direction;
      for(const distance of [30,95,235,480,900,1250,1600,2400]){
        camera.position.copy(target).addScaledVector(new THREE.Vector3(0,.6,.8),distance);
        camera.lookAt(target);
        camera.updateMatrixWorld();
        draw(camera,target,preset,false,true);
        direction??=sun.position.clone();
        assert.ok(sun.position.equals(direction));
        sun.updateMatrixWorld();
        sun.shadow.updateMatrices(sun,camera);
        assert.ok(sun.shadow.getCamera(0).right<sun.shadow.getCamera(1).right);
        assert.ok(sun.shadow.camera.far>distance);
      }
    }
  }
});

test('supersampling respects the drawing budget and texture limit',()=>{
  assert.equal(renderRatio(1920,1080,1,false,8192),1.5);
  assert.equal(renderRatio(1920,1080,2,false,8192),2);
  assert.equal(renderRatio(3840,2160,2,false,8192),1);
  assert.equal(renderRatio(390,844,3,true,4096),2);
  const portrait=renderRatio(402,874,3,true,4096);
  assert.equal(portrait,renderRatio(874,402,3,true,4096));
  assert.ok(portrait>1.99 && portrait**2*402*874<=1400001);
  assert.ok(renderRatio(1200,1200,3,true,4096)**2*1200*1200<=1400001);
  assert.equal(renderRatio(4096,240,2,false,4096),1);
});

test('the two shadow tiles fit even if the GPU restricts texture width',()=>{
  const scene=new THREE.Scene();
  lighting(scene,{shadowMap:{},capabilities:{maxTextureSize:4096}},[],false);
  assert.equal(scene.children.find(o=>o.isSunLight).shadow.mapSize.x,2048);
});

test('the mobile avenue view keeps the real arch beyond the tile range visible through haze',()=>{
  const at=(distance,offset=0)=>({...pointOnAxis(distance,offset),y:2});
  const far=1510;
  for(const z of [526,980,1530,2400]){
    const limit=avenueHorizon(at(z),at(z+30),far);
    assert.ok(limit-50>ARCH_DISTANCE-z+60);
    assert.equal(avenueHorizon(at(z),at(z-30),far),far);
    assert.equal(avenueHorizon(at(z),at(z,30),far),far);
  }
  assert.equal(avenueHorizon(at(526,200),at(556,200),far),far);
  assert.equal(avenueHorizon(at(3900),at(3930),far),far);
  assert.equal(avenueHorizon(at(526),at(526),far),far);
});
