import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {precinctStages} from '../src/germania.js';

test('the northern precinct is usable before southern detail and retains active settings',()=>{
  const project=new THREE.Group();
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  const stages=precinctStages(project,material,{compact:true,progressive:true});
  let available=stages.next();
  while(!available.done && typeof available.value==='string')available=stages.next();

  assert.equal(available.done,false);
  const {precincts}=available.value;
  assert.equal(project.children[0],precincts);
  const hall=precincts.getObjectByName('Große Halle · exterior');
  const ornaments=['Portico eagles','Corner quadrigas'].map(name=>hall.getObjectByName(name));
  assert.ok(hall.getObjectByName('Seamed dome').visible);
  assert.ok(hall.getObjectByName('Portico steps').visible);
  assert.ok(hall.getObjectByName('Drapes').visible);
  assert.ok(ornaments.every(mesh=>!mesh.visible));
  assert.ok(precincts.squareBase.geometry.attributes.position.count>0);
  assert.equal(precincts.getObjectByName('Boulevard · massing'),undefined);
  assert.deepEqual(precincts.districtStats(),{arch:'envelope',station:'envelope'});

  precincts.setPotsdamer(true);
  precincts.setHall(2026,true);
  precincts.setArchLight('night');
  precincts.updateBoulevard(new THREE.PerspectiveCamera(),true);

  let complete=stages.next();
  while(!complete.done)complete=stages.next();
  assert.equal(complete.value,precincts);
  for(const mesh of ornaments){
    assert.equal(hall.getObjectByName(mesh.name),mesh);
    assert.ok(mesh.visible);
    assert.ok(mesh.geometry.attributes.position.count>0);
  }
  assert.equal(typeof precincts.updateOrnaments,'function');

  const massing=precincts.getObjectByName('Boulevard · massing');
  const glass=precincts.children.find(mesh=>mesh.name.startsWith('Boulevard · glass/'));
  assert.ok(massing.geometry.attributes.position.count>0);
  assert.equal(massing.material,precincts.material);
  assert.equal(precincts.context.children[0].visible,false);
  assert.equal(glass.material.sunlit.emissive.getHex(),0x604832);
  precincts.setHall(1942,false);
  assert.equal(massing.material,material);
  assert.equal(glass.material,material);
});
