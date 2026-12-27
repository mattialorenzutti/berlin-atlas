import {test} from 'node:test';
import assert from 'node:assert/strict';
import {northPoint,headTowers,police,navy,townHall} from '../src/north-plan.js';
import {stops,treeSites} from '../src/basin-paths.js';
import {floorAt,walkerCollision,starts} from '../src/walking.js';

for(const modern of [false,true])test('Basin access and waterline '+(modern?2026:1942),()=>{
  const blocked=walkerCollision({germania:true,modern,trees:true});
  const visit=(a,b)=>{
    const {x,z}=northPoint(a,b);
    return blocked(x,z);
  };
  const level=(a,b)=>{
    const {x,z}=northPoint(a,b);
    return floorAt(x,z,true,modern);
  };
  const points=starts(true,modern).filter(p=>/Becken|Rathaus/.test(p.label));
  assert.equal(points.length,modern?4:3);
  for(const {x,z,label} of points){
    assert.equal(blocked(x,z),false,label);
    assert.ok(floorAt(x,z,true,modern)>=2,label);
  }
  for(const {x,z} of headTowers)assert.ok(visit(x,z));
  for(const side of [-1,1]){
    for(const stop of stops){
      for(let i=165;i<200;i++)assert.equal(visit(side*i,stop),!modern);
      assert.ok(visit(160*side,stop));
      if(modern)assert.equal(level(175*side,stop),2.04);
    }
    for(let i=0;i<5;i++)assert.equal(level(side*(201+3*i),-505),.53+.32*i);
    for(let z=-1199;z<0;z+=3)assert.equal(visit(225*side,z),false);
  }
  assert.equal(visit(...treeSites[0]),modern);
  assert.ok(level(0,-1246)<2 && level(0,-1246)>.375);
});

test('Civic and police fronts share the west bank with navy opposite',()=>{
  assert.ok(police.z>townHall.z && police.x<0 && townHall.x<0 && navy.x>0);
});
