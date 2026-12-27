import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Group} from 'three';
import {basinFronts} from '../src/basin-fronts.js';

import {police, navy} from '../src/north-plan.js';

test('basin fronts face the water and stay clear of the quay paths', () => {
  const parent = new Group();
  basinFronts(parent, police, navy);
  const [policeFront, navalFront] = parent.children.map(group => new Box3().setFromObject(group));
  assert.ok(policeFront.max.x > police.x + police.w / 2);
  assert.ok(policeFront.max.x < -250);
  assert.ok(navalFront.min.x < navy.x - navy.w / 2);
  assert.ok(navalFront.min.x > 250);
  assert.ok(navalFront.max.y > navy.h * 1.4);
  assert.ok(policeFront.max.y < police.h + 1);
});

test('basin fronts update the stone and the illuminated windows for each setting', () => {
  const parent = new Group();
  const finish = basinFronts(parent, police, navy);
  for (const front of parent.children) assert.equal(front.children.length, 4);

  finish(false, 'day');
  const window = parent.children[0].children.find(mesh => mesh.name.endsWith('occupied')).material;
  const stone = parent.children[0].children.find(mesh => mesh.name.endsWith('stone')).material;
  const plaster = stone.color.getHex();
  const daylight = window.color.getHex();
  assert.equal(window.sunlit.emissiveIntensity, 0);

  finish(false, 'late');
  const twilight = window.sunlit.emissiveIntensity;
  assert.ok(twilight > 0);
  finish(true, 'night');
  assert.ok(window.sunlit.emissiveIntensity > twilight);
  assert.notEqual(stone.color.getHex(), plaster);
  assert.equal(window.sunlit.emissive.getHex(), 0xc5deed);

  finish(false, 'day');
  assert.equal(window.sunlit.emissiveIntensity, 0);
  assert.equal(window.color.getHex(), daylight);
  assert.equal(stone.color.getHex(), plaster);
});
