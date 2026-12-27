import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ARCH_DISTANCE} from '../src/alignment.js';
import {stationFront} from '../src/sued-plan.js';
import {districtPoint,districtWings} from '../src/south-district-plan.js';
import {districtBarriers,districtFloor,districtRealm} from '../src/south-district-realm.js';

function floor(px,py,modern){
  const {x,z}=districtPoint(px,py);
  return districtFloor(x,z,modern);
}

test('both district approaches join the station margins and leave the square and ramps clear',()=>{
  for(const modern of [false,true]){
    for(const u of [-168.05,203.05])for(let z=stationFront-192;z<stationFront;z+=1){
      assert.equal(districtFloor(u,z,modern),.5);
    }
    for(const u of [-158,-23.5,0,23.5,158,175.5])for(let z=ARCH_DISTANCE;z<=stationFront;z+=1){
      assert.equal(districtFloor(u,z,modern),null);
    }
    for(const {x,z,w,d} of districtWings)for(const s of [-1,1])for(const t of [-1,1]){
      assert.notEqual(districtFloor(x+s*w*.499,z+t*d*.499,modern),null);
    }
  }
});

test('public routes cross the western quarter and run through the eastern court',()=>{
  for(const modern of [false,true]){
    for(let x=7;x<=308;x+=.5)assert.equal(floor(x,249.5,modern),.437);
    for(let z=178;z<228;z+=.5)assert.equal(floor(469.5,z,modern),.54);
  }
  assert.equal(floor(266,247.4,true),.438);
  assert.equal(floor(266,247.4,false),.437);
  assert.equal(floor(463,190,true),.61);
  assert.equal(floor(463,190,false),.54);
});

test('district fixtures clear walls and the tree switch controls trunk collisions',()=>{
  for(const modern of [false,true]){
    const fixtures=districtBarriers(modern,false),all=districtBarriers(modern,true);
    assert.ok(all.length>fixtures.length);
    assert.deepEqual(all.slice(0,fixtures.length),fixtures);
    for(const {x,z,w,d} of all){
      assert.notEqual(districtFloor(x,z,modern),null);
      assert.ok(districtWings.every(a=>
        Math.abs(a.x-x)>=(a.w+w)/2+.28 || Math.abs(a.z-z)>=(a.d+d)/2+.28));
    }
  }
});

test('rendered surfaces match walking heights and update for year, trees and light',()=>{
  const parent=new T.Group(),camera=new T.PerspectiveCamera();
  const update=districtRealm(parent);
  parent.updateMatrixWorld(true);
  for(const modern of [false,true]){
    const {x,z}=districtPoint(449,200);
    camera.position.set(x,3,z);
    update(modern,'night',false,camera);
    const phase=parent.children[0].children[+modern];
    assert.equal(phase.visible,true);
    assert.equal(parent.children[0].children[Number(!modern)].visible,false);
    assert.equal(phase.getObjectByName('District tree trunks').parent.visible,false);
    assert.ok(phase.getObjectByName('District lantern glass').material.sunlit.emissiveIntensity>0);
    const surface=phase.getObjectByName('District paving, roads and gardens');
    for(const [px,py] of [[266,247.4],[463,190],[300,245.6],[560,232],[443,325]]){
      const {x,z}=districtPoint(px,py);
      const ray=new T.Raycaster(new T.Vector3(x,8,z),new T.Vector3(0,-1,0));
      const first=ray.intersectObject(surface)[0];
      assert.ok(first);
      assert.ok(Math.abs(first.point.y-floor(px,py,modern))<1e-5);
    }
  }
  const crowd=parent.getObjectByName('2026 · station district visitors');
  assert.ok(crowd.visible && crowd.geometry.drawRange.count>0);
  update(false,'day',true,camera);
  assert.equal(crowd.parent.visible,false);
});
