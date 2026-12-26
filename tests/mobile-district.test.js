import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {archEnvelope,districtModel,stationEnvelope} from '../src/district-lod.js';
import {boxInstances,mobileOverview} from '../src/city-overview.js';
import {silhouette} from '../src/ornament-lod.js';
import {ARCH_DISTANCE} from '../src/alignment.js';

test('compact districts cancel obsolete work and apply current year and light on arrival',()=>{
  const parent=new T.Group(),camera=new T.PerspectiveCamera(45,1,1,10000);
  parent.position.x=800;
  const settings=[],pending=new Set();
  let builds=0,redraws=0;
  const model=districtModel(parent,new T.MeshBasicMaterial(),archEnvelope(),()=>{
    builds++;
    return {finish:(year,enabled)=>settings.push([year,enabled]),light:s=>settings.push(s)};
  },()=>redraws++,task=>{pending.add(task);return ()=>pending.delete(task)});
  const aim=z=>{camera.position.set(800,50,z);camera.lookAt(800,45,ARCH_DISTANCE);model.update(camera,false)};
  aim(0);
  assert.equal(model.state(),'envelope');
  aim(ARCH_DISTANCE-500);
  assert.equal(model.state(),'pending');
  aim(0);
  assert.equal(pending.size,0);
  aim(ARCH_DISTANCE-500);
  model.finish(2026,true);
  model.light('night');
  for(const load of pending)load();
  assert.deepEqual(settings,[[2026,true],'night']);
  assert.equal(model.state(),'detail');
  aim(0);
  assert.equal(model.state(),'envelope');
  aim(ARCH_DISTANCE-600);
  assert.equal(model.state(),'detail');
  assert.equal(builds,1);
  assert.equal(redraws,1);
  for(const g of [archEnvelope(),stationEnvelope()])assert.ok(g.attributes.position.array.every(Number.isFinite));
});

test('mobile overview covers entries, releases distant transforms and restores after plan view',()=>{
  const base=new T.Group(),geo=new T.BoxGeometry(),material=new T.MeshBasicMaterial();
  const overview=mobileOverview(base,(a,p)=>{const m=boxInstances(geo,material,a);p.add(m);return m});
  const t={boxes:[0,0,4,6,8],extraRoofs:[10,20,4,5,6],box:new T.Box3(new T.Vector3(-10,-1,-10),new T.Vector3(10,10,10))};
  const frustum={intersectsBox:b=>b.containsPoint(new T.Vector3())};
  overview.update([t],frustum,false);
  assert.equal(t.overview.count,1);
  assert.deepEqual(t.overview.boundingBox.max.toArray(),[2,8,3]);
  assert.deepEqual(t.overview.boundingBox.min.toArray(),[-2,0,-3]);
  let released=false;
  t.overview.addEventListener('dispose',()=>released=true);
  overview.update([t],frustum,true);
  assert.ok(released);
  assert.equal(base.children[0].count,2);
  t.useDetail=true;t.high=[];
  overview.update([t],frustum,false);
  assert.equal(t.overview.visible,false);
  overview.update([t],{intersectsBox:()=>false},false);
  assert.equal(base.children.length,0);
});

test('ornament distance index shares original vertex data without changing the close model',()=>{
  for(const source of [new T.SphereGeometry(2,64,48),new T.SphereGeometry(2,64,48).toNonIndexed()]){
    const count=(source.index??source.attributes.position).count;
    const low=silhouette(source,.28);
    assert.ok(low.index.count<count/2);
    assert.equal(low.attributes.position,source.attributes.position);
    assert.equal((source.index??source.attributes.position).count,count);
    assert.ok(low.index.array.every(i=>i<source.attributes.position.count));
  }
});

import {centralView} from '../src/geography.js';

test('central terrain selection covers the far corners and preserves distant horizons',()=>{
  const camera=new T.PerspectiveCamera(32,.56,5,24000);
  camera.position.set(50,1500,1280);
  camera.lookAt(-1450,0,-220);
  assert.ok(centralView(camera));
  camera.aspect=6;
  assert.equal(centralView(camera),false);
  camera.aspect=.56;
  camera.position.set(0,2,0);
  camera.lookAt(0,2,-1);
  assert.equal(centralView(camera),false);
  camera.far=1600;
  assert.ok(centralView(camera));
});
