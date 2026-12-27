import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {boxInstances} from '../src/city-overview.js';
import {landscapeMaterial,landscapePalette} from '../src/geography.js';
import {lighting as webgl} from '../src/lighting.js';
import {lighting as webgpu} from '../src/webgpu.js';
import {reflectingPool} from '../src/reflecting-pool.js';
import {lightSampling} from '../src/webgpu-effects.js';

test('Walk reuses WebGPU shadows while looking around but recentres them after a step outside the margin',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(),target=new T.Vector3();
  scene.background=new T.Color();
  scene.fog=new T.Fog(0,100,9000);
  const renderer={shadowMap:{},render(){}};
  const draw=webgpu(scene,renderer,reflectingPool(),false);
  const sun=scene.children.find(o=>o.isDirectionalLight||o.isSunLight);
  function look(x,walking=true){
    target.copy(camera.position);
    target.x+=x;
    sun.shadow.needsUpdate=false;
    draw(camera,target,'day',true,true,false,false,true,false,true,1,1,0,walking);
    return sun.shadow.needsUpdate;
  }
  camera.position.set(-1466,2.1,1300);
  assert.equal(look(30),true);
  assert.equal(look(-30),false);
  camera.position.z+=7;
  assert.equal(look(-30),true);
  assert.equal(look(-30,false),true);
  assert.equal(look(30,false),true);
});

test('large WebGPU buffers cap effect pixels without changing targets during a gesture',()=>{
  const contact={},volume={raymarchSteps:{}};
  const sample=(width,height,mobile,moving)=>{
    lightSampling(contact,volume,width,height,mobile,moving);
    return [contact.resolutionScale,volume.resolutionScale,volume.raymarchSteps.value];
  };
  assert.deepEqual(sample(1920,1080,false,false),[.75,.4,32]);
  assert.deepEqual(sample(850,1600,true,false),[.5,.25,18]);
  assert.deepEqual(sample(850,1600,true,true),[.5,.25,18]);
  const [ao,shafts]=sample(3840,2160,false,true);
  assert.equal(ao,.5);
  assert.ok(Math.abs(3840*2160*shafts**2-640000)<1);
  assert.equal(volume.raymarchSteps.value,18);
  assert.deepEqual(sample(3840,2160,false,false),[ao,shafts,32]);
  assert.deepEqual(sample(1920,1080,false,true),[.75,.4,18]);
});

for(const [name,lighting] of [['WebGPU',webgpu],['WebGL',webgl]]){
  test(name+' uses the sun for city walls without recolouring windows or conflict overlays',()=>{
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(),target=new T.Vector3();
    scene.background=new T.Color();
    scene.fog=new T.Fog(0,100,9000);
    const ink=new T.MeshBasicMaterial({vertexColors:true});
    const walls=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    const coral=new T.MeshBasicMaterial({color:0xff644d,side:T.DoubleSide});
    const boxes=boxInstances(new T.BoxGeometry(),ink,[10,0,8,6,12]);
    const shell=new T.Mesh(new T.BufferGeometry(),walls);
    shell.userData.cityShell=true;
    const glazing=new T.Mesh(new T.BoxGeometry(),walls);
    const ground=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x19191b,depthWrite:false}));
    ground.userData.cityGround=true;
    const road=new T.Mesh(new T.BufferGeometry(),landscapeMaterial('roads'));
    const park=new T.Mesh(new T.BufferGeometry(),landscapeMaterial('green'));
    const roots=[boxes,shell,glazing,ground,road,park];
    scene.add(...roots);
    let frame;
    const renderer={shadowMap:{},render(){
      const sun=scene.children.find(o=>o.isDirectionalLight||o.isSunLight);
      const sky=scene.children.find(o=>o.isHemisphereLight);
      frame={power:sun.intensity,fill:sky.intensity,bias:sun.shadow.normalBias,
        materials:roots.map(m=>m.material)};
    }};
    const draw=lighting(scene,renderer,lighting===webgpu?reflectingPool():roots,false);
    function sample(setting,distance){
      camera.position.set(0,distance,0);
      const original=roots.map(m=>m.material);
      draw(camera,target,setting,false);
      roots.forEach((m,i)=>assert.equal(m.material,original[i]));
      return frame;
    }
    const day=sample('day',2800);
    const [overview,detail,windows,litGround]=day.materials;
    assert.equal(overview.vertexColors,false);
    assert.equal(detail.vertexColors,false);
    assert.equal(detail.side,T.DoubleSide);
    assert.equal(overview.side,T.FrontSide);
    assert.ok(detail.color.equals(overview.color));
    assert.ok(detail.color.r>.20 && detail.color.r<.36);
    if(name==='WebGPU'){
      assert.ok(detail.colorNode?.isNode && overview.colorNode?.isNode);
    }else{
      const shader={...T.ShaderLib.lambert,uniforms:{}};
      detail.onBeforeCompile(shader,renderer);
      assert.match(shader.vertexShader,/vCityShade =/);
      assert.match(shader.fragmentShader,/diffuseColor.rgb \*= vCityShade/);
    }
    assert.equal(windows.vertexColors,true);
    assert.equal(litGround.depthWrite,false);
    assert.ok(litGround.color.r>ground.material.color.r);
    assert.ok(litGround.map.generateMipmaps);
    assert.equal(litGround.map.colorSpace,T.SRGBColorSpace);
    assert.equal(day.materials[4].depthWrite,false);
    assert.equal(day.materials[4].side,T.DoubleSide);
    assert.ok(day.materials[4].color.r<road.material.color.r);
    const turf=day.materials[5];
    assert.equal(turf.depthWrite,false);
    assert.equal(turf.side,T.DoubleSide);
    assert.equal(turf.flatShading,true);
    if(name==='WebGPU')assert.ok(turf.colorNode?.isNode);
    else{
      assert.deepEqual(turf.map.repeat.toArray(),[1/128,1/128]);
      const shader={...T.ShaderLib.lambert,uniforms:{}};
      turf.onBeforeCompile(shader,renderer);
      assert.match(shader.vertexShader,/position\.x,-position\.z/);
    }
    const close=sample('day',30);
    assert.ok(close.bias>0 && close.bias<.08);
    assert.ok(day.bias>1 && day.bias<2.6);
    assert.equal(sample('day',2800).bias,day.bias);
    assert.equal(close.materials[1],detail);
    assert.equal(close.materials[3],litGround);
    assert.equal(close.materials[5],turf);
    assert.ok(close.power/close.fill>2.65 && close.power/close.fill<3.8);
    const late=sample('late',30);
    assert.equal(late.materials[0],overview);
    assert.ok(late.power/late.fill>3 && late.power/late.fill<4.1);
    const night=sample('night',30);
    assert.equal(night.materials[0].vertexColors,true);
    assert.ok(night.materials[3].color.equals(ground.material.color));
    assert.ok(night.power<.25 && night.fill>.4);
    const flat=sample('flat',2800);
    assert.equal(flat.materials[0],ink);
    assert.equal(flat.materials[1],walls);
    assert.equal(flat.materials[4].color.getHex(),landscapePalette.roads);
    assert.equal(flat.materials[5].color.getHex(),landscapePalette.green);
    assert.equal(flat.materials[5].map,null);
    shell.material=coral;
    assert.equal(sample('day',2800).materials[1].color.getHex(),0xff644d);
  });
}
