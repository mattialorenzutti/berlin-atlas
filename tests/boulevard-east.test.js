import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {boulevardBlocks,bx,bz} from '../src/boulevard-plan.js';
import {buildEast,eastFacade,eastStudies} from '../src/boulevard-east.js';

const eastern=boulevardBlocks.filter(block=>/^E\d/.test(block.name));

function inRing(x,z,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
  }
  return inside;
}

test('February east annexes have valid roof ranges and front locations for every lot',()=>{
  assert.deepEqual(Object.keys(eastStudies),eastern.map(block=>block.name));
  for(const block of eastern){
    const {roofs,fronts,courts}=eastStudies[block.name];
    assert.equal(courts.length,block.holes.length,block.name);
    for(const front of fronts)assert.ok(eastFacade(block,front),block.name+' '+front.join(' '));
    for(const [kind,l,t,r,b] of roofs){
      for(let i=0;i<=Math.ceil((r-l)*2);i++)for(let j=0;j<=Math.ceil((b-t)*2);j++){
        const x=bx(Math.min(r,l+i*.5)),z=bz(Math.min(b,t+j*.5));
        assert.ok(inRing(x,z,block.outer),block.name+' '+kind+' falls outside roof');
        assert.ok(!block.holes.some(hole=>inRing(x,z,hole)),block.name+' '+kind+' caps a court');
      }
    }
  }
});

function collect(tamms){
  const groups={stone:[],metal:[],glass:[]};
  const push=key=>(g,x,y,z)=>{
    assert.ok(g.attributes.position.count);
    const triangles=(g.index?.count??g.attributes.position.count)/3;
    groups[key].push({x,y,z,triangles});
  };
  const add=push('stone');
  const box=(x,y,z,w,h,d,t)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,t);
  const drum=(x,y,z,r,h,t,n)=>add(new THREE.CylinderGeometry(r,r,h,n),x,y,z,t);
  buildEast({add,box,drum,tamms,metal:push('metal'),glass:push('glass')});
  return groups;
}

test('the east relief batches materials and skips only the February E11 body for Tamms',()=>{
  const normal=collect(false),tamms=collect(true);
  const e11=eastern.find(block=>block.name==='E11');
  const [l,r,n,s]=e11.bounds;
  const inE11=({x,z})=>x>=l-1.5 && x<=r+1.5 && z>=n-1.5 && z<=s+1.5;
  for(const key of Object.keys(normal)){
    const retained=new Set(tamms[key].map(p=>JSON.stringify(p)));
    const removed=normal[key].filter(p=>!retained.has(JSON.stringify(p)));
    assert.ok(removed.length>0,key);
    assert.ok(removed.every(inE11),key);
    assert.equal(tamms[key].length+removed.length,normal[key].length,key);
  }
  const triangles=Object.values(normal).flat().reduce((sum,g)=>sum+g.triangles,0);
  assert.ok(triangles<36000,triangles);
});

test('the E02 sawtooth range keeps glazing on the steep faces and on the structure tier',()=>{
  const block=eastern.find(block=>block.name==='E02');
  const [,l,t,r,b,height]=eastStudies.E02.roofs[0];
  const glass=[];
  const ignore=()=>{};
  const structure={box:ignore,metal:ignore,glass:(geo,x,y,z)=>{
    if(x>bx(l) && x<bx(r) && z>bz(t) && z<bz(b))glass.push({geo,y,z});
  }};
  buildEast({add:ignore,box:ignore,drum:ignore,structure});
  const pitch=(bz(b)-bz(t))/glass.length;
  assert.ok(glass.length>2);
  for(const [i,{geo,y,z}] of glass.entries()){
    geo.computeBoundingBox();
    const size=geo.boundingBox.getSize(new THREE.Vector3());
    assert.ok(size.z<.13 && size.x>3);
    assert.ok(y-size.y/2>=block.h-.001 && y+size.y/2<block.h+height);
    assert.ok(Math.abs(z-(bz(t)+(i+1)*pitch-.15))<.001);
  }
});
