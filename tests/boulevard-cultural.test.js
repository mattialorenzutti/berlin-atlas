import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildCultural} from '../src/boulevard-cultural.js';
import {boulevardBlocks} from '../src/boulevard-plan.js';
import {openingFronts} from '../src/boulevard-openings.js';

const blocks=boulevardBlocks.filter(b=>b.name.startsWith('ET'));
const parts=[];
const collect=material=>(geometry,x,y,z)=>{
  geometry.translate(x,y,z).computeBoundingBox();
  parts.push({material,bounds:geometry.boundingBox});
};
const add=collect('stone');
const box=(x,y,z,w,h,d)=>add(new THREE.BoxGeometry(w,h,d),x,y,z);
buildCultural({add,box,metal:collect('metal'),glass:collect('glass')});

function inside(x,z,outline){
  let contained=false;
  for(const [i,[a,b]] of outline.entries()){
    const [c,d]=outline[(i+1)%outline.length];
    if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b))contained=!contained;
  }
  return contained;
}

function inBlock({bounds:{min,max}},block){
  const [left,right,north,south]=block.bounds;
  const x=(min.x+max.x)/2,z=(min.z+max.z)/2;
  return x>=left-2 && x<=right+2 && z>=north-2 && z<=south+2;
}

test('all five cultural buildings have separate glazed fronts and metal roof silhouettes',()=>{
  const roofHeights=[];
  for(const block of blocks){
    const features=parts.filter(part=>inBlock(part,block));
    const roofs=features.filter(part=>part.bounds.min.y>=block.h-.005);
    roofHeights.push(Math.round(Math.max(...roofs.map(part=>part.bounds.max.y))));
    assert.ok(features.some(p=>p.material==='glass'&&p.bounds.max.y<block.h),block.name);
    assert.ok(roofs.some(p=>p.material==='metal'),block.name);
    assert.ok(roofs.some(p=>p.material==='glass'),block.name);
    for(const {bounds:{min,max}} of roofs){
      assert.ok(inside((min.x+max.x)/2,(min.z+max.z)/2,block.outer),block.name);
      for(const court of block.holes){
        const xs=court.map(([x])=>x),zs=court.map(([,z])=>z);
        assert.ok(max.x<=Math.min(...xs) || min.x>=Math.max(...xs) ||
          max.z<=Math.min(...zs) || min.z>=Math.max(...zs),block.name);
      }
    }
  }
  assert.equal(new Set(roofHeights).size,5);
});

test('existing portal strips are free of new facade details',()=>{
  for(const portal of openingFronts.filter(p=>p.name.startsWith('ET'))){
    const direction=portal.sign;
    for(const {bounds:{min,max}} of parts){
      if(min.y>=portal.h)continue;
      const x=direction<0?min.x:max.x;
      const inApron=(x-portal.x)*direction>0 &&
        (x-portal.x)*direction<portal.depth;
      if(inApron){
        const clear=portal.width/2-2;
        assert.ok(max.z<=portal.z-clear || min.z>=portal.z+clear,portal.name);
      }
    }
  }
});
