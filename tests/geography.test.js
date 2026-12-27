import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {location,pool,nearest} from '../src/stream.js';
import {HALL,SOUTH,ARCH} from '../src/scenario.js';
const read=name=>readFileSync('public/data/'+name);
const city=JSON.parse(read('city.json'));

test('UTM tiles use the southwest corner and invert northing',()=>{
  const {box}=location(390,5820,1);
  assert.equal(box.min.x,-1000);
  assert.equal(box.max.z,0);
  assert.equal(box.min.z,-1000);
  for(const p of [HALL,SOUTH,ARCH]){
    assert.ok(city.tiles.some(([x,y])=>location(x,y,1).box.containsPoint({...p,y:0})));
  }
});

test('all indexed city tiles contain complete LoD2 triangles matching overview counts',()=>{
  assert.ok(city.tiles.length>900);
  assert.equal(city.tiles.length+city.empty.length,city.sourceTiles);
  assert.equal(new Set(city.tiles.map(([x,y])=>x+'_'+y)).size,city.tiles.length);
  assert.equal(read('overview.bin').length,city.count*10);
  let total=0;
  for(const [x,y,count] of city.tiles){
    const buf=read('detail/'+x+'_'+y+'.bin');
    let i=0,records=0;
    while(i<buf.length){
      const n=buf.readUInt32LE(i);
      assert.ok(n>0 && n%3===0);
      i+=4+n*6;
      records++;
    }
    assert.equal(i,buf.length);
    assert.equal(records,count);
    total+=count;
  }
  assert.equal(total,city.count);
});

test('all building tiles have local photography at both scales',()=>{
  for(const [x,y] of city.tiles){
    for(const step of [8,2]){
      assert.ok(city.aerial.some(([a,b,s])=>s===step&&x>=a&&x<a+s&&y>=b&&y<b+s),x+'_'+y+' at '+step);
    }
  }
  for(const entry of city.aerial){
    const jpeg=read('aerial/'+entry.join('_')+'.jpg');
    assert.equal(jpeg.readUInt16BE(0),0xffd8);
    assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9);
  }
});

test('camera changes dispose stale responses and keep wanted tiles',async()=>{
  const releases=[],requests=[];
  const update=pool(async id=>{
    requests.push(id);
    return ()=>releases.push(id);
  },()=>{},assert.fail);
  update([1,2,3,4]);
  update([2,5]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(requests,[1,2,3,5]);
  assert.deepEqual(releases,[1,3]);
  update([]);
  assert.deepEqual(releases,[1,3,2,5]);
});

test('moving again stops queued detail without evicting useful in-flight tiles',async()=>{
  const releases=[],requests=[];
  const update=pool(async id=>{
    requests.push(id);
    return ()=>releases.push(id);
  },()=>{},assert.fail);
  update([1,2,3,4,5]);
  update.pause();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(requests,[1,2,3]);
  assert.deepEqual(releases,[]);
  update([1,2,3,5]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(requests,[1,2,3,5]);
  assert.deepEqual(releases,[]);
});

test('landscape layers contain complete XY triangles',()=>{
  for(const layer of ['green','water','roads','bridges']){
    const buf=read(layer+'.bin');
    assert.ok(buf.length>0 && buf.length%12===0);
  }
});

test('a close camera on either side of Berlin selects nearby buildings and photos',()=>{
  const tiles=city.tiles.map(([x,y])=>location(x,y,1));
  const images=city.aerial.filter(t=>t[2]===2).map(t=>location(...t));
  for(const key of [tiles[0],tiles.at(-1)]){
    const camera=new THREE.PerspectiveCamera(45,1,1,100000);
    camera.position.copy(key.center).add(new THREE.Vector3(0,1500,1));
    camera.lookAt(key.center);
    camera.updateMatrixWorld();
    const frustum=new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    assert.equal(nearest(tiles,frustum,key.center,1)[0],key);
    assert.ok(nearest(images,frustum,key.center,1)[0].box.containsPoint(key.center));
  }
});
