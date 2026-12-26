import test from 'node:test';
import assert from 'node:assert/strict';
import {openingFronts,openingBarrier} from '../src/boulevard-openings.js';
import {boulevardBlocks,eastAxes} from '../src/boulevard-plan.js';
import {pointOnAxis} from '../src/alignment.js';
import {walkerCollision} from '../src/walking.js';
import {tammsPlan} from '../src/boulevard-squares.js';

test('three pairs of portals face each other and fit inside their surveyed edges',()=>{
  assert.equal(openingFronts.length,6);
  for(const axis of eastAxes){
    const pair=openingFronts.filter(p=>Math.abs(p.z-axis)<6);
    assert.deepEqual(pair.map(p=>p.sign),[-1,1]);
    for(const {name,x,z,width,edge,sign,depth} of pair){
      const ring=boulevardBlocks.find(b=>b.name===name).outer;
      const [a,b]=[ring[edge],ring[(edge+1)%ring.length]];
      assert.equal(x,a[0]);assert.equal(x,b[0]);
      assert.ok(z-width/2>=Math.min(a[1],b[1])-1e-6);
      assert.ok(z+width/2<=Math.max(a[1],b[1])+1e-6);
      assert.ok(openingBarrier(x+sign*depth,z));
      assert.ok(!openingBarrier(x+sign*(depth+1),z));
      assert.ok(Math.abs(x+sign*depth)>92);
    }
  }
});

test('Tamms changes collision at E11 only in the separate study',()=>{
  const {x,z,span}=tammsPlan;
  const edge=pointOnAxis(z,x+span/2+12),tower=pointOnAxis(z,x+span/2+3);
  for(const tamms of [false,true]){
    const blocked=walkerCollision({germania:true,modern:false,tamms});
    assert.equal(blocked(edge.x,edge.z),!tamms);
    assert.ok(blocked(tower.x,tower.z));
  }
});
