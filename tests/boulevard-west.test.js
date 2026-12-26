import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as THREE from 'three';
import {buildWest} from '../src/boulevard-west.js';
import {boulevardBlocks} from '../src/boulevard-plan.js';
import {openingFronts} from '../src/boulevard-openings.js';
import {rimplFront} from '../src/boulevard-squares.js';

function inside([x,z],ring){
  let contained=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a)contained=!contained;
  }
  return contained;
}

const parts=[];
const record=material=>(geometry,x,y,z,shade)=>parts.push({geometry,x,y,z,shade,material});
const add=record('stone');
buildWest({
  add,
  box:(x,y,z,w,h,d,shade)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,shade),
  drum:(x,y,z,r,h,shade,n)=>add(new THREE.CylinderGeometry(r,r,h,n),x,y,z,shade),
  metal:record('metal'),
  glass:record('glass')
});
const west=boulevardBlocks.filter(block=>block.name.startsWith('W'));

test('every western block has glazed roof relief, a distinct crown and yard detail',()=>{
  const signatures=new Set();
  for(const block of west){
    const has=(p,ring)=>inside([p.x,p.z],ring);
    const roof=parts.filter(p=>p.y>block.h+1.9 && has(p,block.outer));
    const heights=roof.filter(p=>p.material==='metal').map(p=>Math.round(p.y*100));
    assert.ok(heights.length>0,block.name);
    assert.ok(parts.some(p=>p.material==='glass' && p.y>block.h+1.1 && has(p,block.outer)),block.name);
    assert.ok(parts.some(p=>p.y<.8 && block.holes.some(ring=>has(p,ring))),block.name);
    signatures.add(heights.join(','));
  }
  assert.equal(signatures.size,13);
});

test('upper volumes stay above solid western roof and preserve courtyard openings',()=>{
  for(const p of parts){
    if(p.y<25)continue;
    const block=west.find(b=>inside([p.x,p.z],b.outer));
    // Ornament under the cornice is considered part of the facade.
    if(!block || p.y<=block.h+1.9)continue;
    const a=p.geometry.attributes.position;
    for(let i=0;i<a.count;i++){
      const x=p.x+a.getX(i),z=p.z+a.getZ(i);
      // Allow the small sill and glass face projections of rooftop joinery.
      const point=[x+.26*Math.sign(p.x-x),z+.26*Math.sign(p.z-z)];
      assert.ok(inside(point,block.outer),block.name+' crosses the outer edge');
      assert.ok(!block.holes.some(ring=>inside(point,ring)),block.name+' covers a court');
    }
  }
});

test('western street relief preserves the existing architectural portals',()=>{
  for(const block of west){
    for(const [index,[x,z]] of block.outer.entries()){
      const rimpl=rimplFront(block.name,index);
      const portal=openingFronts.find(f=>f.name===block.name && f.edge===index);
      if(!rimpl && !portal)continue;
      const [u,v]=block.outer[(index+1)%block.outer.length];
      const length=Math.hypot(u-x,v-z);
      const tx=(u-x)/length,tz=(v-z)/length;
      for(const p of parts){
        if(p.y<1 || p.y>block.h+1.8)continue;
        const along=(p.x-x)*tx+(p.z-z)*tz;
        const outward=(p.x-x)*tz-(p.z-z)*tx;
        if(outward<.08 || outward>2.7 || along<2.7 || along>length-2.7)continue;
        if(portal && Math.abs(p.z-portal.z)>portal.width/2)continue;
        assert.fail(block.name+' overlaps portal face '+index);
      }
    }
  }
});
