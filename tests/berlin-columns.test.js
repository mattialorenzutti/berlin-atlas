import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {berlinColumns,columns} from '../src/berlin-columns.js';
import {lamps} from '../src/promenade.js';
import {maps,posts} from '../src/berlin-signs.js';
import {lawns} from '../src/civic-square.js';
import {marketBays,canopyWidth,canopyDepth} from '../src/market-plan.js';

test('Lif columns clear the central view, market, gardens, signs and historic lamps',()=>{
  assert.equal(columns.length,24);
  const obstacles=[...lamps,...maps.concat(posts).map(({x,z})=>[x,z])];
  for(const [x,z] of columns){
    assert.ok(Math.abs(x)>52);
    assert.ok(marketBays.every(bay=>Math.abs(x-bay.x)>canopyWidth/2+1 || Math.abs(z-bay.z)>canopyDepth/2+1));
    for(const [[l,t],,[r,b]] of lawns)assert.ok(x<l-1 || x>r+1 || z<t-1 || z>b+1);
    for(const [u,v] of obstacles)assert.ok(Math.hypot(x-u,z-v)>2);
  }
});

test('all columns share their geometry and the walk lights up at dusk and night',()=>{
  const parent=new THREE.Group();
  const setting=berlinColumns(parent);
  const [body,optics,glass,pools,halos]=parent.children[0].children;
  for(const part of [body,optics,glass]){
    assert.equal(part.count,columns.length);
    part.geometry.computeBoundingBox();
    assert.ok(part.geometry.boundingBox.max.y>5.7);
  }
  assert.equal(pools.count,16);
  for(const preset of ['day','late','night','flat','night','day']){
    setting(preset);
    const lit=preset==='late' || preset==='night';
    assert.equal(halos.visible,preset==='night');
    assert.equal(pools.visible,preset==='late');
    assert.equal(optics.material.sunlit.emissiveIntensity>0,lit);
  }
});
