import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {night} from '../src/night.js';
import {moonlight,starField,nightCity} from '../src/webgpu-night.js';

test('WebGPU has one low moon direction for the sky, lighting and environment',()=>{
  const dir=new T.Vector3(...moonlight.dir).normalize();
  assert.ok(dir.y>.2 && dir.y<.5 && dir.z<0);
  assert.ok(moonlight.power>night.power && moonlight.power<1);
  assert.notEqual(moonlight,night);
  assert.deepEqual(night.dir,[.6,.9,-.35]);
});

test('the night sky has a sparse stable catalogue with room for filtered star edges',()=>{
  const map=starField(),{data,width,height}=map.image;
  assert.deepEqual(starField().image.data,data);
  assert.equal(map.magFilter,T.NearestFilter);
  assert.equal(map.minFilter,T.NearestFilter);
  assert.equal(map.generateMipmaps,false);
  assert.ok(width===height && width<=128);
  let active=0,bright=0;
  for(let i=0;i<data.length;i+=4){
    if(!data[i+2])continue;
    active++;
    if(data[i+2]>210)bright++;
    for(const k of [i,i+1])assert.ok(data[k]>25 && data[k]<230);
  }
  assert.ok(active>500 && active<2600);
  assert.ok(bright>10 && bright<active*.2);
});

test('night windows reuse their texture and leave comparison highlights intact',()=>{
  const city=nightCity();
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({vertexColors:true}));
  mesh.userData.cityShell=true;
  const first=city(mesh);
  assert.ok(first.isMeshLambertNodeMaterial && first.emissiveNode.isNode);
  assert.equal(first,city(mesh));
  mesh.material.side=T.DoubleSide;
  assert.equal(city(mesh).side,T.DoubleSide);
  assert.notEqual(city(mesh),first);
  mesh.material.vertexColors=false;
  assert.equal(city(mesh),undefined);
  mesh.material.userData.cityRoad=true;
  assert.equal(city(mesh).depthWrite,false);
});
