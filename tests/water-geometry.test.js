import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,MeshBasicMaterial} from 'three';
import {landscapeVertices} from '../src/geography.js';
import {buildNorth} from '../src/north.js';
import {waterBounds} from '../src/water-geometry.js';

test('basemap flow follows the water vertices when the draw range is partitioned',()=>{
  const xy=new Int16Array([5000,0,5005,5,5010,0,0,0,15,0,15,5]);
  const {vertices,centreCount,flow}=landscapeVertices(xy,-.07,true,[0,0,0,64,64,64]);
  assert.equal(centreCount,3);
  assert.deepEqual(Array.from(flow.filter((_,i)=>i%2)),[1,1,1,0,0,0]);
  assert.equal(waterBounds(vertices).length,2);
  assert.equal(readFileSync(new URL('../public/data/water-flow.bin',import.meta.url)).length*4,
    readFileSync(new URL('../public/data/water.bin',import.meta.url)).length);
});

test('only exposed project waterways have flow, and the basin tapers at the quays',()=>{
  const project=new Group();
  buildNorth(project,new MeshBasicMaterial());
  const marked=[];
  project.traverse(mesh=>{if(mesh.userData.waterKind)marked.push(mesh)});
  assert.equal(marked.length,7);
  const gardens=marked.filter(mesh=>mesh.userData.waterKind==='garden');
  assert.equal(gardens.length,4);
  assert.ok(gardens.every(mesh=>!mesh.parent.visible));
  const basin=marked.find(mesh=>mesh.userData.waterKind==='basin');
  const {position,waterEdge,waterFlow}=basin.geometry.attributes;
  assert.equal(waterEdge.getX(0),0);
  assert.equal(waterEdge.getX(Math.floor(position.count/2)),1);
  assert.ok(waterFlow.getX(0)<0 && waterFlow.getY(0)<0);
  for(const mesh of marked){
    assert.equal(mesh.userData.waterBounds.length,1);
    assert.ok(mesh.geometry.boundingSphere.radius>0);
    const {waterFlow}=mesh.geometry.attributes;
    for(let i=0;i<waterFlow.count;i++){
      assert.ok(Math.abs(Math.hypot(waterFlow.getX(i),waterFlow.getY(i))-1)<1e-6);
    }
  }
  const rivers=marked.filter(mesh=>mesh.userData.waterKind==='river');
  assert.ok(rivers.every(mesh=>mesh.geometry.attributes.waterFlow.getX(0)<0));
  assert.ok(rivers.every(mesh=>new Set(mesh.geometry.attributes.waterFlow.array).size>4));
  assert.ok(rivers[1].userData.waterBounds[0].max.x<rivers[0].userData.waterBounds[0].min.x);
});
