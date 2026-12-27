import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {basinTowers} from '../src/basin-towers.js';

const sites = [
  {x: -130, z: -1226, w: 34, d: 46, h: 180},
  {x: 130, z: -1226, w: 34, d: 46, h: 180},
];

test('the two towers stand on the north quay within their registered footprints', () => {
  const parent = new T.Group();
  basinTowers(parent, sites);
  const [pair] = parent.children;
  assert.equal(pair.children.length, 2);

  for (const [i, tower] of pair.children.entries()) {
    const {x, z, w, d, h} = sites[i];
    const bounds = new T.Box3().setFromObject(tower);
    assert.deepEqual(tower.position.toArray(), [x, 2, z]);
    assert.ok(bounds.min.distanceTo(new T.Vector3(x - w / 2, 2, z - d / 2)) < 1e-5);
    assert.ok(bounds.max.distanceTo(new T.Vector3(x + w / 2, 2 + h, z + d / 2)) < 1e-5);
    assert.equal(tower.children[0].geometry, pair.children[0].children[0].geometry);
    assert.ok(tower.children[1].geometry.attributes.position.count > 13 * 3 * 4 * 4);
  }
});

test('the historic towers and their glazing follow era and lighting changes', () => {
  const parent = new T.Group();
  const update = basinTowers(parent, sites);
  const [pair] = parent.children;
  const glass = pair.children[0].children[1].material;

  update(false, 'day');
  assert.equal(pair.visible, true);
  const day = glass.color.getHex();
  assert.equal(glass.sunlit.emissiveIntensity, 0);

  update(false, 'late');
  const late = glass.color.getHex();
  const lateEmission = glass.sunlit.emissiveIntensity;
  assert.notEqual(late, day);
  assert.ok(lateEmission > 0);

  update(false, 'night');
  assert.notEqual(glass.color.getHex(), late);
  assert.ok(glass.sunlit.emissiveIntensity > lateEmission);

  const stone = pair.children[0].children[0].material;
  const historic = stone.color.getHex();
  update(true, 'night');
  assert.equal(pair.visible, true);
  assert.notEqual(stone.color.getHex(), historic);
  update(false, 'day');
  assert.equal(pair.visible, true);
  assert.equal(glass.color.getHex(), day);
});
