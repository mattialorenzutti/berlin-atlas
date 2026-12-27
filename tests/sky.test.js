import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {atmosphericSky,atmosphericDepth} from '../src/atmosphere.js';
import {cloudNoise} from '../src/cloud-field.js';
import {lighting,presets} from '../src/lighting.js';

test('the sky and its projected shade share one filterable, repeating linear texture',()=>{
  const texture=cloudNoise();
  assert.equal(texture,cloudNoise());
  assert.equal(texture,atmosphericSky(new T.Color()).uniforms.noiseMap.value);
  assert.equal(texture.wrapS,T.RepeatWrapping);
  assert.equal(texture.wrapT,T.RepeatWrapping);
  assert.equal(texture.colorSpace,T.NoColorSpace);
  assert.equal(texture.minFilter,T.LinearMipmapLinearFilter);
  assert.equal(texture.generateMipmaps,true);
  const {data,width,height}=texture.image;
  assert.ok(width===height && width<=512 && data.length===4*width*height);
  // Each channel contains a distinct band. Detect empty layers and seams
  // by comparing wrapped steps with typical steps inside the tile.
  for(let c=0;c<4;c++){
    let edge=0,inside=0,lo=255,hi=0;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const k=(y*width+x)*4+c;
      const dx=Math.abs(data[k]-data[x?k-4:k+4*(width-1)]);
      const dy=Math.abs(data[k]-data[y?k-width*4:k+4*width*(height-1)]);
      if(!x)edge+=dx;
      if(!y)edge+=dy;
      inside+=dx+dy;
      lo=Math.min(lo,data[k]);hi=Math.max(hi,data[k]);
    }
    assert.ok(hi-lo>85);
    assert.ok(edge*width<inside*1.8);
  }
});

test('atmospheric perspective preserves the foreground, steep maps and mobile clip margin',()=>{
  const fog=new T.Fog();
  const sample=depth=>T.MathUtils.smoothstep(depth,fog.near,fog.far);
  atmosphericDepth(fog,30,2,'day',false);
  assert.equal(sample(60),0);
  assert.ok(sample(1000)>.04 && sample(1000)<.10);
  const day=sample(1600);
  atmosphericDepth(fog,30,2,'late',false);
  assert.ok(sample(1600)>day);
  atmosphericDepth(fog,2900,1330,'day',false);
  assert.ok(sample(2900)<.03 && sample(5000)>.15 && sample(5000)<.33);
  atmosphericDepth(fog,2900,2900,'day',false);
  assert.equal(sample(2900),0);
  assert.ok(sample(5000)<.12);
  atmosphericDepth(fog,30,2,'day',true);
  assert.equal(fog.near,420);
  for(const limit of [1460,5100]) {
    fog.far=limit;
    assert.ok(sample(400)===0 && sample(limit)===1);
  }
  for(const d of [30,400,1200,2100,6000,15000,40000]){
    atmosphericDepth(fog,d,d*.5,'night',true);
    assert.ok(fog.far>fog.near && fog.far<19000+d*1.65);
  }
});

test('WebGL keeps the dome at infinity, shares wind with its shadows and bypasses the flat view',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  scene.fog=new T.Fog(0,1000,20000);
  scene.background=new T.Color();
  camera.position.set(0,18000,12000);
  const building=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());
  building.userData.cityShell=true;
  scene.add(building);
  let shader;
  const draw=lighting(scene,{shadowMap:{},render(){
    if(!building.material.isMeshLambertMaterial)return;
    shader={...T.ShaderLib.lambert,uniforms:{}};
    building.material.onBeforeCompile(shader);
  }},[building],false);
  const dome=scene.children.find(m=>m.isMesh && m!==building);
  const clouds=dome.material.uniforms,version=clouds.noiseMap.value.version;
  const run=(setting,time)=>draw(camera,new T.Vector3(),setting,false,true,false,false,true,false,false,1,1,time);
  run('late',0);
  const start=clouds.drift.value.clone();
  assert.equal(dome.frustumCulled,false);
  assert.equal(shader.uniforms.skyField,clouds.noiseMap);
  assert.equal(shader.uniforms.drift,clouds.drift);
  run('day',20);
  assert.ok(start.distanceTo(clouds.drift.value)>.001);
  assert.ok(scene.fog.color.equals(new T.Color(presets.day.horizon)));
  run('day',0);
  assert.ok(start.equals(clouds.drift.value));
  assert.equal(clouds.noiseMap.value.version,version);
  run('flat',0);
  assert.equal(dome.visible,false);
});
