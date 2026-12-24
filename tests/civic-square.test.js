import test from 'node:test';
import assert from 'node:assert/strict';
import {civicSquare,groves,lawns} from '../src/civic-square.js';
import {square} from '../src/square.js';
import {river} from '../src/north-plan.js';
import {pointOnAxis} from '../src/alignment.js';

test('civic gardens preserve the two pedestrian axes and avoid the covered Spree',()=>{
  const area=lawns.reduce((sum,points)=>sum+points.reduce((s,[x,z],i)=>{
    const [a,b]=points[(i+1)%points.length];
    assert.ok(Math.abs(x-square.x)<square.w/2 && Math.abs(z-square.z)<square.d/2);
    assert.ok(Math.abs(x)>=19 && Math.abs(z-281)>=15);
    return s+(x*b-z*a)/2;
  },0),0);
  assert.equal(area,38306);
  assert.equal(groves.length,80);
  const [[x1,z1],[x2,z2]]=river.slice(1,-1);
  for(const [x,z] of groves){
    assert.ok(lawns.some(points=>points.every(([a,b],i)=>{
      const [c,d]=points[(i+1)%points.length];
      return (c-a)*(z-b)-(d-b)*(x-a)>0;
    })),[x,z].join(','));
    const p=pointOnAxis(z,x);
    assert.ok(p.z-(z1+(p.x-x1)*(z2-z1)/(x2-x1))>30);
  }
});

test('the 2026 layer starts hidden, with separate trees and finite instance transforms',()=>{
  const {group,trees}=civicSquare();
  assert.equal(group.visible,false);
  assert.equal(trees.parent,group);
  group.traverse(o=>{
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
});
