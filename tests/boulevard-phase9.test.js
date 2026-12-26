import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {pointOnAxis} from '../src/scenario.js';
import {addGermaniaFacades} from '../src/germania-facades.js';
import {lamps,groves,seats} from '../src/boulevard-street.js';
import {sideStreets,beds,squareBases} from '../src/boulevard-public-realm.js';

test('the arch survey keeps the far boulevard windows and courts visible',()=>{
  const update=addGermaniaFacades(new THREE.Group(),new THREE.MeshBasicMaterial());
  const camera=new THREE.PerspectiveCamera();
  const p=pointOnAxis(5100,12);
  camera.position.set(p.x,716,p.z);
  update(camera);
  const parts=update.group.children.filter(m=>m.name.startsWith('Boulevard south'));
  assert.ok(parts.length>2);
  assert.ok(parts.every(m=>m.visible));
  camera.position.y=5000;
  update(camera);
  assert.ok(parts.every(m=>!m.visible));
});

test('side streets and planted squares have clear margins around their furniture',()=>{
  assert.equal(sideStreets.length,12);
  for(const r of [...sideStreets,...beds,...squareBases]){
    for(const [x,z] of [...lamps,...groves,...seats]){
      assert.ok(Math.abs(x-r.x)>=r.w/2+2 || Math.abs(z-r.z)>=r.d/2+2,JSON.stringify({x,z,r}));
    }
  }
});
