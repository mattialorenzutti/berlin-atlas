import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {dome,hallExterior,steps,rampProfile,treadEdge} from '../src/hall-exterior.js';

test('changing exterior finishes preserves the dome, summit and model mode',()=>{
  const model=new THREE.MeshBasicMaterial({vertexColors:true});
  const {group,update}=hallExterior(model);
  const roof=group.getObjectByName('Seamed dome');
  const ramps=group.getObjectByName('Side ramps');
  const bounds=new THREE.Box3().setFromObject(roof);
  assert.equal(bounds.max.x,dome.radius);
  assert.equal(bounds.min.y,dome.spring);
  assert.ok(Math.abs(bounds.max.y-dome.spring-dome.rise)<.001);
  assert.equal(new THREE.Box3().setFromObject(group).max.y,289);
  update(1942,true);
  assert.equal(ramps.parent.visible,false);
  const copper=roof.material.color.clone();
  update(2026,true);
  assert.equal(ramps.parent.visible,true);
  assert.ok(!copper.equals(roof.material.color));
  assert.ok(roof.material.sunlit.isMeshStandardMaterial);
  update(2026,false);
  group.traverse(o=>{
    if(!o.isMesh)return;
    assert.equal(o.material,model);
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  });
});

test('ramp runs, intermediate landings and stair meet the six-metre portico',()=>{
  const spans=rampProfile();
  let y=steps.floor,x=91;
  for(const span of spans){
    assert.equal(span.y,y);
    assert.equal(span.x,x);
    const slope=(span.top-span.y)/Math.abs(span.next-span.x);
    assert.ok(slope>=0 && slope<.05001);
    y=span.top;
    x=span.next;
  }
  assert.equal(x,91);
  assert.ok(Math.abs(y-6)<.0001);
  assert.equal(steps.count*steps.rise+steps.floor,6);
  assert.ok(treadEdge(steps.count)>167);
  assert.equal(steps.count%3,0);
});

test('copper oxidises and stone keeps matching relief and roughness across eras',()=>{
  const {group,update}=hallExterior(new THREE.MeshBasicMaterial());
  const material=name=>group.getObjectByName(name).material.sunlit;
  update(1942,true);
  const roof=material('Seamed dome'),walls=material('Ashlar walls');
  const {metalness,roughness}=roof;
  assert.equal(roof.normalMap.repeat.x,roof.map.repeat.x);
  assert.notEqual(walls.normalMap.image.data,walls.roughnessMap.image.data);
  assert.equal(walls.normalMap.image.width,walls.roughnessMap.image.width);
  assert.equal(walls.normalMap.colorSpace,THREE.NoColorSpace);
  assert.ok(material('Glazing').roughness<walls.roughness);
  update(2026,true);
  assert.ok(roof.metalness<metalness);
  assert.ok(roof.roughness>roughness);
  update(1942,true);
  assert.equal(roof.metalness,metalness);
});
