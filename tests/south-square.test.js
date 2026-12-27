import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCH_DISTANCE,pointOnAxis} from '../src/alignment.js';
import {stationFront} from '../src/sued-plan.js';
import {sites,squareTrees,beds,squareBarriers} from '../src/south-square.js';
import {archGround,streetBarriers} from '../src/boulevard-street.js';
import {conflicts} from '../src/scenario.js';

test('the station and arch frame an 800 m forecourt with a clear centre',()=>{
  assert.equal(stationFront-(ARCH_DISTANCE+59.5),800);
  assert.equal(sites.length,24);
  for(const [x,z] of sites){
    assert.ok(sites.some(([u,v])=>u===-x && v===z));
    assert.ok(z>ARCH_DISTANCE+148 && z<stationFront-70);
  }
  for(const modern of [false,true]){
    for(const {x,z,w} of streetBarriers(modern,true)){
      if(z>ARCH_DISTANCE+149 && z<stationFront)assert.ok(Math.abs(x)-w/2>10);
    }
  }
});
test('station gardens stay out of the tunnel and keep tree collisions in sync',()=>{
  for(const {x,w} of beds)assert.ok(Math.abs(x)-w/2>39);
  for(const [x,z] of squareTrees){
    assert.ok(beds.some(b=>Math.abs(b.x-x)<b.w/2 && Math.abs(b.z-z)<b.d/2));
  }
  assert.equal(squareBarriers(true,true).length-squareBarriers(true,false).length,squareTrees.length);
  assert.equal(squareBarriers(false,true).length,sites.length);
});
test('both station margins replace city fragments and support walking',()=>{
  for(const [offset,height] of [[-163,.5],[175,.42],[191,.5]]){
    const z=stationFront-400,p=pointOnAxis(z,offset);
    assert.equal(archGround(offset,z),height);
    assert.ok(conflicts(p.x,p.z,2,2));
  }
});
