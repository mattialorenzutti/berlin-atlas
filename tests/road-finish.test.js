import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {RUNDER_PLATZ} from '../src/alignment.js';
import {roadFinish} from '../src/street.js';
import {southApproach} from '../src/south-approach.js';
import {roadEdges} from '../src/road-edges.js';
import {apolloFountain} from '../src/apollo.js';

test('road meshes share one map and avenue-aligned metre coordinates across eras',()=>{
  const root=new THREE.Group(),approach=southApproach(root);
  approach.setMaterials(true);
  for(const year of [1942,2026]){
    approach.setYear(year);
    for(const kind of ['street','junction','ring','fillet']){
      const mesh=root.getObjectByName(kind);
      assert.equal(mesh.material,roadFinish());
      const {position,uv}=mesh.geometry.attributes;
      for(let i=0;i<position.count;i++){
        assert.equal(uv.getX(i),position.getX(i));
        assert.equal(uv.getY(i),-position.getZ(i));
      }
    }
  }
});

test('granite kerbs flank the circular carriageway without blocking radial streets',()=>{
  for(const modern of [false,true]){
    const mesh=roadEdges(modern);
    assert.ok(mesh.geometry.index.count<10000);
    const hit=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,3,RUNDER_PLATZ.z+z),
      new THREE.Vector3(0,-1,0)).intersectObject(mesh).length>0;
    for(const side of [-1,1]){
      assert.ok(hit(side*59,0));
      assert.ok(hit(side*86,0));
      assert.ok(!hit(side*72,0));
      assert.ok(!hit(15,side*85));
      for(const z of [-1,1])assert.ok(!hit(side*67,z*54));
    }
  }
});

test('Apollo lights follow the clock and bronze ages without leaking between years',()=>{
  const group=apolloFountain();
  const jets=group.getObjectByName('Four jet groups').material.sunlit;
  const cast=group.getObjectByName('Chariot and six dancers').material.sunlit;
  group.setLight('night',1942);
  const early=cast.color.getHex(),warm=jets.emissive.b;
  group.setLight('night',2026);
  assert.notEqual(cast.color.getHex(),early);
  assert.ok(jets.emissive.b>warm);
  group.setLight('day',1942);
  assert.equal(jets.emissive.getHex(),0);
  assert.equal(cast.color.getHex(),early);
});
