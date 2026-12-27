import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {northRail} from '../src/north-rail.js';

const parent = new THREE.Group();
const update = northRail(parent);
const rail = parent.children[0];
const get = name => rail.getObjectByName(`Nordbahnhof ${name}`);

test('transverse rails reach both district edges while the hall covers the central band', () => {
  const {geometry} = get('standard-gauge through tracks');
  assert.equal(geometry.boundingBox.min.x, -464);
  assert.equal(geometry.boundingBox.max.x, 464);
  const vertices = geometry.attributes.position;
  const centres = [];
  for (let i = 0; i < vertices.count; i += 48) {
    centres.push((vertices.getZ(i) + vertices.getZ(i + 1)) / 2);
  }
  assert.equal(centres.length, 32);
  for (let i = 0; i < centres.length; i += 2) {
    assert.ok(Math.abs(centres[i + 1] - centres[i] - 1.435) < .001);
  }
  const roof = get('barrel roofs').geometry.boundingBox;
  assert.equal(roof.min.x, -190);
  assert.equal(roof.max.x, 190);
  assert.ok(roof.min.y > 24);
});

test('service drive carriageways stay clear below the rail deck', () => {
  const bridge = get('rail viaduct and drive openings');
  bridge.updateMatrixWorld(true);
  for (const x of [-356.5, -347, -337.5, 337.5, 347, 356.5]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 4.5, -1385), new THREE.Vector3(0, 0, -1), 0, 230);
    assert.deepEqual(ray.intersectObject(bridge), []);
  }
});

test('era switching selects one consist group and night lighting is reversible', () => {
  const historical = get('· 1942 railway');
  const modern = get('· 2026 railway');
  const oldLamps = historical.getObjectByName('Nordbahnhof platform lamp lenses').material;
  const newLamps = modern.getObjectByName('Nordbahnhof platform lamp lenses').material;
  assert.equal(historical.visible, true);
  assert.equal(modern.visible, false);
  update(true, 'night');
  assert.equal(historical.visible, false);
  assert.equal(modern.visible, true);
  assert.ok(newLamps.sunlit.emissiveIntensity > .7);
  assert.equal(newLamps.color.getHex(), 0xffe9c1);
  update(false, 'night');
  assert.equal(oldLamps.color.getHex(), 0xffb475);
  update(false, 'day');
  assert.equal(oldLamps.sunlit.emissiveIntensity, 0);
});

test('rail scene remains batched and all geometry stays inside the designated band', () => {
  let vertices = 0;
  let drawCalls = 0;
  rail.traverse(object => {
    if (!object.isMesh) return;
    vertices += object.geometry.attributes.position.count;
    drawCalls++;
    if(object.isInstancedMesh){
      object.computeBoundingBox();
      assert.equal(object.count,421*16);
    }
    const {min, max} = object.isInstancedMesh?object.boundingBox:object.geometry.boundingBox;
    assert.ok(min.x >= -464 && max.x <= 464);
    assert.ok(min.z >= -1600.01 && max.z <= -1391.99);
  });
  assert.ok(vertices < 210_000);
  assert.ok(drawCalls <= 16);
});
