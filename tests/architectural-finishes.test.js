import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {stoneUV,architecturalFinishes} from '../src/architectural-finishes.js';

test('stone courses retain their metric scale across horizontal and vertical faces',()=>{
  const g=new T.BoxGeometry(16,8,24).toNonIndexed();
  stoneUV(g);
  const {uv,position}=g.attributes;
  for(let i=0;i<position.count;i+=3){
    for(let j=i+1;j<i+3;j++){
      const distance=new T.Vector3().fromBufferAttribute(position,i)
        .distanceTo(new T.Vector3().fromBufferAttribute(position,j));
      assert.ok(Math.abs(Math.hypot(uv.getX(i)-uv.getX(j),uv.getY(i)-uv.getY(j))*8-distance)<1e-6);
    }
  }
});

test('weathering changes both light modes while retaining texture maps',()=>{
  const finishes=architecturalFinishes();
  const {stone,metal}=finishes;
  assert.notEqual(stone.map,metal.map);
  assert.ok(stone.sunlit.normalMap && stone.sunlit.roughnessMap);
  finishes.update(1942);
  const tint=metal.color.clone(),map=metal.map;
  finishes.update(2026);
  assert.ok(!metal.color.equals(tint));
  assert.equal(metal.map,map);
  for(const m of [stone,metal]){
    assert.equal(m.sunlit.map,m.map);
    assert.ok(m.sunlit.color.equals(m.color));
  }
});
