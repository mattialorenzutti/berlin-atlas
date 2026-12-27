import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Group} from 'three';
import {moabit, moabitBounds, moabitObstacles, moabitWings} from '../src/moabit.js';

test('Moabit fits the western parcel and preserves through routes at both gates', () => {
  const parent = new Group();
  moabit(parent);
  const {min, max} = new Box3().setFromObject(parent);
  const {left, right, back, front} = moabitBounds;
  assert.deepEqual([min.x, max.x, min.z, max.z], [left, right, back, front]);
  assert.ok(max.y > 28 && max.y < 32);
  for (const {x, z, w, d} of [...moabitWings, ...moabitObstacles]) {
    assert.ok(Math.abs(x + 687.5) >= w / 2 + 10, 'longitudinal route');
    assert.ok(Math.abs(z + 600) >= d / 2 + 10, 'transverse route');
  }
});

test('Moabit changes garden layouts and synchronizes glazing in both render modes', () => {
  const parent = new Group();
  const update = moabit(parent);
  const formal = parent.getObjectByName('Moabit · 1942 formal gardens');
  const publicGarden = parent.getObjectByName('Moabit · 2026 public gardens');
  const windows = parent.getObjectByName('Moabit occupied windows').material;
  const lamps = parent.getObjectByName('Moabit garden lighting').material;
  assert.ok(formal.visible && !publicGarden.visible);
  assert.equal(windows.sunlit.emissiveIntensity, 0);

  update(false, 'late');
  const late = windows.sunlit.emissiveIntensity;
  assert.ok(late > 0);
  update(false, 'night');
  assert.ok(windows.sunlit.emissiveIntensity > late);

  update(true, 'night');
  assert.ok(!formal.visible && publicGarden.visible);
  assert.ok(lamps.sunlit.emissiveIntensity > 0);
  assert.equal(windows.sunlit.color.getHex(), windows.color.getHex());

  update(true, 'day');
  assert.equal(lamps.sunlit.emissiveIntensity, 0);
  assert.equal(windows.sunlit.emissiveIntensity, 0);
});
