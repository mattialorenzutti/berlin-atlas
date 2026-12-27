import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {avenueRiders,riderPose} from '../src/avenue-riders.js';
import {stops} from '../src/prachtallee-plan.js';

test('passengers meet the bus on the island side and exchange at distinct doors',()=>{
  for(const side of [-1,1]){
    const z=stops[0];
    const sample=(role,elapsed)=>riderPose(role,side,z,elapsed);
    assert.equal(sample('alighting',.3),null);
    assert.equal(sample('boarding',3.7),null);
    for(const [role,elapsed,door] of [['boarding',2.95,4.68],['alighting',.8,-.48]]){
      const pose=sample(role,elapsed);
      assert.ok(Math.abs(side*pose.x-26.505)<.16);
      assert.ok(Math.abs(pose.z-(z-side*door))<.17);
      assert.ok(pose.walking);
    }
    for(let elapsed=0;elapsed<6;elapsed+=.02)for(const role of ['boarding','alighting','waiting']){
      const pose=sample(role,elapsed);
      if(pose)assert.ok(side*pose.x>=26 && side*pose.x<=27.98);
    }
    const arriving=sample('alighting',5.99);
    const waiting=sample('boarding',-1);
    assert.ok(Math.abs(arriving.x-waiting.x)<1e-8 && Math.abs(arriving.z-waiting.z)<1e-8);
    assert.equal(arriving.walking,false);
  }
});

test('all platforms have instanced passengers and distant batches are culled',()=>{
  const root=new T.Group();
  const update=avenueRiders(root);
  const group=root.children[0];
  const [body,limbs]=group.children;
  const eye=new T.Vector3();
  for(const side of [-1,1])for(const z of stops){
    eye.set(side*28,2,z);
    update(eye,[],0);
    assert.ok(group.children.every(mesh=>mesh.isInstancedMesh && mesh.visible));
    const waiting=limbs.count;
    update(eye,[{side,z,elapsed:1}],1);
    assert.ok(limbs.count>waiting);
    update(eye,[],7);
    assert.equal(limbs.count,waiting);
    assert.ok(body.count<=body.instanceMatrix.count);
  }
  update(new T.Vector3(0,1000,0),[],8);
  assert.ok(group.children.every(mesh=>!mesh.visible && mesh.count===0));
});
