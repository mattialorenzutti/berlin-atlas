import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {districtElevations,streamElevations} from '../src/south-district-elevations.js';
import {districtPoint,districtWings} from '../src/south-district-plan.js';

function scene(){
  const parent=new T.Group();
  parent.position.set(-1450,0,-230);
  parent.rotation.y=-.047;
  const update=districtElevations(parent);
  const meshes=parent.children[0].children;
  const camera=new T.PerspectiveCamera();
  const centre=districtPoint(369,246);
  camera.position.copy(parent.localToWorld(new T.Vector3(centre.x,4,centre.z)));
  return {update,meshes,camera};
}

test('quarter roofs, window courses and 2026 fittings use bounded batches',()=>{
  const {update,meshes,camera}=scene();
  const category=kind=>meshes.filter(mesh=>mesh.name.includes(` · ${kind} · `));
  assert.ok(meshes.length<districtWings.length);
  const roofs=category('shell');
  assert.ok(roofs.length>1);
  assert.ok(roofs.some(mesh=>mesh.geometry.boundingBox.max.y>Math.max(...districtWings.map(({h})=>h))));
  assert.ok(meshes.every(({geometry})=>Number.isFinite(geometry.boundingSphere.radius)));
  assert.ok(meshes.reduce((count,mesh)=>count+mesh.geometry.index.count/3,0)<160_000);

  const storefronts=category('adaptations').concat(category('reusedGlazing'));
  assert.ok(storefronts.length>4);
  update(false,'day',camera);
  assert.ok(storefronts.every(mesh=>!mesh.visible));
  assert.ok(roofs.some(mesh=>mesh.visible));

  const occupied=category('occupied')[0].material.sunlit;
  assert.equal(occupied.emissiveIntensity,0);
  update(true,'night',camera);
  assert.ok(storefronts.some(mesh=>mesh.visible));
  assert.ok(occupied.emissiveIntensity>1);
  const modernEmission=occupied.emissive.getHex();
  update(false,'night',camera);
  assert.notEqual(occupied.emissive.getHex(),modernEmission);
  assert.ok(storefronts.every(mesh=>!mesh.visible));

  camera.position.x+=6000;
  update(true,'day',camera);
  assert.ok(meshes.every(mesh=>!mesh.visible));
  assert.equal(occupied.emissiveIntensity,0);
});

test('architectural surfaces keep the SW06 circular court centre open',()=>{
  const {meshes}=scene();
  const centre=districtPoint(285,204);
  for(const {geometry} of meshes){
    const position=geometry.attributes.position;
    for(let i=0;i<position.count;i++){
      const radius=Math.hypot(position.getX(i)-centre.x,position.getZ(i)-centre.z);
      assert.ok(radius>=38);
    }
  }
});

test('southern links render immediately and the first trip south builds identical detail in slices',()=>{
  const queue=[];
  let redraws=0;
  const create=parent=>streamElevations(parent,()=>redraws++,step=>queue.push(step));
  const north=new T.PerspectiveCamera(),south=new T.PerspectiveCamera();
  const {x,z}=districtPoint(369,246);
  south.position.set(x,4,z);
  const direct=new T.Group(),travel=new T.Group();
  create(direct)(true,'night',south);
  assert.equal(direct.children.length,1);
  const update=create(travel);
  north.position.z=1800;
  update(false,'day',north);
  assert.equal(queue.length,0);

  north.position.z++;
  update(false,'day',north);
  assert.equal(travel.children.length,0);
  assert.equal(queue.length,1);
  // An exhausted idle slot can still advance one unit, but must yield.
  const shortSlot={timeRemaining:()=>0};
  queue.shift()(shortSlot);
  update(true,'night',south);
  while(queue.length){
    assert.equal(queue.length,1);
    assert.equal(travel.children.length,0);
    queue.shift()(shortSlot);
  }
  assert.equal(redraws,1);
  assert.equal(travel.children.length,1);
  const expected=direct.children[0].children,actual=travel.children[0].children;
  assert.equal(expected.length,actual.length);
  for(const [i,mesh] of actual.entries()){
    const before=expected[i];
    assert.equal(mesh.name,before.name);
    assert.equal(mesh.visible,before.visible);
    assert.equal(mesh.material.sunlit.emissiveIntensity,before.material.sunlit.emissiveIntensity);
    assert.deepEqual(mesh.geometry.index.array,before.geometry.index.array);
    for(const key of ['position','color','normal']){
      assert.deepEqual(mesh.geometry.attributes[key].array,before.geometry.attributes[key].array);
    }
  }
  update(false,'day',north);
  update(false,'day',south);
  assert.equal(queue.length,0);
  assert.equal(travel.children.length,1);
});
