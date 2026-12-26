import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ARCH_DISTANCE, AXIS_ANGLE, AXIS_LENGTH, pointOnAxis} from '../src/alignment.js';
import {boulevardBlocks} from '../src/boulevard-plan.js';
import {courts, wings} from '../src/precincts.js';
import {archBlocked, buildTriumphbogen, triumphbogen} from '../src/triumphbogen.js';
import {advance, walkerCollision} from '../src/walking.js';

const meshes = [];
function add(geometry, x, y, z) {
  const mesh = new THREE.Mesh(geometry);
  mesh.position.set(x, y, z);
  mesh.updateMatrixWorld();
  meshes.push(mesh);
}
buildTriumphbogen({
  add,
  box: (x, y, z, w, h, d) => add(new THREE.BoxGeometry(w, h, d), x, y, z),
});

test('the completed arch, including projecting details, fits the published envelope', () => {
  const bounds = new THREE.Box3();
  for (const mesh of meshes) bounds.expandByObject(mesh);
  for (const [actual, expected] of [
    [bounds.min.x, -85],
    [bounds.max.x, 85],
    [bounds.min.z, ARCH_DISTANCE - 59.5],
    [bounds.max.z, ARCH_DISTANCE + 59.5],
    [bounds.min.y, 0],
    [bounds.max.y, 117],
  ]) {
    assert.ok(Math.abs(actual - expected) < 1e-6);
  }
});

test('both axial sightlines pass at eye height and hit above the barrel vault', () => {
  const {span, spring} = triumphbogen;
  for (const dir of [-1, 1]) {
    const hits = (x, y) => new THREE.Raycaster(
      new THREE.Vector3(x, y, ARCH_DISTANCE - dir * 90),
      new THREE.Vector3(0, 0, dir),
    ).intersectObjects(meshes);
    assert.equal(hits(0, 1.68).length, 0);
    assert.equal(hits(span / 2 - 1, 1.68).length, 0);
    assert.ok(hits(span / 2 + 1, 1.68).length > 0);
    assert.equal(hits(0, spring + span / 2 - 1).length, 0);
    assert.ok(hits(0, spring + span / 2 + 1).length > 0);
  }
  const upward = new THREE.Raycaster(
    new THREE.Vector3(0, 1.68, ARCH_DISTANCE),
    new THREE.Vector3(0, 1, 0),
  );
  assert.ok(Math.abs(upward.intersectObjects(meshes)[0].point.y - spring - span / 2) < 1e-6);
});

test('walking can cross both portals and bypass the piers on either side', () => {
  const {span, width, depth} = triumphbogen;
  for (const dv of [-depth / 2, 0, depth / 2]) {
    for (const side of [-1, 1]) {
      const z = ARCH_DISTANCE + dv;
      assert.equal(archBlocked(0, z), false);
      assert.equal(archBlocked(side * (span / 2 - .34), z), false);
      assert.equal(archBlocked(side * (span / 2 - .32), z), true);
      assert.equal(archBlocked(side * (width / 2 + .32), z), true);
      assert.equal(archBlocked(side * (width / 2 + .34), z), false);
    }
  }
  assert.equal(archBlocked(60, ARCH_DISTANCE - depth / 2 - .34), false);
});

test('terminal blocks and station structures leave the arch and south approach clear', () => {
  const {width, depth} = triumphbogen;
  const west = boulevardBlocks.find(block => block.name === 'W13');
  const east = boulevardBlocks.find(block => block.name === 'E16');
  assert.ok(Math.max(...west.outer.map(([x]) => x)) < -width / 2);
  assert.ok(Math.min(...east.outer.map(([x]) => x)) > width / 2);
  const front = ARCH_DISTANCE + depth / 2;
  const station = AXIS_LENGTH - 90;
  assert.equal(station - front, 800);
  const forecourt = courts.find(court => court.x === 0 && court.d === 800);
  assert.ok(forecourt);
  for (const {x,z,w,d} of wings) {
    if (z + d / 2 <= front || z - d / 2 >= station) continue;
    assert.ok(Math.abs(x) - w / 2 > forecourt.w / 2);
  }
  for (const modern of [false, true]) {
    const blocked = walkerCollision({germania: true, modern, trees: true});
    const start = ARCH_DISTANCE - 150;
    const end = station - 1;
    const pose = {...pointOnAxis(start), yaw: Math.PI - AXIS_ANGLE};
    const frameCount = Math.floor((end - start) / .8);
    for (let i = 0; i < frameCount; i++) {
      assert.ok(advance(pose, 0, 1, .1, true, blocked, true, modern));
    }
    const destination = pointOnAxis(start + frameCount * .8);
    assert.ok(Math.hypot(destination.x - pose.x, destination.z - pose.z) < .01);
  }
});

test('the barrel coffers and flank niches have geometric depth', () => {
  const {bodyDepth, bodyWidth, spring} = triumphbogen;
  const angle = Math.PI * 9.5 / 20;
  const direction = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
  const vaultHit = z => new THREE.Raycaster(
    new THREE.Vector3(0, spring, ARCH_DISTANCE + z), direction,
  ).intersectObjects(meshes)[0];

  const rim = vaultHit(0);
  const firstStep = vaultHit(.5);
  const secondStep = vaultHit(.75);
  const field = vaultHit(bodyDepth / 24);
  assert.equal(rim.object.geometry.name, 'Triumphbogen · vault rim');
  assert.equal(field.object.geometry.name, 'Triumphbogen · vault field');
  assert.ok(firstStep.distance - rim.distance > .15);
  assert.ok(secondStep.distance - firstStep.distance > .23);
  assert.ok(field.distance - secondStep.distance > .30);

  for (const face of [-1, 1]) {
    const flankHit = z => new THREE.Raycaster(
      new THREE.Vector3(face * 100, 38, ARCH_DISTANCE + z),
      new THREE.Vector3(-face, 0, 0),
    ).intersectObjects(meshes)[0];

    const backing = flankHit(0);
    const surround = flankHit(10);
    assert.equal(backing.object.geometry.name, 'Triumphbogen · flank niche');
    assert.equal(surround.object.geometry.name, 'Triumphbogen · flank niche');
    assert.ok(surround.distance < backing.distance - 1);
    assert.ok(Math.abs(backing.point.x) > bodyWidth / 2);
  }
});

test('the battered piers slope on the flank and front while the opening stays vertical', () => {
  for (const side of [-1, 1]) {
    const flank = y => new THREE.Raycaster(new THREE.Vector3(side * 95, y, ARCH_DISTANCE),
      new THREE.Vector3(-side, 0, 0)).intersectObjects(meshes)[0];
    const front = y => new THREE.Raycaster(new THREE.Vector3(65, y, ARCH_DISTANCE + side * 70),
      new THREE.Vector3(0, 0, -side)).intersectObjects(meshes)[0];
    const jamb = y => new THREE.Raycaster(new THREE.Vector3(0, y, ARCH_DISTANCE),
      new THREE.Vector3(side, 0, 0)).intersectObjects(meshes)[0];
    for (const outer of [flank, front]) {
      const foot = outer(2.5);
      const shoulder = outer(8.1);
      assert.equal(foot.object.geometry.name, 'Triumphbogen · battered plinth');
      assert.ok(shoulder.distance - foot.distance > 2);
    }
    assert.ok(Math.abs(jamb(2.5).distance - 44) < 1e-6);
    assert.ok(Math.abs(jamb(8.1).distance - 44) < 1e-6);
  }
});
