import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNorth, NORTH_ENTRY_POSTS } from '../src/sued-north.js';

function entrance() {
  const parts = [];
  buildNorth({
    box(x, y, z, width, height, depth, material) {
      parts.push({ x, y, z, width, height, depth, material });
    },
    add(geometry, x, y, z, material) {
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox;
      parts.push({
        x: x + (min.x + max.x) / 2,
        y: y + (min.y + max.y) / 2,
        z: z + (min.z + max.z) / 2,
        width: max.x - min.x,
        height: max.y - min.y,
        depth: max.z - min.z,
        material,
      });
    },
  });
  return parts;
}

function overlaps(min, max, center, size) {
  return center + size / 2 > min + 1e-7 && center - size / 2 < max - 1e-7;
}

test('the north facade keeps the axial arcade and the concourse open', () => {
  const parts = entrance();
  const passage = parts.filter(({ x, y, z, width, height, depth }) =>
    overlaps(-3.5, 3.5, x, width) &&
    overlaps(.45, 6, y, height) &&
    overlaps(-3.5, 60, z, depth),
  );
  assert.deepEqual(passage, []);
  const arcadePosts = parts
    .filter(({ y, z, width, height }) => y < 4 && z === -1.15 && width === .65 && height === 5.56)
    .map(({ x }) => x);
  assert.deepEqual(arcadePosts, NORTH_ENTRY_POSTS);
  assert.equal(arcadePosts.length, 12);
  assert.ok(parts.some(({ x, y, z, width, depth, material }) =>
    x === 0 && y > 52 && z + depth / 2 === 60 && width >= 52 && material === 'roof',
  ));
});

test('the north facade preserves the gridded entrance, blind pylons and arcaded wings', () => {
  const parts = entrance();
  const glazedScreen = parts.filter(({ x, y, z, material }) =>
    material === 'glass' && Math.abs(x) < 24 && y > 12 && z < 4,
  );
  assert.equal(glazedScreen.length, 25);
  assert.equal(new Set(glazedScreen.map(({ x }) => x)).size, 5);
  assert.equal(new Set(glazedScreen.map(({ y }) => y)).size, 5);

  for (const side of [-1, 1]) {
    const pylonOpenings = parts.filter(({ x, z, material }) =>
      side * x > 26 && side * x < 46 && z < 6 && material === 'glass',
    );
    assert.deepEqual(pylonOpenings, []);
    const upperWing = parts.filter(({ x, y, z, material }) =>
      side * x > 46 && side * x < 172 && y > 35 && y < 49 && z > 12 && material === 'glass',
    );
    const colonnade = parts.filter(({ x, y, z, material }) =>
      side * x > 46 && side * x < 172 && y > 8 && y < 30 && z > 5 && material === 'glass',
    );
    const plinthOpenings = parts.filter(({ x, y, z, material }) =>
      side * x > 46 && side * x < 172 && y < 6 && z < 1 && material === 'shadow',
    );
    assert.equal(upperWing.length, 42);
    assert.equal(colonnade.length, 21);
    assert.equal(plinthOpenings.length, 21);
  }
  const west = Math.min(...parts.map(({ x, width }) => x - width / 2));
  const east = Math.max(...parts.map(({ x, width }) => x + width / 2));
  const roof = Math.max(...parts.map(({ y, height }) => y + height / 2));
  assert.ok(west >= -201 && west < -199);
  assert.ok(east <= 201 && east > 199);
  assert.ok(roof > 59 && roof < 61);
  assert.ok(parts.length < 9000);
});
