import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {boulevardBlocks,boulevardConflict} from '../src/boulevard-plan.js';
import {boulevardBuildings,boulevardFronts} from '../src/boulevard-fronts.js';
import {addGermaniaFacades} from '../src/germania-facades.js';

test('boulevard study gives each visible lot a principal face with clearance',()=>{
  const fronts=boulevardBlocks.map(boulevardFronts);
  assert.equal(fronts.length,34);
  assert.equal(boulevardBlocks.flatMap(b=>b.holes).length,78);
  assert.ok(fronts.every(f=>f.some(face=>face.role==='street')));
  const entrances=fronts.flat().filter(f=>f.entry);
  assert.equal(entrances.length,27);
  for(const {x,z,angle,role} of entrances){
    assert.equal(role,'street');
    assert.equal(boulevardConflict(x+3*Math.sin(angle),z+3*Math.cos(angle),1.7,1.7,true),false);
  }
  assert.deepEqual(boulevardBuildings(true),boulevardBlocks.filter(block=>block.name!=='E11'));
});

test('boulevard glazing roles and aperture locations survive simplification',()=>{
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  const update=addGermaniaFacades(new THREE.Group(),material);
  const camera=new THREE.PerspectiveCamera();
  update.group.updateMatrixWorld();
  const bays=update.group.children.filter(mesh=>mesh.name==='Boulevard south · façade bays');
  const openingPositions=geometry=>{
    const {pane,position}=geometry.attributes;
    const points=[];
    for(let i=0;i<pane.count;i++)if(pane.getX(i)){
      points.push([pane.getX(i),position.getX(i),position.getY(i),position.getZ(i)]);
    }
    return points;
  };
  const roles=new Set();
  for(const mesh of bays){
    camera.position.copy(mesh.boundingSphere.center);
    update.group.localToWorld(camera.position);
    update(camera);
    const near=mesh.geometry,openings=openingPositions(near);
    camera.position.y+=900;
    update(camera);
    const far=mesh.geometry;
    assert.ok(far.attributes.position.count<near.attributes.position.count);
    assert.deepEqual(openingPositions(far),openings);
    for(const [role] of openings)roles.add(role);
  }
  assert.deepEqual([...roles].sort(),[2,3,4]);
  for(const name of ['roofs','courts']){
    assert.equal(update.group.getObjectByName('Boulevard south · '+name).userData.bays,undefined);
  }
});
