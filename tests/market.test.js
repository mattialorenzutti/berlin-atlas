import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {civicSquare,crossing} from '../src/civic-square.js';
import {canopyWidth,canopyDepth,marketAisle,marketGroups,marketBays,marketBarriers} from '../src/market-plan.js';
import {pointOnAxis} from '../src/alignment.js';
import {walkerCollision} from '../src/walking.js';

test('market reaches both ends of the crossing with alternating groups and open passages',()=>{
  const left=crossing.x-crossing.w/2,right=crossing.x+crossing.w/2;
  assert.ok(marketBays[0].x-canopyWidth/2-left<5);
  assert.ok(right-marketBays.at(-1).x-canopyWidth/2<5);
  for(const [i,{bays,z,side}] of marketGroups.entries()){
    if(i)assert.equal(side,-marketGroups[i-1].side);
    assert.ok(Math.abs(z-marketAisle)-canopyDepth/2>=3.5);
    for(const x of bays){
      assert.ok(x-canopyWidth/2>left&&x+canopyWidth/2<right);
      assert.ok(Math.abs(x)-canopyWidth/2>52);
    }
  }
  const collision=walkerCollision({germania:true,modern:true,trees:false});
  const blocked=(x,z)=>{
    const world=pointOnAxis(z,x);
    return collision(world.x,world.z);
  };
  for(const {x,z} of marketBarriers)assert.ok(blocked(x,z));
  for(let x=-219;x<=193;x+=.5)assert.ok(!blocked(x,marketAisle),`clear cross-axis at ${x}`);
  for(const x of [-189,-128,-80,0,82,130,181]){
    for(let z=274;z<=288;z+=.5)assert.ok(!blocked(x,z),`clear passage at ${x},${z}`);
  }
});

test('each market bay has its own translucent roof and integrated evening illumination',()=>{
  const {group,setLighting}=civicSquare(true);
  const canopy=group.getObjectByName('Wochenmarkt · translucent canopies');
  const leds=group.getObjectByName('Wochenmarkt · integrated LEDs');
  const spill=group.getObjectByName('Wochenmarkt · warm light on paving');
  const transform=new THREE.Matrix4();
  for(const mesh of [canopy,leds,spill])assert.equal(mesh.count,marketBays.length);
  assert.ok(canopy.material.transparent&&canopy.material.opacity<1);
  for(const [index,{x,z}] of marketBays.entries()){
    canopy.getMatrixAt(index,transform);
    assert.ok(Math.abs(transform.elements[12]-x)<1e-5);
    assert.ok(Math.abs(transform.elements[14]-z)<1e-5);
  }
  for(const [setting,visible] of [['day',false],['late',true],['night',true],['flat',false]]){
    setLighting(setting);
    assert.equal(spill.visible,visible);
    assert.equal(leds.material.sunlit.emissiveIntensity>0,visible);
  }
});
