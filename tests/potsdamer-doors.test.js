import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {decode} from '../src/geography.js';
import {arcadePlan,arcadePosts,shopArcades,shopFrame} from '../src/potsdamer-shops.js';
import {floorAt} from '../src/walking.js';

const data=readFileSync('public/data/detail/389_5818.bin');
const {potsdamerWalls}=decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),-2000,2000);
const fronts=potsdamerWalls.filter(w=>w.shop);
const bays=w=>Math.max(2,Math.round(w.width/3.25));

test('Kollhoff portals recess the glass, keep a level approach and reuse the shop batches',()=>{
  const shops=shopArcades(fronts);
  const glass=shops.children.find(m=>m.material.opacity<1);
  assert.equal(shops.children.length,5); // Node has no canvas sign atlas.
  assert.ok(shops.children.every(m=>m.isInstancedMesh));
  assert.equal(glass.count,fronts.reduce((sum,w)=>sum+bays(w),0));

  const finishes=new Set();
  for(const label of ['CAFÉ','GALERIE']){
    const wall=fronts.find(w=>w.shop.label===label);
    const {point}=shopFrame(wall);
    const bay=wall.width/bays(wall),door=wall.width/2;
    function at(offset,d,y){
      const [x,z]=point(door+offset,d);
      return new THREE.Vector3(x,y,z);
    }
    function front(offset,y){
      const origin=at(offset,1.6,y);
      const ray=new THREE.Raycaster(origin,at(offset,0,y).sub(origin).normalize(),0,1.6);
      return ray.intersectObjects(shops.children)[0];
    }
    const display=front(.42-bay,1.6),doorPane=front(.42,1.6);
    assert.equal(display.object,glass);
    assert.equal(doorPane.object,glass);
    assert.ok(doorPane.distance-display.distance>.2);
    for(const side of [-1,1]){
      const jamb=front(side*1.35,1.6);
      assert.ok(doorPane.distance-jamb.distance>.7);
      assert.ok(!jamb.object.material.transparent);
      const tone=new THREE.Color();
      jamb.object.getColorAt(jamb.instanceId,tone);
      finishes.add(tone.getHex());
      assert.ok(shops.blocked(...point(door+side*1.35,.95)));
      assert.ok(!shops.blocked(...point(door+side*1.35,1.35)));
    }
    assert.ok(!shops.blocked(...point(door,.95)));
    const entry=at(.42,.82,1);
    const down=new THREE.Raycaster(entry,new THREE.Vector3(0,-1,0));
    const step=down.intersectObjects(shops.children)[0].point.y-floorAt(entry.x,entry.z,true,true);
    assert.ok(step>=0 && step<=.021);
    const up=new THREE.Raycaster(entry,new THREE.Vector3(0,1,0));
    assert.ok(Math.abs(up.intersectObjects(shops.children)[0].point.y-2.82)<.001);
  }
  assert.equal(finishes.size,2);
  shops.dispose();
});

test('the arcade plan matches the tile, post footprints and raised roof seams',()=>{
  const plan=arcadePlan();
  assert.deepEqual(plan.map(w=>w.shop.index),[2,3,4,5,9,10,11]);
  assert.equal(plan.flatMap(arcadePosts).length,29);
  const shops=shopArcades(fronts);
  const down=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  function hit([x,z],y){
    down.ray.origin.set(x,y,z);
    return down.intersectObjects(shops.children)[0].point.y;
  }
  for(const {a,b,width,shop} of plan){
    const wall=fronts.find(w=>w.shop.index===shop.index);
    assert.equal(wall.width,width);
    assert.deepEqual([a.x,a.z,b.x,b.z],[wall.a.x,wall.a.z,wall.b.x,wall.b.z]);
    const {point}=shopFrame(wall);
    for(const u of arcadePosts(wall)){
      assert.ok(shops.blocked(...point(u,2.99)));
      assert.ok(!shops.blocked(...point(u,2.2)));
    }
    const bay=width/bays(wall);
    const sheet=hit(point(.5*bay,1.6),5);
    assert.ok(sheet>3.77);
    assert.ok(hit(point(bay,1.6),5)>sheet+.02);
    assert.ok(hit(point(.5*bay,3.25),5)>sheet+.02);
  }
  const bookshop=fronts.find(w=>w.shop.index===0);
  const {point}=shopFrame(bookshop);
  assert.ok(Math.abs(hit(point(bookshop.width/2,1.6),5)-3.77)<.001);
  shops.dispose();
});
