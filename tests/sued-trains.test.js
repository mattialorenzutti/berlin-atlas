import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTrains} from '../src/sued-trains.js';

const boxEntries = [];
const geometryEntries = [];
buildTrains({
  box: (x, y, z, w, h, d, material, tone) => boxEntries.push({x, y, z, w, h, d, material, tone}),
  add: (geometry, x, y, z, material, tone) => geometryEntries.push({geometry, x, y, z, material, tone}),
});

test('twenty standard-gauge tracks extend through the hall and below the concourse', () => {
  const railHeads = boxEntries.filter(({y, h, d}) => y < -8 && h === .06 && d === 320);
  assert.equal(railHeads.length, 40);
  for (let i = 0; i < railHeads.length; i += 2) {
    const [left, right] = railHeads.slice(i, i + 2);
    assert.ok(Math.abs(right.x - left.x - 1.435) < 1e-10);
    assert.equal(left.z, 220);
    assert.equal(right.z, 220);
  }
  assert.equal(railHeads.filter(({x}) => Math.abs(x) < 27).length, 8);
  const platformTops = boxEntries.filter(({y, w, d}) => w === 12 && d === 312 && Math.abs(y + 8.035) < 1e-10);
  assert.equal(platformTops.length, 11);
});

test('roof spans all sixteen bays and clears the central deck and its platform stairs', () => {
  const skylights = boxEntries.filter(({x, y, material}) => Math.abs(x) < 30 && y > 40 && material === 'glass');
  assert.equal(skylights.length, 64);
  assert.deepEqual([...new Set(skylights.map(({x}) => x))], [-24, -8, 8, 24]);
  assert.deepEqual([...new Set(skylights.map(({z}) => z))], Array.from({length: 16}, (_, i) => 70 + i * 20));
  assert.ok(!boxEntries.some(({x, y, h}) => Math.abs(x) < 27 && y - h / 2 < 32 && y + h / 2 > 1));
  const stairZone = ({x, y, z}) => Math.abs(Math.abs(x) - 32) < 2 && y > -7.94 && y < 0 && z > 126 && z < 314;
  assert.ok(!boxEntries.some(stairZone));
  assert.ok(!geometryEntries.some(stairZone));
});

test('the rail map, siding furniture and rolling stock fit the geometry budget', () => {
  assert.ok(boxEntries.length + geometryEntries.length <= 10_000);
  const mapRoutes = geometryEntries.filter(({x, material}) => x === 178.715 && material === 'metal');
  assert.ok(mapRoutes.length > 30);
  const chimneys = geometryEntries.filter(({x, y}) => [41.5, -54.5, 105.5, -137.5].includes(x) && y === -4.77);
  assert.equal(chimneys.length, 4);
  for (const {geometry, x, y, z} of geometryEntries) {
    assert.ok([x, y, z].every(Number.isFinite));
    assert.ok(geometry.attributes.position.array.every(Number.isFinite));
  }
  for (const {geometry, y} of chimneys) {
    geometry.computeBoundingBox();
    assert.ok(y + geometry.boundingBox.max.y < -.72);
  }
});
