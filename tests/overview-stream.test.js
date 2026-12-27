import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as THREE from 'three';
import {packOverview} from '../scripts/overview-packs.mjs';
import {fetchOverviewIndex,fetchOverviewRegion,initialOverview,overviewRegions,overviewStream} from '../src/overview-stream.js';

test('city packs preserve every cadastral record and the 1942 totals',async t=>{
  const read=name=>readFileSync(new URL('../public/data/'+name,import.meta.url));
  const original=JSON.parse(read('city.json')),source=read('overview.bin');
  const packs=packOverview(original,source);
  t.mock.method(globalThis,'fetch',async url=>new Response(packs.get(url.slice('overview/'.length))));
  const index=await fetchOverviewIndex('overview/');
  assert.deepEqual([index.count,index.removed,index.restored],[641813,4324,83]);
  assert.deepEqual(index.aerial,original.aerial);

  const byTile=new Map();
  for(const region of index.regions){
    const bytes=gunzipSync(packs.get(region.file));
    assert.equal(bytes.length,region.words*2);
    for(const tile of region.tiles)byTile.set(tile.x+','+tile.y,bytes.subarray(tile.start*2,tile.end*2));
  }
  assert.equal(byTile.size,original.tiles.length);
  let offset=0;
  for(const [x,y,n] of original.tiles){
    assert.deepEqual(byTile.get(x+','+y),source.subarray(offset,offset+n*10));
    offset+=n*10;
  }

  const camera=new THREE.PerspectiveCamera(32,390/780,5,25000);
  const target=new THREE.Vector3(-1450,0,-220);
  camera.position.copy(target).add(new THREE.Vector3(0,1810,.01));
  camera.lookAt(target);
  function visible(citywide=false){
    camera.updateMatrixWorld();
    const frustum=new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    );
    return overviewRegions(index.regions,frustum,camera.position,target,citywide);
  }
  const initial=visible();
  assert.ok(initial.length>0 && initial.length<index.regions.length/10);
  const region=await fetchOverviewRegion('overview/',initial[0]);
  assert.equal(region.length,initial[0].words);

  camera.position.set(1350,150000,1961);
  camera.lookAt(1350,0,1960);
  camera.far=300000;
  camera.updateProjectionMatrix();
  assert.equal(visible(true).length,index.regions.length);
});

test('city pack pool discards cancelled fetches and bounds its warm cache',async ()=>{
  const regions=Array.from({length:7},(_,i)=>({words:5,file:String(i)}));
  const [first,second,third,fourth,fifth,sixth,last]=regions;
  const promises=new Map(),released=[],installed=[],errors=[];
  const stream=overviewStream((region,signal)=>new Promise(resolve=>{
    promises.set(region,{signal,resolve});
  }),region=>{
    installed.push(region);
    return ()=>released.push(region);
  },new Map([[first,null],[second,null],[third,null]]),()=>{},error=>errors.push(error));

  stream.update([fourth,fifth,sixth]);
  assert.equal(stream.stats().overviewPending,3);
  assert.deepEqual(released,[first]);
  const ready=stream.ready([last]);
  assert.ok([fourth,fifth,sixth].every(region=>promises.get(region).signal.aborted));
  for(const region of [fourth,fifth,sixth])promises.get(region).resolve(null);
  await new Promise(resolve=>setImmediate(resolve));
  promises.get(last).resolve(null);
  await ready;
  assert.deepEqual(installed,[first,second,third,last]);
  assert.deepEqual(errors,[]);
  assert.equal(stream.stats().overviewRecords,3);
});

test('an initial pack failure rejects before the scene can use partial records',async ()=>{
  const regions=[{}, {}, {}, {}];
  const signals=[];
  await assert.rejects(initialOverview(regions,(region,signal)=>{
    signals.push(signal);
    if(region===regions[0])return Promise.reject(Error('Unavailable'));
    return new Promise(resolve=>signal.addEventListener('abort',()=>resolve(null),{once:true}));
  }),/Unavailable/);
  assert.equal(signals.length,3);
  assert.ok(signals.every(signal=>signal.aborted));
});
