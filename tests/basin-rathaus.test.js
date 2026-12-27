import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Group} from 'three';
import {basinRathaus} from '../src/basin-rathaus.js';

const lot = {x: -351, z: -610, w: 158, d: 450, h: 37};

test('Rathaus crowns two symmetric towers inside the basin-side lot envelope', () => {
  const parent = new Group();
  basinRathaus(parent, lot);
  const bounds = new Box3().setFromObject(parent);
  assert.ok(bounds.max.x < -250, 'the quay passage stays clear');
  assert.ok(bounds.min.z >= lot.z - lot.d / 2);
  assert.ok(bounds.max.z <= lot.z + lot.d / 2);
  const [rathaus] = parent.children;
  const domes = rathaus.getObjectByName('Rathaus cupolas and finials');
  const vertices = domes.geometry.getAttribute('position');
  const sides = new Set();
  for (let i = 0; i < vertices.count; i++) {
    assert.ok(vertices.getY(i) > lot.h * 2.8);
    assert.ok(Math.abs(Math.abs(vertices.getZ(i)) - lot.d * .26) <= lot.d * .0121);
    sides.add(Math.sign(vertices.getZ(i)));
  }
  assert.deepEqual(sides, new Set([-1, 1]));
  assert.equal(rathaus.children.length, 7);
});

test('Rathaus glazing updates both material variants across eras and light settings', () => {
  const parent = new Group();
  const update = basinRathaus(parent, lot);
  const {material} = parent.getObjectByName('Rathaus glazing');
  const day = material.color.getHex();
  assert.equal(material.sunlit.emissiveIntensity, 0);

  update(false, 'late');
  const dusk = material.color.getHex();
  assert.notEqual(dusk, day);
  const duskEmission = material.sunlit.emissiveIntensity;

  update(false, 'night');
  const dark = parent.getObjectByName('Rathaus unlit offices').material;
  assert.equal(dark.color.getHex(), day);
  assert.equal(dark.sunlit.emissive.getHex(), 0);
  const historic = material.color.getHex();
  assert.notEqual(historic, dusk);
  assert.ok(material.sunlit.emissiveIntensity > duskEmission);

  update(true, 'night');
  assert.notEqual(material.color.getHex(), historic);
  assert.equal(material.sunlit.color.getHex(), material.color.getHex());

  update(true, 'day');
  assert.equal(material.color.getHex(), day);
  assert.equal(material.sunlit.emissiveIntensity, 0);
});
