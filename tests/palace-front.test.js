import test from 'node:test';
import assert from 'node:assert/strict';
import {palace,palaceBays,palaceFront} from '../src/palace.js';

function elevation(){
  const boxes=[],panels=[],bowls=[],columns=[],reliefs=[];
  palace({
    box:(...p)=>boxes.push(p),
    addPanel:(...p)=>panels.push(p),
    add:(g,x,y,z)=>reliefs.push(g.translate(x,y,z)),
    addMetal:g=>{g.computeBoundingBox();bowls.push(g)},
    fluted:(...p)=>columns.push(p),
    drum(){},archway(){}
  });
  return {boxes,panels,bowls,columns,reliefs};
}

test('palace brazier profiles sit on pedestals, in mirrored pairs outside the attic',()=>{
  const {boxes,bowls}=elevation();
  assert.equal(bowls.length,10);
  const centres=[];
  for(const g of bowls){
    const {min,max}=g.boundingBox;
    const z=(min.z+max.z)/2;
    centres.push(z-282);
    assert.ok(min.z>282+24.8 || max.z<282-24.8);
    assert.ok(max.x>palaceFront && max.x<palaceFront+11);
    assert.ok(boxes.some(([,y,v,,h])=>Math.abs(v-z)<.001 && Math.abs(y+h/2-min.y)<.001));
    for(const attribute of Object.values(g.attributes))assert.ok(attribute.array.every(Number.isFinite));
  }
  for(const z of centres)assert.ok(centres.some(other=>Math.abs(z+other)<.001));
});

test('palace frieze places cartouches between pairs rather than over the lower columns',()=>{
  const {panels,columns}=elevation();
  const cartouches=panels.filter(([,y])=>y===26.5);
  assert.equal(cartouches.length,20);
  for(const sign of [-1,1]){
    const axes=palaceBays(sign);
    axes.forEach((v,j)=>{
      assert.equal(columns.filter(([,y,z])=>y>29 && Math.abs(v-z)<4).length,2);
      if(j>0)assert.ok(cartouches.some(([, ,z])=>Math.abs(z-(axes[j-1]+v)/2)<1e-6));
    });
  }
});

test('palace relief faces the square and retains attributes needed by the stone batch',()=>{
  const {reliefs}=elevation();
  assert.ok(reliefs.length>0);
  for(const g of reliefs){
    for(const name of ['normal','position','uv']){
      const a=g.getAttribute(name);
      assert.ok(a.array.every(Number.isFinite));
      assert.equal(a.count,g.attributes.position.count);
    }
    g.computeBoundingBox();
  }
  const attic=reliefs.filter(g=>g.boundingBox.min.y>40&&g.boundingBox.max.y<50);
  assert.ok(attic.length>0);
  for(const {boundingBox:{min,max}} of attic){
    assert.ok(min.z>282-7.2 && max.z<282+7.2);
    assert.ok(min.y>41.6 && max.y<48.9);
    assert.ok(max.x>palaceFront+10);
  }
});


test('four conjectural summit figures bear on their corner plinths',()=>{
  const {boxes,reliefs}=elevation();
  const summit=reliefs.filter(g=>{
    g.computeBoundingBox();
    return g.boundingBox.min.y>54;
  });
  assert.equal(summit.length,4);
  for(const {boundingBox:{min,max}} of summit){
    assert.ok(boxes.some(([x,y,z,w,h,d])=>
      Math.abs(y+h/2-min.y)<.03 &&
      min.x>x-w/2 && max.x<x+w/2 &&
      min.z>z-d/2 && max.z<z+d/2));
    assert.ok(max.y>59 && max.y<61);
  }
});
