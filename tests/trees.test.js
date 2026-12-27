import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import * as THREE from 'three';
import {packTrees} from '../scripts/tree-packs.mjs';
import {pointOnAxis} from '../src/alignment.js';
import {addTrees,parkRows,treeIndex,treePack} from '../src/trees.js';
import {streetHabit} from '../src/grove.js';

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

test('municipal crowns vary by site and retain their size and tint when the tile changes detail',async t=>{
  const row=Buffer.concat(Array.from({length:12},(_,i)=>tile(0,0,1000+100*i,750).subarray(i?6:0)));
  row.writeUInt16LE(12,4);
  const files=packTrees(row);
  t.mock.method(globalThis,'fetch',async url=>new Response(files.get(url.split('/').at(-1))));
  const scene=new THREE.Scene(),target=new THREE.Vector3(125,0,125);
  const camera={position:new THREE.Vector3(125,1500,125)};
  const update=await addTrees(scene,()=>{},assert.fail,()=>{});
  const refresh=()=>update(camera,target,100,{intersectsSphere:()=>true},'berlin',true,false);
  refresh();
  await setImmediate();
  assert.equal(scene.children.length,1);
  const [mesh]=scene.children;
  assert.equal(mesh.count,12);
  const matrix=new THREE.Matrix4(),tint=new THREE.Color(),angles=new Set(),colours=new Set();
  for(let j=0;j<mesh.count;j++){
    mesh.getMatrixAt(j,matrix);
    const scale=new THREE.Vector3().setFromMatrixScale(matrix);
    assert.ok(Math.abs(scale.x-6)<1e-5 && Math.abs(scale.z-6)<1e-5 && scale.y===10);
    angles.add(matrix.elements[0]);
    mesh.getColorAt(j,tint);
    colours.add(Math.round(tint.r/tint.g*100));
    const {x,z}=new THREE.Vector3().setFromMatrixPosition(matrix);
    assert.equal(tint.getHex(),streetHabit(x,z).tint.getHex());
  }
  assert.ok(angles.size>6 && colours.size>2);
  const versions=[mesh.instanceColor.version,mesh.instanceMatrix.version];
  for(const [y,vertices] of [[1500,24],[100,90]]){
    camera.position.y=y;
    refresh();
    assert.equal(mesh.geometry.attributes.position.count,vertices);
    assert.deepEqual([mesh.instanceColor.version,mesh.instanceMatrix.version],versions);
  }
});

test('tree streaming respects the close-up budget and clears the replacements with the layer',async t=>{
  const row=Buffer.concat([tile(0,0),tile(0,0,1350).subarray(6)]);
  row.writeUInt16LE(2,4);
  const files=packTrees(row);
  t.mock.method(globalThis,'fetch',async url=>new Response(files.get(url.split('/').at(-1))));
  const scene=new THREE.Scene(),target=new THREE.Vector3(125,0,125);
  const camera={position:new THREE.Vector3(125,2,125)};
  const update=await addTrees(scene,()=>{},assert.fail,()=>{},1);
  const refresh=enabled=>update(camera,target,100,{intersectsSphere:()=>true},'berlin',enabled,false);
  const crowns=()=>scene.children.filter(m=>m.visible && m.name.endsWith('crown')).reduce((n,m)=>n+m.count,0);
  for(let i=0;i<2;i++){
    refresh(true);
    await setImmediate();
    const tileMesh=scene.children.find(m=>!m.name);
    assert.equal(crowns(),1);
    assert.equal(tileMesh.instanceMatrix.array[5],0);
    assert.equal(tileMesh.instanceMatrix.array[21],10);
    camera.position.y=1500;
    refresh(true);
    assert.equal(crowns(),0);
    assert.equal(tileMesh.instanceMatrix.array[5],10);
    camera.position.y=2;
    refresh(true);
    assert.equal(crowns(),1);
    refresh(false);
    assert.equal(crowns(),0);
    assert.ok(!scene.children.includes(tileMesh));
  }
});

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
  const update=await addTrees(scene,()=>{},assert.fail,()=>{},0,true);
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
