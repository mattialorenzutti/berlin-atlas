import {hallPoint} from '../src/alignment.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,starts,walkerCollision,floorAt} from '../src/walking.js';

test('all walk destinations clear the plan in both years',()=>{
  for(const germania of [true,false])for(const modern of [true,false]){
    const blocked=walkerCollision({germania,modern});
    for(const p of starts(germania,modern)){
      assert.equal(blocked(p.x,p.z),false,p.label);
      assert.ok(Number.isFinite(floorAt(p.x,p.z,germania)));
    }
  }
});

test('stick is relative to heading and diagonal speed is capped',()=>{
  const p={x:0,z:0,yaw:Math.PI/2};
  const clear=()=>false;
  advance(p,0,1,.1,false,clear,false);
  assert.ok(Math.abs(p.x-.32)<1e-6 && Math.abs(p.z)<1e-6);
  advance(p,1,1,10,true,clear,false);
  assert.ok(Math.abs(Math.hypot(p.x-.32,p.z)-.8)<1e-6);
  assert.equal(advance(p,0,0,.1,false,clear,false),false);
});

test('running slides along walls and cannot skip a narrow obstacle',()=>{
  const p={x:0,z:0,yaw:0};
  advance(p,1,1,.1,true,x=>x>.21 && x<.46,false);
  assert.ok(p.x<=.21 && p.z<-.5);
});

test('portico and gallery bases block walking while the bays remain open',()=>{
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern});
    const at=(x,z)=>{
      const p=hallPoint(z,x);
      return blocked(p.x,p.z);
    };
    for(const s of [-1,1]){
      assert.ok(at(s*208,0));
      assert.ok(!at(s*171,0));
      assert.ok(at(s*1.85,164));
      assert.ok(!at(s*4.5,164));
    }
  }
});
