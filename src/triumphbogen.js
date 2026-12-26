import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ARCH_DISTANCE} from './alignment.js';

// Outer envelope from Geschichtsparcours Papestraße, p. 54. The opening,
// mouldings and steps are a study of the two views reproduced on p. 56.
export const triumphbogen = Object.freeze({
  width: 170,
  depth: 119,
  height: 117,
  span: 88,
  spring: 41,
  facing: 4,
  bodyWidth: 162,
  bodyDepth: 109,
});

const halfSpan = triumphbogen.span / 2;
const vaultSegments = 64;

export function archBlocked(u, v, margin = .33) {
  const {width, depth} = triumphbogen;
  return Math.abs(v - ARCH_DISTANCE) <= depth / 2 + margin
    && Math.abs(u) <= width / 2 + margin
    && Math.abs(u) >= halfSpan - margin;
}

function archOutline(width, bottom, top, radius) {
  const {spring} = triumphbogen;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, bottom);
  shape.lineTo(-radius, bottom);
  shape.lineTo(-radius, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(radius, bottom);
  shape.lineTo(width / 2, bottom);
  shape.lineTo(width / 2, top);
  shape.lineTo(-width / 2, top);
  shape.closePath();
  return shape;
}

function archBand(inner, outer) {
  const {spring} = triumphbogen;
  const shape = new THREE.Shape();
  shape.moveTo(inner, spring);
  shape.absarc(0, spring, inner, 0, Math.PI);
  shape.lineTo(-outer, spring);
  shape.absarc(0, spring, outer, Math.PI, 0, true);
  shape.closePath();
  return shape;
}

function archSector(inner, outer, from, to) {
  const shape = new THREE.Shape();
  const steps = Math.max(2, Math.ceil((to - from) * vaultSegments / Math.PI));
  for (const radius of [inner, outer]) {
    for (let i = 0; i <= steps; i++) {
      const angle = radius === inner
        ? from + (to - from) * i / steps
        : to - (to - from) * i / steps;
      const x = Math.cos(angle) * radius;
      const y = triumphbogen.spring + Math.sin(angle) * radius;
      if (radius === inner && i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

// Preserve the same lighting callback as the shell while grouping repeated cuts.
function masonryBatch(add) {
  const batches = new Map();
  function put(geometry, x, y, z, tone, name) {
    const key = name + '/' + tone;
    if (!batches.has(key)) batches.set(key, {parts: [], tone, name});
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    batches.get(key).parts.push(flat.translate(x, y, z));
  }
  return {
    box(x, y, z, w, h, d, tone, name) {
      put(new THREE.BoxGeometry(w, h, d), x, y, z, tone, name);
    },
    sector(inner, outer, from, to, start, depth, tone, name) {
      const geometry = new THREE.ExtrudeGeometry(archSector(inner, outer, from, to), {
        depth, bevelEnabled: false,
      });
      put(geometry, 0, 0, start, tone, name);
    },
    flank(shape, face, setback, depth, tone) {
      const geometry = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false});
      geometry.rotateY(face * Math.PI / 2);
      put(geometry, face * setback, 0, 0, tone, 'flank niche');
    },
    baluster(profile, x, y, z, tone) {
      put(new THREE.LatheGeometry(profile, 8), x, y, z, tone, 'attic');
    },
    finish() {
      for (const {parts, tone, name} of batches.values()) {
        const geometry = mergeGeometries(parts);
        geometry.name = 'Triumphbogen · ' + name;
        add(geometry, 0, 0, ARCH_DISTANCE, tone);
      }
    },
  };
}

const vaultSetback = .98;
const stoneTones = [.98, 1.012, 1.028, 1.044];
const joint = .075;

// The sloping courses keep a vertical reveal toward the pedestrian opening.
// Their observed battered silhouette fixes neither the slope nor its height.
function dressPlinth(add) {
  const profile = [
    [0, 85, 59.5, .91], [1.3, 85, 59.5, 1.09],
    [1.63, 84.72, 59.25, .98], [2.26, 84.53, 59.10, 1.02],
    [8.47, 81.96, 56.68, .94], [8.74, 81.96, 56.68, 1.12],
    [9.20, 82.42, 57.15, 1.03], [9.56, 82.42, 57.15, 1.13],
    [10.06, 82.86, 57.56, 1.05], [11, 82.86, 57.56, 1.05],
  ];
  for (const side of [-1, 1]) {
    const corners = ([y, outer, depth]) => {
      const [left, right] = side < 0 ? [-outer, -halfSpan] : [halfSpan, outer];
      return [[left, y, -depth], [right, y, -depth], [right, y, depth], [left, y, depth]];
    };
    for (let row = 1; row < profile.length; row++) {
      const lower = corners(profile[row - 1]);
      const upper = corners(profile[row]);
      const positions = [];
      for (let i = 0; i < lower.length; i++) {
        const j = (i + 1) % lower.length;
        positions.push(...lower[i], ...upper[i], ...lower[j], ...lower[j], ...upper[i], ...upper[j]);
      }
      if (row === profile.length - 1) {
        positions.push(...upper[0], ...upper[2], ...upper[1], ...upper[0], ...upper[3], ...upper[2]);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.computeVertexNormals();
      geometry.name = 'Triumphbogen · battered plinth';
      add(geometry, 0, 0, ARCH_DISTANCE, profile[row - 1][3]);
    }
  }
}

function ashlarCourse(from, to, height, row, place) {
  const module = 7.4;
  const offset = row % 2 * module / 2;
  for (let index = 0, left = from; left < to - joint; index++) {
    const right = Math.min(to, left + (index === 0 ? module - offset : module));
    const width = right - left - joint;
    if (width > .12) {
      const tone = stoneTones[(row * 3 + index * 5 + Math.floor(from)) & 3];
      place((left + right) / 2, height, width, tone);
    }
    left = right;
  }
}

function dressFacades(detail, plinthTop, cornice) {
  const {spring, bodyWidth, bodyDepth, facing} = triumphbogen;
  const halfWidth = bodyWidth / 2;
  const halfDepth = bodyDepth / 2;
  const rise = (cornice - plinthTop) / 18;
  for (let row = 0; row < 18; row++) {
    const low = plinthTop + row * rise;
    const y = low + rise / 2;
    const radial = halfSpan + facing + .82;
    const inner = low < spring ? halfSpan + facing - .02
      : low >= spring + radial ? 0 : Math.sqrt(radial ** 2 - (low - spring) ** 2);
    for (const face of [-1, 1]) {
      ashlarCourse(-halfDepth, halfDepth, y, row, (z, h, width, tone) => {
        detail.box(face * (halfWidth + .035), h, z, .15, rise - joint, width, tone, 'ashlar');
      });
      const frontRuns = inner ? [[-halfWidth, -inner], [inner, halfWidth]] : [[-halfWidth, halfWidth]];
      for (const [from, to] of frontRuns) {
        ashlarCourse(from, to, y, row, (x, h, width, tone) => {
          detail.box(x, h, face * (halfDepth + .035), width, rise - joint, .15, tone, 'ashlar');
        });
      }
    }
  }
}

function flankNiche(width, bottom, spring) {
  const radius = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-radius, bottom);
  shape.lineTo(radius, bottom);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI);
  shape.closePath();
  return shape;
}

function dressFlanks(detail) {
  const {bodyWidth, bodyDepth} = triumphbogen;
  const edge = bodyWidth / 2;
  const panelLimit = bodyDepth / 2;
  for (const face of [-1, 1]) {
    for (const z of [-panelLimit + 7, panelLimit - 7]) {
      for (const [y, width, height, depth, tone] of [
        [53, 10.2, 79, 1.33, 1.016],
        [53, 7.6, 71, 1.98, 1.04],
        [13.5, 12, 4.2, 2.7, 1.10],
        [89.75, 12, 5.5, 2.7, 1.10],
      ]) {
        detail.box(face * (edge + depth / 2), y, z, depth, height, width, tone, 'flank pilasters');
      }
    }
    detail.flank(flankNiche(24.6, 24.6, 43.4), face, edge + .1, .06, .71);
    for (const [outer, inner, bottom, projection, tone] of [
      [24.6, 17.4, 24.6, 1.5, 1.044],
      [23.0, 18.1, 25.1, 1.81, 1.12],
      [20.1, 18.7, 25.7, 2.11, .96],
    ]) {
      const surround = flankNiche(outer, bottom, 43.4);
      const opening = flankNiche(inner, bottom + .65, 43.4);
      surround.holes.push(opening);
      detail.flank(surround, face, edge + .10, projection - .10, tone);
    }
    detail.box(face * (edge + 1.17), 25.05, 0, 2.34, .78, 25.7, 1.10, 'flank niche');
    for (const z of [-6.8, 6.8]) {
      detail.box(face * (edge + .13), 73.3, z, .12, 8, 9.15, .7, 'flank niche');
      for (const side of [-1, 1]) {
        detail.box(face * (edge + .45), 73.3 + side * 4.32, z, .9, .7, 10.2, 1.07, 'flank niche');
        detail.box(face * (edge + .45), 73.3, z + side * 4.74, .9, 8, .72, 1.07, 'flank niche');
      }
    }
  }
}

function dressPortals(detail, plinthTop) {
  const {spring, bodyDepth, facing} = triumphbogen;
  const halfDepth = bodyDepth / 2;
  const faceDepth = halfDepth + facing;
  const slices = 29;
  for (const face of [-1, 1]) {
    const start = face < 0 ? -faceDepth - .35 : faceDepth - .2;
    for (let i = 0; i < slices; i++) {
      const from = Math.PI * i / slices + .0009;
      const to = Math.PI * (i + 1) / slices - .0009;
      const key = i === Math.floor(slices / 2);
      detail.sector(halfSpan, halfSpan + facing + (key ? .75 : .04), from, to,
        key && face < 0 ? start - .36 : start, key ? .91 : .55,
        key ? 1.19 : stoneTones[i & 3] + .065, 'archivolt');
    }
    for (const side of [-1, 1]) {
      const x = side * (halfSpan + facing / 2);
      const rise = (spring - plinthTop) / 10;
      for (let i = 0; i < 10; i++) {
        detail.box(x, plinthTop + rise * (i + .5), face * (faceDepth + .055),
          facing, rise - joint, .31, stoneTones[i & 3] + .06, 'archivolt');
      }
      detail.box(side * (halfSpan + 2.35), spring - .64, face * (faceDepth + .13),
        4.7, 1.28, .58, 1.13, 'archivolt');
    }
  }
}

function dressVault(detail, plinthTop) {
  const {spring, bodyDepth} = triumphbogen;
  const halfDepth = bodyDepth / 2;
  const angles = 20;
  const bays = 12;
  const pitch = bodyDepth / bays;
  const shell = halfSpan + vaultSetback + .06;
  // Continuous raised rims cross the recessed fields with two stepped edges.
  // Their inner radius preserves the original semicircle at the crossings.
  for (let angle = 0; angle <= angles; angle++) {
    const center = Math.PI * angle / angles;
    for (const [radius, halfWidth, tone] of [
      [halfSpan + .06, .008, 1.09],
      [halfSpan + .27, .016, 1.04],
      [halfSpan + .52, .022, .99],
    ]) {
      const from = Math.max(0, center - halfWidth);
      const to = Math.min(Math.PI, center + halfWidth);
      detail.sector(radius, shell, from, to, -halfDepth, bodyDepth, tone, 'vault rim');
    }
  }

  for (let bay = 0; bay <= bays; bay++) {
    const edge = -halfDepth + bay * pitch;
    detail.sector(halfSpan, shell, 0, Math.PI, edge - .37, .74, 1.10, 'vault rim');
    detail.sector(halfSpan + .18, shell, 0, Math.PI, edge - .62, 1.24, 1.045, 'vault rim');
    detail.sector(halfSpan + .45, shell, 0, Math.PI, edge - .89, 1.78, 1.005, 'vault rim');
    if (bay === bays) continue;
    for (let angle = 0; angle < angles; angle++) {
      const from = Math.PI * angle / angles;
      const to = Math.PI * (angle + 1) / angles;
      const backTone = stoneTones[(bay * 3 + angle * 5) & 3] - .095;
      detail.sector(halfSpan + .78, shell, from, to,
        edge + .28, pitch - .56, backTone, 'vault field');
    }
  }

  const rise = (spring - plinthTop) / 10;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 10; row++) {
      ashlarCourse(-halfDepth, halfDepth, plinthTop + (row + .5) * rise, row, (z, y, w, tone) => {
        detail.box(side * (halfSpan + .59), y, z, .72, rise - joint, w, tone - .035, 'jamb ashlar');
      });
    }
    for (const [y, height, depth, tone] of [
      [plinthTop + .7, 1.4, .62, 1.04],
      [spring - 2.65, .24, .42, 1.02],
      [spring - 2.05, .43, .32, .97],
      [spring - 1.2, .56, .49, 1.11],
      [spring - .42, .84, .62, 1.07],
    ]) {
      detail.box(side * (halfSpan + depth / 2), y, 0, depth, height, bodyDepth, tone, 'jamb moulding');
    }
    for (let bay = 0; bay < bays; bay++) {
      const z = -halfDepth + (bay + .5) * pitch;
      const panelWidth = pitch - 1.6;
      const panelY = (plinthTop + spring) / 2;
      const panelHeight = spring - plinthTop - 8;
      for (const edge of [-1, 1]) {
        detail.box(side * (halfSpan + .31), panelY, z + edge * panelWidth / 2,
          .62, panelHeight, .35, 1.05, 'jamb moulding');
        detail.box(side * (halfSpan + .31), panelY + edge * panelHeight / 2, z,
          .62, .39, panelWidth, 1.05, 'jamb moulding');
      }
    }
  }
}

function dressEntablature(detail) {
  for (const face of [-1, 1]) {
    for (const [count, spacing, distance, swap] of [[32, 4.96, 56.15, false], [22, 4.94, 82.62, true]]) {
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * spacing;
        const span = 2.35;
        if (swap) detail.box(face * distance, 95.52, offset, 1.35, 1.24, span, 1.11, 'frieze');
        else detail.box(offset, 95.52, face * distance, span, 1.24, 1.35, 1.11, 'frieze');
      }
    }
  }
}

function dressAttic(detail) {
  const profile = [
    [.63, 0], [.63, .29], [.47, .43], [.46, 1.04], [.62, 1.48],
    [.65, 2.1], [.49, 2.65], [.34, 3.18], [.36, 4.36], [.49, 4.55],
    [.49, 4.83], [.65, 4.94], [.65, 5.28],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  for (const face of [-1, 1]) {
    for (const [limit, distance, swap] of [[68.5, 51.64, false], [44.6, 76.65, true]]) {
      const place = (offset, y, along, height, normal, tone) => {
        if (swap) detail.box(face * distance, y, offset, normal, height, along, tone, 'attic');
        else detail.box(offset, y, face * distance, along, height, normal, tone, 'attic');
      };
      place(0, 102.15, 2 * limit, 1.9, 2.9, 1.1);
      place(0, 103.36, 2 * limit + .3, .5, 3.25, 1.135);
      place(0, 109.03, 2 * limit + .3, .55, 3.25, 1.14);
      place(0, 110.81, 2 * limit, 3.0, 2.82, 1.06);
      place(0, 106.25, 12.4, 5.28, 3.0, 1.05);
      if (swap) detail.box(face * (distance + 1.57), 106.25, 0, .16, 3.85, 8.6, .69, 'attic plaque');
      else detail.box(0, 106.25, face * (distance + 1.57), 8.6, 3.85, .16, .69, 'attic plaque');
      for (let offset = -limit + 1.3; offset <= limit - 1.3; offset += 2.8) {
        if (Math.abs(offset) < 7.1) continue;
        const normal = face * (distance + .62);
        detail.baluster(profile, swap ? normal : offset, 103.61, swap ? offset : normal, 1.12);
      }
    }
  }
}

export function buildTriumphbogen({add, box}) {
  const {width, depth, height, bodyWidth, bodyDepth, spring, facing} = triumphbogen;
  const cornice = 93;
  const plinthTop = 11;
  const detail = masonryBatch(add);
  const extrude = (shape, start, d, tone) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      curveSegments: vaultSegments / 2,
      bevelEnabled: false,
    });
    add(g, 0, 0, ARCH_DISTANCE + start, tone);
  };
  const course = (x, lower, upper, v, w, d, tone) => {
    box(x, (lower + upper) / 2, ARCH_DISTANCE + v, w, upper - lower, d, tone);
  };
  const moulding = (lower, upper, w, d, tone) => course(0, lower, upper, 0, w, d, tone);

  // One continuous through barrel, with no surfaces crossing the opening.
  extrude(archOutline(bodyWidth, plinthTop, cornice, halfSpan + vaultSetback), -bodyDepth / 2, bodyDepth, 1);
  dressPlinth(add);

  for (const face of [-1, 1]) {
    const base = bodyDepth / 2;
    const start = face < 0 ? -base - facing : base;
    extrude(archBand(halfSpan, halfSpan + facing), start, facing, 1.11);
    extrude(archBand(halfSpan + facing, halfSpan + facing + 1), start + (face < 0 ? .8 : 0), facing - .8, .9);
    for (const side of [-1, 1]) {
      course(side * (halfSpan + facing / 2), plinthTop, spring, face * (base + facing / 2), facing, facing, 1.08);
      // The frontal plate Sep. 286.1 resolves the closely striated panels
      // above the frieze. Their count and recess depth remain approximate.
      course(side * 63, 24, 89.5, face * 56.1, 20, 3.7, 1.04);
      for(let k=-9;k<=9;k++){
        course(side * (63+k*.96),24.4,89.25,face * 58.06,.56,.42,1.11);
      }
      for(const k of [-1,1])course(side*(63+k*9.69),24,89.5,face*58.04,.92,.62,1.12);
      for(const y of [24,88.9])course(side*63,y,y+.79,face*57,22,3.54,1.15);
      course(side * 76.6, plinthTop, cornice, face * (base + 1.65), 7.8, 3.3, 1.05);
      course(side * (bodyWidth / 2 - 6.8), 13, 14.2, face * (base + 2.2), 12, 4.4, 1.13);
      course(side * (bodyWidth / 2 - 6.8), 89.5, cornice, face * (base + 2.2), 12, 4.4, 1.13);
    }
  }

  dressFacades(detail, plinthTop, cornice);
  dressFlanks(detail);
  dressPortals(detail, plinthTop);
  dressVault(detail, plinthTop);

  // Continuous entablature and layered dressings returning around the flanks.
  moulding(cornice, 93.55, 165, 112, 1.08);
  moulding(93.55, 94.15, 164.2, 111.2, .95);
  moulding(94.15, 96.2, 164.2, 111.2, .98);
  moulding(96.2, 96.75, 167, 114.5, 1.06);
  moulding(96.75, 98.2, 168, 116, 1.17);
  moulding(98.2, 98.75, 169, 118, .98);
  moulding(98.75, 100.7, width, depth, 1.13);
  moulding(100.7, 101.2, 167, 116, 1.1);
  dressEntablature(detail);

  moulding(101.2, 112.4, 150, 100.4, .87);
  moulding(101.2, 102.1, 155, 105, 1);
  for (const face of [-1, 1]) {
    for (const side of [-1, 1]) {
      course(side * 73, 102.1, 111.8, face * 48.85, 9.2, 8.9, 1.03);
      course(side * 73, 111.8, 112.4, face * 48.85, 10, 9.7, 1.12);
    }
  }
  dressAttic(detail);
  moulding(112.4, 113.05, 158, 108.5, 1.1);
  moulding(113.05, 114.4, 157, 107.5, 1.06);
  moulding(114.4, 115.15, 161, 111, 1.11);
  moulding(115.15, height, 159, 109.5, 1.04);
  detail.finish();
}
