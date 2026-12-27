import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ARCH_DISTANCE} from '../src/alignment.js';
import {archFinish} from '../src/arch-finish.js';

const parent=new THREE.Group();
const plain=new THREE.MeshBasicMaterial({vertexColors:true});
const arch=archFinish(parent,(geometry,x,y,z)=>{
  const flat=geometry.index?geometry.toNonIndexed():geometry;
  const colors=new Float32Array(flat.attributes.position.count*3).fill(.5);
  flat.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return flat.translate(x,y,z);
},plain);
const [stone,bronze]=parent.children;

test('the distant arch skips only the figure range, including its night wash',()=>{
  const camera=new THREE.PerspectiveCamera(45);
  const wash=stone.children[0].geometry;
  parent.position.set(-1445,0,-235);
  parent.rotation.y=-.046;
  const at=distance=>{
    camera.position.copy(parent.localToWorld(new THREE.Vector3(0,17,ARCH_DISTANCE-distance)));
    arch.update(camera);
    assert.equal(wash.drawRange.count,stone.geometry.drawRange.count);
    return stone.geometry.drawRange.count;
  };
  const reduced=at(1300);
  assert.ok(reduced>0 && reduced%3===0);
  assert.ok(stone.geometry.index.count-reduced>300000);
  assert.equal(stone.geometry.index,wash.index);
  assert.ok(stone.geometry.attributes.position.count<stone.geometry.index.count*.65);
  assert.equal(bronze.geometry.drawRange.count,Infinity);
  assert.equal(at(1060),reduced);
  camera.zoom=2;
  assert.equal(at(1300),Infinity);
  camera.zoom=1;
  assert.equal(at(1060),Infinity);
  assert.equal(at(240),Infinity);
  parent.position.set(0,0,0);
  parent.rotation.y=0;
});

test('both epochs share the same masonry, with separate masonry and bronze finishes',()=>{
  const geometry=stone.geometry;
  arch.finish(1942,true);
  const [freshStone,castBronze]=[stone.material,bronze.material];
  arch.finish(2026,true);
  for(const [mesh,fresh] of [[stone,freshStone],[bronze,castBronze]]){
    assert.notDeepEqual(mesh.material.map.image.data,fresh.map.image.data);
    assert.equal(mesh.material.map,mesh.material.sunlit.map);
    assert.ok(mesh.material.sunlit.roughness>fresh.sunlit.roughness);
  }
  assert.ok(bronze.material.sunlit.metalness<castBronze.sunlit.metalness);
  assert.equal(stone.geometry,geometry);
  arch.finish(2026,false);
  assert.equal(stone.material,plain);
  assert.equal(bronze.material,plain);
  arch.finish(1942,true);
  assert.equal(stone.material,freshStone);
  assert.equal(bronze.material,castBronze);
});

test('coffer surfaces keep longitudinal grain across the barrel crown',()=>{
  const {position,normal,uv}=stone.geometry.attributes;
  let samples=0;
  for(let j=0;j<stone.geometry.index.count;j+=3){
    const i=stone.geometry.index.getX(j);
    if(Math.abs(position.getX(i))>2||Math.abs(position.getZ(i)-ARCH_DISTANCE)>45
      ||position.getY(i)<84.8||position.getY(i)>86||normal.getY(i)>-.95)continue;
    assert.ok(Math.abs(uv.getX(i)-(position.getZ(i)-ARCH_DISTANCE)/9)<1e-5);
    samples++;
  }
  assert.ok(samples>12);
});

test('switching epoch while lights are on immediately updates the wash',()=>{
  const light=stone.children[0];
  arch.finish(1942,true);
  arch.light('night');
  assert.equal(light.visible,true);
  assert.equal(light.material.color.getHex(),0xffdeb5);
  arch.finish(2026,true);
  assert.equal(light.material.color.getHex(),0xc2eaff);
  assert.equal(light.material.opacity,.97);
  arch.light('day');
  assert.equal(light.visible,false);
});
