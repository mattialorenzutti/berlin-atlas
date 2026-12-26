import test from 'node:test';
import assert from 'node:assert/strict';
import {ShapeUtils,Vector2} from 'three';
import {pointOnAxis,conflicts,ARCH_DISTANCE,RUNDER_PLATZ} from '../src/scenario.js';
import {walkerCollision,floorAt} from '../src/walking.js';
import {boulevardBlocks,bx,bz,eastAxes,circle} from '../src/boulevard-plan.js';

test('February registration preserves both anchors, axial walks and courtyard areas',()=>{
  assert.equal(bz(74),RUNDER_PLATZ.z);
  assert.equal(bz(1000),ARCH_DISTANCE);
  assert.equal(new Set(boulevardBlocks.map(p=>p.name)).size,34);
  assert.equal(boulevardBlocks.flatMap(p=>p.holes).length,78);
  for(const {name,outer,holes} of boulevardBlocks){
    assert.ok(outer.every(([x])=>Math.abs(x)>92),name);
    const rings=[outer,...holes].map(r=>r.map(p=>new Vector2(...p)));
    const area=r=>Math.abs(ShapeUtils.area(r));
    const expected=area(rings[0])-rings.slice(1).reduce((s,r)=>s+area(r),0);
    const pts=rings.flat(),triangles=ShapeUtils.triangulateShape(rings[0],rings.slice(1));
    const actual=triangles.reduce((s,t)=>s+area(t.map(i=>pts[i])),0);
    assert.ok(expected>0 && Math.abs(actual-expected)<1e-5,name);
  }
});

for(const modern of [false,true])test('clear transverse routes with ground and city mask '+(modern?2026:1942),()=>{
  const blocked=walkerCollision({germania:true,modern});
  for(const [l,r,v] of [...eastAxes.map(z=>[93,bx(463),z]),[bx(111),-93,circle.z],[93,bx(521),circle.z]]){
    for(let u=l;u<r;u+=4){
      const {x,z}=pointOnAxis(v,u);
      assert.ok(conflicts(x,z,1,1),[u,v].join());
      assert.ok(!blocked(x,z),[u,v].join());
      assert.equal(floorAt(x,z,true,modern),.46);
    }
  }
});
