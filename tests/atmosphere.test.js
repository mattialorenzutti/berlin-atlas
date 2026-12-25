import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/lighting.js';
import {lanternFinial} from '../src/historical-view.js';
import {motionPose} from '../src/first-person.js';
import {motion,trial,gpuTimer} from '../src/paving-test.js';

const modes=['bloom','rays'];

test('the motion trial repeats camera poses and reports warm-up-free FPS and P95 in UI order',()=>{
  const next=trial(modes,1,motion);
  let time=0;
  const origin=Object.freeze({x:0,z:0,yaw:0,pitch:0}),paths=[];
  for(const i of [1,0]){
    const path=[];
    for(let n=0;n<motion.warmup+motion.intervals;n++){
      const {mode,progress}=next(time);
      assert.equal(mode,modes[i]);
      path.push(motionPose(origin,progress,()=>false,false,false));
      time+=n<motion.warmup?200:i?20:10;
    }
    assert.deepEqual(path[0],origin);
    assert.deepEqual(path.at(-1),origin);
    assert.ok(path[72].x>3.1);
    paths.push(path);
  }
  assert.deepEqual(paths[0],paths[1]);
  const {mode,rates,p95}=next(time);
  assert.equal(mode,undefined);
  assert.deepEqual(rates,[100,50]);
  assert.deepEqual(p95,[10,20]);
});

test('the test camera respects obstacles without changing the starting view',()=>{
  const origin=Object.freeze({x:0,z:0,yaw:0,pitch:0});
  const pose=motionPose(origin,.5,x=>x>=1,false,false);
  assert.ok(pose.x>0 && pose.x<1);
  assert.deepEqual(motionPose(origin,1,()=>true,false,false),origin);
});

test('GPU timing ignores warm-up and drops disjoint or unavailable measurements',()=>{
  assert.equal(gpuTimer({getExtension:()=>null}),undefined);
  let frame=0,deleted=0,disjoint=false;
  const gl={
    getExtension:()=>({}),createQuery:()=>({frame}),beginQuery(){},endQuery(){},
    QUERY_RESULT_AVAILABLE:1,
    getQueryParameter:(query,param)=>param===1?query.frame<90:(Math.floor(query.frame/48)+1)*1e6,
    getParameter:()=>disjoint,deleteQuery(){deleted++}
  };
  const timer=gpuTimer(gl);
  for(;frame<96;frame++){
    timer.begin(modes[Math.floor(frame/48)]);
    timer.end();
  }
  assert.deepEqual(timer.read(modes),[1,2]);
  disjoint=true;
  assert.equal(timer.read(modes),undefined);
  timer.dispose();
  assert.equal(deleted,20);
});

test('lit views include sky, rays and bloom by default, with a depth-free comparison and a flat bypass',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(scene.background,80,300);
  const view=new THREE.PerspectiveCamera(60,1,.3,19000);
  const initial={},draws=[];
  let target=initial;
  const renderer={
    isWebGLRenderer:true,capabilities:{maxSamples:4},shadowMap:{},
    getDrawingBufferSize:v=>v.set(1200,810),
    getRenderTarget:()=>target,setRenderTarget:t=>target=t,
    render(object){
      if(object===scene){
        scene.children.find(o=>o.isSunLight).shadow.map={depthTexture:{}};
        if(target!==initial)assert.equal(Boolean(target.depthTexture),expectDepth);
      }
      if(target===initial && object!==scene)lastPrint=object.material.uniforms.printLook.value;
      draws.push(target===initial?'screen':target.width);
    }
  };
  const render=lighting(scene,renderer,[],false);
  const sky=scene.children.find(o=>o.isMesh),original=sky.material;
  let expectDepth,lastPrint;
  function run(setting,rays,expected,print=false){
    expectDepth=rays!==false;
    render(view,new THREE.Vector3(),setting,false,true,false,false,rays,print);
    assert.deepEqual(draws.splice(0),expected);
    assert.equal(target,initial);
    assert.equal(sky.material,original);
  }
  const normal=[1200,600,300,300,300,'screen'];
  run('late',undefined,normal);
  assert.equal(original.uniforms.evening.value,1);
  run('late',true,normal,true);
  assert.equal(lastPrint,true);
  run('night',false,[1200,300,300,300,'screen']);
  assert.equal(lastPrint,false);
  run('night',undefined,normal);
  assert.equal(original.uniforms.dark.value,1);
  run('day',undefined,normal);
  run('flat',undefined,['screen']);
  assert.equal(sky.visible,false);
});

test('the optional historical sculpture sits above the architectural envelope',()=>{
  const crown=lanternFinial();
  assert.equal(crown.visible,false);
  const box=new THREE.Box3().setFromObject(crown);
  assert.ok(Math.abs(box.min.y-289)<1e-6);
  assert.ok(box.max.y>300);
  assert.ok(crown.geometry.attributes.position.array.every(Number.isFinite));
});

test('mobile motion reuses nearby shadows and restores full lighting on stop',()=>{
  const scene=new THREE.Scene();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,80,300);
  const camera=new THREE.PerspectiveCamera(60,1,.3,19000);
  const draws=[],post=[];
  let target=null;
  const renderer={
    isWebGLRenderer:true,capabilities:{maxSamples:4},shadowMap:{},
    getDrawingBufferSize:v=>v.set(800,1200),
    getRenderTarget:()=>target,setRenderTarget:t=>target=t,
    render(object){
      if(object!==scene){
        post.push(target?.width??'screen');
        return;
      }
      draws.push([target.width,target.samples,sun.shadow.needsUpdate]);
      sun.shadow.map={depthTexture:{}};
      sun.shadow.needsUpdate=false;
    }
  };
  const render=lighting(scene,renderer,[],true);
  const sun=scene.children.find(o=>o.isSunLight);
  const frame=(moving,scale)=>render(camera,new THREE.Vector3(),'day',true,true,false,false,true,false,moving,scale);
  frame(true);
  camera.position.x+=.25;
  frame(true,.9);
  camera.position.x+=3;
  frame(true);
  camera.position.x+=.1;
  assert.deepEqual(post,['screen','screen','screen']);
  frame(false);
  assert.deepEqual(post.slice(-4),[200,200,200,'screen']);
  // Settling restores both the depth prepass and multisampled scene.
  assert.deepEqual(draws,[[600,0,true],[720,0,false],[600,0,true],[800,0,true],[800,2,false]]);
});
