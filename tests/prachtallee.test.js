import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {palace,studies} from '../src/prachtallee-studies.js';
import {buildPortals,portals} from '../src/boulevard-portals.js';
import {boulevardBlocks} from '../src/boulevard-plan.js';
import {boulevardFronts} from '../src/boulevard-fronts.js';

test('the three source studies have bounded geometry and distinct footprints',()=>{
  const sizes={};
  for(const [id,spec] of Object.entries(studies)){
    const model=palace(id);
    const bounds=new T.Box3().setFromObject(model);
    const size=bounds.getSize(new T.Vector3());
    assert.ok(Math.abs(size.x-spec.width)<3 && Math.abs(bounds.max.y-spec.top)<4,id);
    assert.ok(model.children.every(m=>m.isInstancedMesh && m.count>0));
    sizes[id]=size;
  }
  assert.ok(sizes.hotel.y>2*sizes.aeg.y && sizes.rva.z<sizes.aeg.z*.25);
});
test('the hotel gardens and AEG courts are open',()=>{
  for(const [id,xs] of [['aeg',[-60,0,60]],['hotel',[-28,28]]]){
    const group=palace(id);
    group.updateMatrixWorld();
    for(const x of xs){
      const ray=new T.Raycaster(new T.Vector3(x,140,-36),new T.Vector3(0,-1,0));
      assert.ok(ray.intersectObject(group).every(hit=>hit.point.y<1),id+' '+x);
    }
  }
});
test('entrance studies follow 25 existing doors and omit E11 in the Tamms variant',()=>{
  const expected=boulevardBlocks.filter(b=>!b.name.startsWith('ET') && boulevardFronts(b).some(f=>f.entry));
  assert.deepEqual(expected.map(b=>b.name).sort(),Object.keys(portals).sort());
  const count=tamms=>{
    const entries=[];
    const record=(g,x,y,z)=>{assert.ok([x,y,z].every(Number.isFinite));entries.push([x,y,z])};
    buildPortals({add:record,metal:record,tamms});
    return expected.filter(b=>{
      const f=boulevardFronts(b).find(face=>face.entry);
      return entries.some(([x,y,z])=>Math.hypot(f.x-x,f.z-z)<1.3 && y>7);
    }).map(b=>b.name);
  };
  assert.equal(count(false).length,25);
  assert.deepEqual(count(true),count(false).filter(id=>id!=='E11'));
});
