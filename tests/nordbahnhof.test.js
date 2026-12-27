import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, Group} from 'three';
import {nordbahnhof} from '../src/nordbahnhof.js';

test('Nordbahnhof spans the north quay and rises around a centred basin-facing clock', () => {
  const parent = new Group();
  nordbahnhof(parent);
  const [station] = parent.children;
  assert.match(station.name, /Sep\. 387 Modell 1/);
  const bounds = new Box3().setFromObject(station);
  assert.ok(Math.abs(bounds.min.x + 190) < .3);
  assert.equal(bounds.min.x, -bounds.max.x);
  assert.ok(Math.abs(bounds.min.z + 1392) < 1);
  assert.ok(Math.abs(bounds.max.z + 1290) < 1);
  assert.ok(bounds.max.y > 128 && bounds.max.y < 131);
  const dial = station.getObjectByName('Nordbahnhof clock dial');
  const clock = new Box3().setFromObject(dial);
  assert.equal(clock.min.x, -clock.max.x);
  assert.ok(clock.min.y > 94 && clock.max.y < 100);
  assert.ok(clock.min.z > -1291);
  assert.equal(dial.geometry.getAttribute('normal').getZ(0), 1);
});

test('Nordbahnhof switches entrance fittings and lights only occupied glazing and the clock', () => {
  const parent = new Group();
  const update = nordbahnhof(parent);
  const get = name => parent.getObjectByName('Nordbahnhof ' + name);
  const occupied = get('occupied glazing').material;
  const unlit = get('unlit glazing').material;
  const dial = get('clock dial').material;
  const period = get('period entrance joinery');
  const contemporary = get('contemporary entrance joinery');

  assert.equal(occupied.color.getHex(), unlit.color.getHex());
  assert.equal(occupied.sunlit.emissiveIntensity, 0);
  assert.equal(period.visible, true);
  assert.equal(contemporary.visible, false);
  update(false, 'late');
  const dusk = occupied.sunlit.emissiveIntensity;
  assert.ok(dusk > 0);
  update(false, 'night');
  const periodLight = occupied.color.getHex();
  assert.ok(occupied.sunlit.emissiveIntensity > dusk);
  assert.ok(dial.sunlit.emissiveIntensity > 0);
  assert.equal(unlit.sunlit.emissive.getHex(), 0);
  update(true, 'night');
  assert.notEqual(occupied.color.getHex(), periodLight);
  assert.equal(occupied.color.getHex(), occupied.sunlit.color.getHex());
  assert.equal(period.visible, false);
  assert.equal(contemporary.visible, true);
  update(true, 'day');
  assert.equal(dial.sunlit.emissiveIntensity, 0);
  assert.equal(occupied.color.getHex(), unlit.color.getHex());
});
