import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {historicSquare} from '../src/historic-square.js';

const forecourtName='Großer Platz · continuous forecourt paving';
const drainageName='Großer Platz · longitudinal drainage';

function sample(surfaces,x,z){
  const origin=new THREE.Vector3(x,5,z);
  return new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0)).intersectObjects(surfaces,false);
}

test('both years have edge-to-edge slabs with the same level and metric joints through the galleries',()=>{
  const {group,civicPaving,setMaterials}=historicSquare();
  const eras=[[group.children[0],group.getObjectByName(forecourtName)],
    [civicPaving,civicPaving.getObjectByName(forecourtName)]];
  group.updateMatrixWorld();
  civicPaving.updateMatrixWorld();
  for(const enabled of [true,false]){
    setMaterials(enabled);
    for(const surfaces of eras){
      for(const z of [157.9,158.1,168.31,179.9,180.1,184.27,200.1]){
        for(const x of [-230.71,-195.27,-80.1,.37,102.28,189.3,208.4]){
          const hits=sample(surfaces,x,z);
          assert.equal(hits.length,1,`single surface at ${x},${z}`);
          const [hit]=hits;
          assert.ok(Math.abs(hit.point.y-.54)<1e-6);
          assert.ok(Math.abs(hit.uv.x-x)<1e-6);
          assert.ok(Math.abs(hit.uv.y-z)<1e-6);
        }
      }
      const tints=[157.9,158.1,179.9,180.1,184.27].map(z=>{
        const [hit]=sample(surfaces,.37,z);
        const {geometry}=hit.object;
        return Array.from(geometry.attributes.color.array.slice(3*hit.face.a,3*hit.face.a+3));
      });
      for(const tint of tints)assert.deepEqual(tint,tints[0]);
    }
  }
});

test('the paired bands and drainage continue around the corners and keep the axial and transverse walks open',()=>{
  const {group,civicPaving}=historicSquare();
  for(const [root,mainFloor] of [[group,group.children[0]],[civicPaving,civicPaving]]){
    root.updateMatrixWorld();
    const floors=[mainFloor,root.getObjectByName(forecourtName)];
    const drain=root.getObjectByName(drainageName);
    for(const [x,z] of [[-178,157.91],[-197.5,169],[-217,181.17],[178,157.91],[184.5,169],[191,181.17]]){
      const [band]=sample(floors,x+Math.sign(x)*1.2,z);
      const {color}=band.object.geometry.attributes;
      const [field]=sample(floors,1.37,z);
      const fieldColor=field.object.geometry.attributes.color;
      assert.ok(color.getX(band.face.a)<fieldColor.getX(field.face.a));
      const [slot]=sample([drain],x,z);
      assert.ok(slot.point.y>.54&&slot.point.y<=.55+1e-6);
    }
    for(const [x,z] of [[0,169],[0,182],[-217,281],[191,281],[-217,263],[191,263]]){
      assert.equal(sample([drain],x,z).length,0);
    }
  }
});

test('the gardens cut through modern granite only while the pavilion is enabled',()=>{
  const {group,civicPaving,setGardens}=historicSquare();
  const original=group.getObjectByName(forecourtName);
  const contemporary=civicPaving.getObjectByName(forecourtName);
  for(const enabled of [true,false,true]){
    setGardens(enabled);
    for(const x of [-105,105])for(const z of [22,94]){
      assert.ok(sample([original],x,z).length);
      assert.equal(sample([contemporary],x,z).length===0,enabled);
      assert.ok(sample([contemporary],0,z).length);
    }
  }
});
