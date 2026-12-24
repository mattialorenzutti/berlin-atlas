import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {sources,bakeLampLight,lampBounds} from '../src/lamp-shadows.js';
import {lamps} from '../src/promenade.js';
import {columns} from '../src/berlin-columns.js';

function sample(map,x,z){
  const {width,data}=map.image;
  const scale=width/lampBounds.z;
  return data[Math.floor((z-lampBounds.y)*scale)*width+Math.floor((x-lampBounds.x)*scale)];
}

test('each source casts its own shadow and a second lamp can fill it',()=>{
  const root=new THREE.Group();
  const box=new THREE.InstancedMesh(new THREE.BoxGeometry(1,2,1),new THREE.MeshBasicMaterial(),1);
  box.setMatrixAt(0,new THREE.Matrix4().makeTranslation(3,1.5,270));
  box.userData.lampCaster=true;
  root.add(box);
  const a={x:0,z:270,y:6.5,floor:.5,dx:0,dz:0,width:6,power:.75};
  const b={...a,x:8};
  for(const compact of [true,false]){
    const first=bakeLampLight(root,compact,[a]);
    const second=bakeLampLight(root,compact,[b]);
    const both=bakeLampLight(root,compact,[a,b]);
    assert.ok(sample(first,4,270)<sample(first,-4,270)*.15);
    assert.ok(sample(second,4,270)>65);
    assert.equal(sample(both,4,270),sample(first,4,270)+sample(second,4,270));
    assert.equal(first.format,THREE.RedFormat);
    assert.ok(first.image.data.length<(compact?2200000:5000000));
  }
});

test('the static lighting map covers the walks, original lanterns and market',()=>{
  assert.equal(sources.length,columns.length+lamps.length+14);
  const map=bakeLampLight(new THREE.Group(),true);
  for(const {x,z} of sources)assert.ok(sample(map,x,z)>75);
  assert.equal(sample(map,0,275),0);
});
