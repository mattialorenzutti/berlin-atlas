import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {landmarks} from '../src/landmarks.js';
import {reichstagBody} from '../src/reichstag.js';

function buildWallot(){
  const scene=new THREE.Scene();
  const update=landmarks(scene);
  const body=scene.children[1];
  return {body,roof:body.children[0],update};
}

test('Wallot assigns one stable occupancy per room and floor, including its fanlights',()=>{
  const first=buildWallot().body.geometry.attributes.wallotLight;
  const second=buildWallot().body.geometry.attributes.wallotLight;
  assert.deepEqual(first.array,second.array);
  assert.ok(first.array instanceof Float32Array);
  assert.equal(first.itemSize,4);

  let offset=0;
  const windows=[];
  reichstagBody((geo,x,y,z,color)=>{
    const count=geo.index?.count??geo.attributes.position.count;
    const occupancy=first.getX(offset);
    for(let i=offset;i<offset+count;i++){
      assert.equal(first.getX(i),occupancy);
      assert.equal(first.getY(i),0);
      assert.equal(first.getZ(i),0);
      assert.equal(first.getW(i),0);
    }
    offset+=count;
    if(color==='#3e5560'){
      assert.ok(occupancy>=0 && occupancy<1);
      windows.push({x,y,z,occupancy,arched:geo.type==='CircleGeometry'});
    }else assert.equal(occupancy,1);
  });
  assert.equal(offset,first.count);
  const plain=windows.filter(window=>!window.arched);
  assert.ok(new Set(plain.map(window=>window.occupancy)).size>100);
  assert.ok(plain.some(window=>window.occupancy<.2));
  assert.ok(plain.some(window=>window.occupancy>.8));
  const oneBay=plain.filter(window=>Math.abs(window.x+45.23)<.01 && window.z===34);
  assert.equal(oneBay.length,3);
  assert.equal(new Set(oneBay.map(window=>window.occupancy)).size,3);
  for(const [index,window] of windows.entries()){
    if(!window.arched)continue;
    const pane=windows[index-1];
    assert.ok(Math.hypot(window.x-pane.x,window.z-pane.z)<.09);
    assert.equal(window.occupancy,pane.occupancy);
  }
  const door=plain.filter(window=>window.y===8.68 && Math.abs(window.z)<2);
  assert.equal(door.length,2);
  assert.equal(door[0].occupancy,door[1].occupancy);
});

test('Wallot roof switching isolates the Foster mirror from both glazing systems',()=>{
  const {body,roof,update}=buildWallot();
  const current=roof.geometry;
  const camera=new THREE.PerspectiveCamera();
  update(camera,true);
  const historic=roof.geometry;
  assert.notEqual(current,historic);
  assert.equal(body.children[1].visible,false);
  update(camera,false);
  assert.equal(roof.geometry,current);
  assert.equal(body.children[1].visible,true);

  const modernAttributes=current.attributes;
  const modernRoles=new Set();
  const mirrorHeights=[];
  for(let i=0;i<modernAttributes.position.count;i++){
    const role=modernAttributes.wallotLight.getY(i);
    modernRoles.add(role);
    if(role===3){
      const {position}=modernAttributes;
      assert.ok(Math.hypot(position.getX(i),position.getZ(i))<6.001);
      assert.equal(modernAttributes.parliamentSurface.getW(i),1);
      mirrorHeights.push(position.getY(i));
    }else assert.equal(modernAttributes.parliamentSurface.getW(i),2);
  }
  assert.deepEqual(modernRoles,new Set([2,3]));
  assert.ok(Math.abs(Math.min(...mirrorHeights)-24.65)<.001);
  assert.ok(Math.abs(Math.max(...mirrorHeights)-45.65)<.001);

  const historicRoles=new Set();
  const historicFinishes=new Set();
  for(let i=0;i<historic.attributes.position.count;i++){
    historicRoles.add(historic.attributes.wallotLight.getY(i));
    historicFinishes.add(historic.attributes.parliamentSurface.getW(i));
  }
  assert.deepEqual(historicRoles,new Set([1]));
  assert.deepEqual(historicFinishes,new Set([0,1,2]));
});

test('Wallot and the extension use local washes independent of the plaza perimeter',async()=>{
  const {applyNight}=await import('../src/night.js');
  const compile=kind=>{
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    applyNight(shader,{value:2},kind,null,null,{value:new THREE.Vector2(1,1)});
    return shader.fragmentShader;
  };
  for(const kind of ['parliament','wallotLink']){
    assert.doesNotMatch(compile(kind),/evening\(pos,faceN/);
  }
  for(const kind of ['chamberExterior','chamberWindow']){
    const shader=compile(kind);
    assert.doesNotMatch(shader,/evening\(pos,faceN/);
    assert.match(shader,/totalEmissiveRadiance\+=chamberWash\(diffuseColor.rgb,atlasInterior.y\)/);
  }
  assert.match(compile('bays'),/evening\(pos,faceN,diffuseColor.rgb\)/);
});
