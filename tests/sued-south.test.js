import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSouth,
  SOUTH_ENTRANCE_HALF_WIDTH,
  SOUTH_ENTRANCE_Z,
  SOUTH_TERMINAL_COLLIDERS,
} from '../src/sued-south.js';

const solids = [];
const addBounds = (minX, maxX, minY, maxY, minZ, maxZ, material) => {
  solids.push({ minX, maxX, minY, maxY, minZ, maxZ, material });
};
buildSouth({
  box(x, y, z, w, h, d, material) {
    addBounds(x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2, material);
  },
  add(geometry, x, y, z, material) {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    addBounds(x + min.x, x + max.x, y + min.y, y + max.y, z + min.z, z + max.z, material);
    geometry.dispose();
  },
});

function intersectsPlan(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function isClear(minX, maxX, minY, maxY, minZ, maxZ) {
  const volume = { minX, maxX, minZ, maxZ };
  const obstruction = solids.find(solid =>
    solid.minY < maxY && solid.maxY > minY && intersectsPlan(solid, volume),
  );
  assert.equal(obstruction, undefined, JSON.stringify(obstruction));
}

test('keeps the center opening connected to the concourse and forecourt', () => {
  assert.equal(SOUTH_ENTRANCE_Z, 442);
  assert.ok(SOUTH_ENTRANCE_HALF_WIDTH >= 3.5);
  isClear(-3.5, 3.5, 0.5, 6, 380, 481);
  isClear(-26, 26, 0.5, 6, 380, 382);
  isClear(-48, 48, 0.5, 60, 445, 481);
  assert.ok(SOUTH_TERMINAL_COLLIDERS.every(collider =>
    !intersectsPlan(collider, { minX: -3.5, maxX: 3.5, minZ: 380, maxZ: 481 }),
  ));
});

test('retains four clear courts, each bounded by building fabric', () => {
  for (const [minX, maxX] of [[-177, -136], [-110, -69], [69, 110], [136, 177]]) {
    isClear(minX, maxX, 1, 65, 414, 451);
    const court = { minX, maxX, minZ: 414, maxZ: 451 };
    assert.ok(SOUTH_TERMINAL_COLLIDERS.every(collider => !intersectsPlan(collider, court)));
    for (const z of [409, 459]) {
      assert.ok(solids.some(solid =>
        solid.material === 'stone' && solid.maxY > 28 &&
        intersectsPlan(solid, { minX, maxX, minZ: z, maxZ: z + 0.5 }),
      ));
    }
  }
});

test('builds the stepped south skyline within the station envelope', () => {
  assert.ok(solids.length < 11_000);
  assert.equal(Math.min(...solids.map(solid => solid.minZ)), 380);
  assert.ok(Math.max(...solids.map(solid => solid.maxZ)) <= 484);
  assert.equal(Math.max(...solids.map(solid => solid.maxY)), 60);
  for (const side of [-1, 1]) {
    assert.ok(solids.some(solid => solid.minZ >= 476 && solid.maxY > 33 &&
      (side === 1 ? solid.minX > 50 : solid.maxX < -50)));
    assert.ok(solids.some(solid => solid.material === 'glass' && solid.minZ > 401 &&
      solid.maxZ < 405 && solid.minY > 34 && solid.maxY > 50 &&
      (side === 1 ? solid.minX > 50 : solid.maxX < -50)));
  }
});
