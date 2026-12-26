import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ARCH_DISTANCE} from '../src/alignment.js';
import {buildArchSculpture, porticoBlocked} from '../src/arch-sculpture.js';

const stone = [];
const bronze = [];
function collector(list) {
  return (geometry, x, y, z, tone) => {
    assert.ok([x, y, z, tone].every(Number.isFinite));
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, y, z);
    mesh.updateMatrixWorld();
    list.push(mesh);
  };
}
function build(stone, bronze, options) {
  const add = collector(stone);
  buildArchSculpture({
    add,
    bronze: collector(bronze),
    box: (x, y, z, w, h, d, tone) => add(new THREE.BoxGeometry(w, h, d), x, y, z, tone),
    drum: (x, y, z, r, h, tone, n) => add(new THREE.CylinderGeometry(r, r, h, n), x, y, z, tone),
  }, options);
}
build(stone, bronze);

test('both porticos leave through bays, with collision at individual feet and the returns', () => {
  for (const side of [-1, 1]) {
    for (const [position, blocked] of [[0, false], [2.8, true], [10, false], [18.4, true],
      [20.8, true], [27.4, false], [31.2, true], [36.4, true], [45.8, true], [48.5, false]]) {
      for (const x of [-position, position]) {
        const z = ARCH_DISTANCE + side * 80;
        const ray = new THREE.Raycaster(new THREE.Vector3(x, 1, z), new THREE.Vector3(0, 0, -side), 0, 30);
        assert.equal(ray.intersectObjects(stone).length > 0, blocked, `geometry at ${x}, ${side}`);
        assert.equal(porticoBlocked(x, ARCH_DISTANCE + side * 65), blocked, `collision at ${x}, ${side}`);
      }
    }
    assert.ok(porticoBlocked(4.38, ARCH_DISTANCE + side * 65));
    assert.ok(!porticoBlocked(4.40, ARCH_DISTANCE + side * 65));
    assert.ok(!porticoBlocked(5.2, ARCH_DISTANCE + side * 61));
    assert.ok(!porticoBlocked(45.8, ARCH_DISTANCE + side * 67.79));
  }
});

test('Sep. 286 shows a pair of arched passages and statues at both ends', () => {
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=side*27.4, z=ARCH_DISTANCE+end*61.2;
    const ray=new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,1,0));
    const cap=ray.intersectObjects(stone)[0];
    assert.ok(Math.abs(cap.point.y-10.79)<.1);
    assert.ok(!porticoBlocked(x,z));
    assert.ok(porticoBlocked(x+4,z));
    assert.ok(bronze.some(m=>Math.abs(m.position.x-x)<3 && Math.abs(m.position.z-z)<3 && m.position.y>19));
  }
});

test('attic figures use the separate bronze collector and both faces have carved stone', () => {
  const count = bronze.length;
  assert.ok(count > 100);
  assert.ok(bronze.filter(mesh => mesh.position.y >= 118).length > 100);
  assert.ok(bronze.every(mesh => mesh.position.y >= 118 || (mesh.position.y >= 19 && mesh.position.y < 33)));
  assert.equal(stone.filter(mesh => mesh.position.y > 117).length, 4);
  for (const side of [-1, 1]) {
    assert.ok(bronze.some(mesh => side * (mesh.position.z - ARCH_DISTANCE) > 0));
    for (const x of [-64.7, 64.7]) {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 16, ARCH_DISTANCE + side * 70),
        new THREE.Vector3(0, 0, -side), 0, 15);
      assert.ok(ray.intersectObjects(stone).length > 0);
    }
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const from = new THREE.Vector3(x * 99, 22.64, ARCH_DISTANCE + z * 74);
    const towardCorner = new THREE.Vector3(x * 83.24, 22.64, ARCH_DISTANCE + z * 58.23).sub(from).normalize();
    const hit = new THREE.Raycaster(from, towardCorner, 0, 25).intersectObjects(stone)[0];
    assert.ok(hit, `corner ${x}, ${z}`);
  }
});
