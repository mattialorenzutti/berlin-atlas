import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import * as THREE from 'three';
import {packTrees} from '../scripts/tree-packs.mjs';
import {pointOnAxis} from '../src/alignment.js';
import {addTrees,parkRows,treeIndex,treePack} from '../src/trees.js';

test('tree packs preserve each original tile and the garden rows',()=>{
  const source=readFileSync('public/data/trees.bin');
  const files=packTrees(source), manifest=JSON.parse(files.get('index.json'));
  const original=treeIndex(new Uint8Array(source).buffer);
  assert.deepEqual(manifest.tiles,[...original.values()].map(({x,z})=>[x,z]));
  assert.deepEqual(manifest.rows,parkRows(original,new DataView(new Uint8Array(source).buffer)).positions);
  let checked=0;
  for(const [file,bytes] of files){
    if(file==='index.json')continue;
    for(const [key,{x,z,n,start}] of treeIndex(new Uint8Array(bytes).buffer)){
      const tile=original.get(key);
      assert.equal(file,treePack(x,z)+'.bin');
      assert.equal(n,tile.n);
      assert.ok(bytes.subarray(start,start+n*6).equals(source.subarray(tile.start,tile.start+n*6)));
      checked++;
    }
  }
  assert.equal(checked,original.size);
});

function tile(x,z,east=1250,south=1250){
  const bytes=Buffer.alloc(12);
  bytes.writeInt16LE(x,0);
  bytes.writeInt16LE(z,2);
  bytes.writeUInt16LE(1,4);
  bytes.writeUInt16LE(east,6);
  bytes.writeUInt16LE(south,8);
  bytes[10]=40;
  bytes[11]=24;
  return bytes;
}

test('mobile trees share regional downloads, preserve near detail, and release inactive tiles',async(t)=>{
  const files=packTrees(Buffer.concat([tile(0,0),tile(2,0),tile(16,0)]));
  const calls=[],frames=[];
  t.mock.method(globalThis,'fetch',async url=>{
    const file=url.split('/').at(-1);
    calls.push(file);
    return new Response(files.get(file),{status:files.has(file)?200:404});
  });
  const savedFrame=globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame=callback=>frames.push(callback);
  t.after(()=>{
    if(savedFrame)globalThis.requestAnimationFrame=savedFrame;
    else delete globalThis.requestAnimationFrame;
  });
  const scene=new THREE.Scene(),target=new THREE.Vector3(125,0,125);
  const camera={position:new THREE.Vector3(125,12,125)};
  const frustum={intersectsSphere:()=>true};
  const update=await addTrees(scene,()=>{},assert.fail,()=>{},false,true);
  assert.deepEqual(calls,['index.json']);
  update(camera,target,100,frustum,'berlin',true,false);
  await setImmediate();
  assert.deepEqual(calls,['index.json','0_0.bin']);
  assert.equal(scene.children.length,0);
  assert.equal(frames.length,2);
  for(const frame of frames.splice(0))frame(0);
  await setImmediate();
  const [near,far]=scene.children;
  assert.equal(near.geometry.attributes.position.count,90);
  assert.equal(far.geometry.attributes.position.count,24);

  camera.position.x=625;
  update(camera,target,100,frustum,'berlin',true,false);
  assert.equal(near.geometry.attributes.position.count,24);
  assert.equal(far.geometry.attributes.position.count,90);

  target.x=4125;
  camera.position.x=4125;
  update(camera,target,100,frustum,'berlin',true,false);
  await setImmediate();
  assert.deepEqual(calls,['index.json','0_0.bin','2_0.bin']);
  assert.equal(scene.children.length,0);
  assert.equal(frames.length,1);
  update(camera,target,100,frustum,'berlin',false,false);
  frames.pop()(0);
  await setImmediate();
  assert.equal(scene.children.length,0);
});

test('streamed park trees keep their existing year and scenario visibility',async(t)=>{
  const {x,z}=pointOnAxis(1530,310);
  const tx=Math.floor(x/250),tz=Math.floor(z/250);
  const files=packTrees(tile(tx,tz,Math.round((x-tx*250)*10),Math.round((z-tz*250)*10)));
  t.mock.method(globalThis,'fetch',async url=>new Response(files.get(url.split('/').at(-1))));
  const scene=new THREE.Scene(),target=new THREE.Vector3(x,0,z);
  const camera={position:new THREE.Vector3(x,12,z)},frustum={intersectsSphere:()=>true};
  const update=await addTrees(scene,()=>{},assert.fail,rows=>assert.equal(rows.length,1));
  update(camera,target,100,frustum,'germania',true,true);
  await setImmediate();
  const [mesh]=scene.children;
  assert.equal(mesh.count,0);
  update(camera,target,100,frustum,'germania',true,false);
  assert.equal(mesh.count,1);
  update(camera,target,100,frustum,'berlin',true,false);
  assert.equal(mesh.count,1);
});

test('a missing regional file falls back to the original tree data once',async(t)=>{
  const source=Buffer.concat([tile(0,0),tile(1,0)]);
  const manifest=packTrees(source).get('index.json');
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    const file=url.split('/').at(-1);
    calls.push(file);
    if(file==='index.json')return new Response(manifest);
    if(file==='trees.bin')return new Response(source);
    return new Response(null,{status:404});
  });
  const scene=new THREE.Scene(),target=new THREE.Vector3(125,0,125);
  const camera={position:new THREE.Vector3(125,12,125)};
  const update=await addTrees(scene,()=>{},assert.fail,()=>{});
  update(camera,target,100,{intersectsSphere:()=>true},'berlin',true,false);
  await setImmediate();
  assert.deepEqual(calls,['index.json','0_0.bin','trees.bin']);
  assert.equal(scene.children.length,2);
});

test('Tiergarten removes coincident municipal planting locally and preserves remote trees',async()=>{
  const {parkTreeOverlap}=await import('../src/trees.js');
  const {parkTrees}=await import('../src/tiergarten-plan.js');
  for(const [u,v] of parkTrees){
    if(v<490 || v>1090)continue;
    const p=pointOnAxis(v,u);
    assert.equal(parkTreeOverlap(p.x,p.z),true);
    assert.equal(parkTreeOverlap(p.x-2000,p.z),false);
  }
  const deck=pointOnAxis(820,-383);
  assert.ok(parkTreeOverlap(deck.x,deck.z));
});
