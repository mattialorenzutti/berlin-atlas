import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector2,Vector3} from 'three';
import {uniform} from 'three/tsl';
import {cloudNoise,cloudDrift} from '../src/cloud-field.js';
import {volumetricClouds} from '../src/webgpu-clouds.js';

function fixture(mobile=false){
  const original={},renders=[];
  let target=original;
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:t=>{target=t},
    render(mesh){
      assert.ok(mesh.material.fragmentNode.isNode);
      assert.equal(target.depthBuffer,false);
      renders.push(target.width);
    }
  };
  const camera=new PerspectiveCamera(50,1.6,.1,20000);
  camera.position.set(200,2,-400);
  const drift=uniform(cloudDrift(new Vector2(),0));
  const sun=uniform(new Vector3(.79,.91,.54).normalize());
  const layer=volumetricClouds(renderer,mobile,cloudNoise(),sun,drift,uniform(0));
  function draw(setting='day',moving=false,time=0){
    layer.update(camera,setting,moving,time);
    assert.equal(renderer.getRenderTarget(),original);
  }
  return {renders,camera,renderer,original,draw,drift};
}

test('one volume serves walking, turning, wind, reflections and resolution changes',()=>{
  const {renders,draw,camera,drift}=fixture();
  draw();
  assert.equal(renders.length,2);
  for(let i=1;i<=80;i++){
    camera.position.x+=.15;
    camera.rotation.y+=.1;
    cloudDrift(drift.value,i/10);
    draw('day',true);
  }
  draw();
  assert.equal(renders.length,2);
  draw('late');
  assert.equal(renders.length,4);
  draw('night');
  draw('night',true);
  draw('flat');
  assert.equal(renders.length,6);
});

test('an overhead map only needs sunlight transmission, even while crossing the city',()=>{
  const {renders,draw,camera}=fixture(true);
  camera.rotation.x=-1.1;
  camera.position.y=1350;
  draw();
  camera.position.x+=2500;
  draw('day',true);
  assert.equal(renders.length,1);
  assert.ok(renders[0]<=256);
  camera.position.y=140;
  camera.rotation.x=-.1;
  draw();
  assert.equal(renders.length,2);
  assert.ok(renders[1]<=1024);
});

test('a long pan refreshes the sky once at rest and preserves the solar projection',()=>{
  const {draw,camera,renders}=fixture();
  draw('day',false,1);
  const [shade,sky]=renders;
  camera.position.x+=850;
  draw('day',true,2);
  assert.deepEqual(renders,[shade,sky]);
  for(const seconds of [3,3.3,3.7,4,0])draw('day',false,seconds);
  assert.deepEqual(renders,[shade,sky,sky]);
  camera.position.x-=4000;
  draw('day',true);
  assert.deepEqual(renders,[shade,sky,sky,sky]);
});

test('a map above the clouds and a night start never march a hidden sky',()=>{
  const {draw,camera,renders}=fixture();
  camera.position.y=4000;
  draw('flat');
  assert.equal(renders.length,0);
  draw('night');
  draw('night');
  assert.equal(renders.length,1);
  draw('day');
  draw('day');
  assert.equal(renders.length,2);
  camera.position.y=200;
  draw('day');
  assert.equal(renders.length,3);
});

test('a failed bake restores the previous render target and can be retried',()=>{
  const {renders,draw,renderer,original}=fixture();
  const render=renderer.render;
  renderer.render=()=>{throw Error('lost')};
  assert.throws(()=>draw(),/lost/);
  assert.equal(renderer.getRenderTarget(),original);
  renderer.render=render;
  draw();
  assert.equal(renders.length,2);
});
