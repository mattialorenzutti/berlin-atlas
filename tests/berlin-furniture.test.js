import test from 'node:test';
import assert from 'node:assert/strict';
import {bins,frame,plates,stations} from '../src/berlin-furniture.js';
import {lamps,walk} from '../src/promenade.js';

test('Berlin nameplate poles and frames clear pedestrian head height',()=>{
  assert.ok(frame.diameter>=.076);
  assert.ok(frame.clearance>=2.2);
  assert.equal(plates.length,3);
});

test('modern bins and street signs stand on paving away from lamp bases',()=>{
  assert.equal(bins.length,10);
  assert.equal(bins.length,stations.length);
  for(const [x,z] of [...bins,...plates]){
    assert.ok(walk.some(([l,r,n,s])=>x>=l && x<=r && z>=n && z<=s));
    for(const [u,v] of lamps)assert.ok(Math.max(Math.abs(x-u),Math.abs(z-v))>.7);
  }
  bins.forEach(([x,z,a],i)=>{
    const [u,v]=stations[i];
    assert.ok(Math.abs(Math.hypot(x-u,z-v)-1.85)<1e-6);
    assert.ok(Math.abs((x-u)*Math.sin(a)+(z-v)*Math.cos(a))<1e-6);
  });
});
