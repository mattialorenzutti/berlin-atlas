import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lightPass} from '../src/atmosphere.js';
import {ambientOcclusion} from '../src/occlusion.js';
import {colorGrade,contactRange} from '../src/post-processing.js';

test('the light presets reuse one grading uniform and keep dark scenes gentle',()=>{
  const grade=new T.Vector3();
  const sample=setting=>{
    assert.equal(colorGrade(grade,setting),grade);
    assert.ok(grade.toArray().every(n=>Number.isFinite(n) && n>=0 && n<=1));
    return grade.clone();
  };
  const day=sample('day'),late=sample('late'),night=sample('night');
  assert.ok(day.y>late.y && day.x>night.x && late.x>night.x);
  assert.ok(night.z<day.z);
  assert.ok(sample('day').equals(day));
});

test('the contact footprint grows from stone joints to courtyards without recompiling the sampler',()=>{
  const contact={radius:{},thickness:{},samples:{value:16}};
  let radius=0,thickness=0;
  for(const distance of [0,30,60,120,400,800,1250,2500,3500,14000]){
    contactRange(contact,distance);
    const r=contact.radius.value,t=contact.thickness.value;
    assert.ok(r>=radius && t>=thickness && r>t && t>0);
    if(distance<=60)assert.ok(r<=2.5 && t<=1);
    if(distance>=2500)assert.ok(r>=10 && r<=16 && t>=4 && t<=9);
    assert.equal(contact.samples.value,16);
    radius=r;
    thickness=t;
  }
  contactRange(contact,30);
  assert.ok(contact.radius.value<2.5);
});

test('the WebGL composite grades in place and filters motion with the actual scene pixel size',()=>{
  for(const motion of [false,true]){
    let buffer,last,calls=0;
    const renderer={capabilities:{maxSamples:4},shadowMap:{},getDrawingBufferSize:v=>v.set(1200,810),
      getRenderTarget:()=>buffer,setRenderTarget:t=>buffer=t,
      render(object){
        calls++;
        if(!buffer)last=object.material;
      }};
    const pass=lightPass(renderer,new T.DirectionalLight(),false,false,motion);
    const camera=new T.PerspectiveCamera();
    for(const preset of ['day','night','late']){
      calls=0;
      pass.render(new T.Scene(),camera,preset,false,motion?.75:1);
      assert.equal(calls,motion?2:5);
      assert.ok(last.uniforms.grade.value.equals(colorGrade(new T.Vector3(),preset)));
      if(motion){
        assert.equal(last.uniforms.pixel.value.x,1/900);
        assert.equal(last.uniforms.pixel.value.y,1/608);
        assert.equal(last.defines.MOTION,1);
      }
    }
    pass.dispose();
  }
});

test('the WebGL depth spiral follows motion and skips cutout foliage',()=>{
  const ao=ambientOcclusion();
  function build(alphaTest){
    const material=new T.MeshLambertMaterial({alphaTest});
    ao.prepare(material);
    const shader={uniforms:{},fragmentShader:T.ShaderLib.lambert.fragmentShader};
    material.onBeforeCompile(shader);
    return shader.uniforms;
  }
  assert.equal(build(.34).atlasDepth,undefined);
  const uniforms=build(0);
  const renderer={shadowMap:{},getDrawingBufferSize:v=>v.set(100,100),getRenderTarget:()=>null,setRenderTarget(){},render(){}};
  for(const moving of [true,false,true]){
    ao.capture(renderer,new T.Scene(),new T.PerspectiveCamera(),[],1,moving);
    assert.equal(uniforms.atlasMoving.value,moving);
  }
});
