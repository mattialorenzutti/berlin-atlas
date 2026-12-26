import { CylinderGeometry } from 'three';

const GROUND = 0.45;
const ROOF = 33.1;
const COURT_NORTH = 411;
const COURT_SOUTH = 454;
const WING_SOUTH = 480;
export const SOUTH_ENTRANCE_Z = 442;
export const SOUTH_ENTRANCE_HALF_WIDTH = 3.6;
const REAR_PIER_Z = [383.3, 397.75];
const REAR_PIER_X = Array.from({ length: 20 }, (_, i) => 39 + i * 7.2);

// Sep. 350.1 establishes the four courts and the setbacks of the south
// entrance and wing vestibules. Sep. 350.2 establishes the three elevations.
const wingBlocks = [
  [50, 200, 398, COURT_NORTH],
  [50, 66, COURT_NORTH, COURT_SOUTH],
  [113, 133, COURT_NORTH, COURT_SOUTH],
  [180, 200, COURT_NORTH, COURT_SOUTH],
  [50, 200, COURT_SOUTH, 472],
  [50, 112, 472, WING_SOUTH],
  [134, 200, 472, WING_SOUTH],
];

function wingBounds(side, a, b, c, d) {
  return { minX: side === 1 ? a : -b, maxX: side === 1 ? b : -a, minZ: c, maxZ: d };
}

export const SOUTH_TERMINAL_COLLIDERS = [-1, 1].flatMap(side => [
  ...wingBlocks.map(bounds => wingBounds(side, ...bounds)),
  ...REAR_PIER_Z.flatMap(z => REAR_PIER_X.map(x => wingBounds(side, x - 1.37, x + 1.37, z - 1.59, z + 1.59))),
  wingBounds(side, 183, 197.4, 382.5, 404.1),
  wingBounds(side, 26, 36, 380, SOUTH_ENTRANCE_Z),
  wingBounds(side, 35, 50, 411, 431),
  wingBounds(side, SOUTH_ENTRANCE_HALF_WIDTH, 10.6, 440, SOUTH_ENTRANCE_Z),
  wingBounds(side, 17.4, 27, 440, SOUTH_ENTRANCE_Z),
]);

export function buildSouth({ box, add }) {
  function block(a, b, c, d, bottom, top, material, tone = 1) {
    box((a + b) / 2, (bottom + top) / 2, (c + d) / 2, b - a, top - bottom, d - c, material, tone);
  }

  // Local façade dimensions are measured along the wall, with depth positive
  // towards the viewer. Use the same details along the courtyard returns.
  function elevation(axis, plane, normal) {
    return (u, y, offset, width, height, depth, material, tone = 1) => {
      const cross = plane + normal * offset;
      if (axis === 'x') box(u, y, cross, width, height, depth, material, tone);
      else box(cross, y, u, depth, height, width, material, tone);
    };
  }

  function band(face, a, b, y, height, depth, material, tone = 1, offset = 0) {
    face((a + b) / 2, y, offset, b - a, height, depth, material, tone);
  }

  function lowerCornice(face, a, b) {
    band(face, a, b, 29.5, 1.1, 0.8, 'trim', 0.97);
    band(face, a, b, 30.5, 1.25, 1.3, 'stone');
    band(face, a, b, 31.25, 0.38, 1.65, 'shadow', 1.08);
    band(face, a, b, 31.93, 0.8, 1.9, 'trim');
    band(face, a, b, 33.3, 1.95, 0.85, 'stone', 0.94, -0.32);
    band(face, a, b, 34.45, 0.4, 1.05, 'trim', 0.98, -0.32);
  }

  function plinth(face, a, b) {
    band(face, a, b, 0.94, 0.96, 1.22, 'granite', 0.83);
    for (let course = 0; course < 4; course++) {
      const y = 1.86 + course * 1.28;
      band(face, a, b, y, 1.13, 0.8, 'granite', 0.93 + (course % 2) * 0.035);
    }
    band(face, a, b, 6.39, 0.38, 1.18, 'trim', 0.92);
    band(face, a, b, 6.87, 0.55, 0.98, 'stone', 0.92);
  }

  function window(face, u, y, width, height, fine) {
    face(u, y, 0.03, width + 0.42, height + 0.38, 0.35, 'trim', 0.94);
    face(u, y, 0.25, width, height, 0.14, 'shadow', 0.91);
    face(u, y + 0.015, 0.34, width - 0.18, height - 0.16, 0.12, 'glass', 0.92);
    face(u, y - height / 2 - 0.16, 0.28, width + 0.5, 0.19, 0.77, 'trim');
    face(u, y, 0.43, 0.11, height - 0.15, 0.11, 'metal');
    if (fine) face(u, y + height * 0.16, 0.43, width - 0.16, 0.1, 0.12, 'metal');
  }

  function wingWindows(face, a, b, count, fine = false) {
    const bay = (b - a) / count;
    lowerCornice(face, a, b);
    plinth(face, a, b);
    const stories = fine ? [9.95, 14.1, 18.6, 23, 27.1] : [10.1, 14.35, 18.6, 22.85, 27.1];
    for (let i = 0; i < count; i++) {
      const u = a + (i + 0.5) * bay;
      face(u - bay / 2, 18.05, 0.23, 0.45, 21.8, 0.5, 'stone', 1.015);
      stories.forEach((y, row) => {
        window(face, u, y, Math.min(bay * 0.49, 2.38), row === 0 ? 2.74 : 1.95, fine);
      });
      face(u, 3.88, 0.42, Math.min(bay * 0.65, 3.15), 4.3, 0.24, 'shadow', 0.9);
      face(u, 3.82, 0.59, Math.min(bay * 0.52, 2.4), 3.94, 0.18, 'glass', 0.79);
      face(u, 3.84, 0.73, 0.14, 4.05, 0.13, 'metal');
    }
  }

  function pier(x, z, width, depth, bottom, top, tone = 1) {
    block(x - width / 2, x + width / 2, z - depth / 2, z + depth / 2, bottom, top, 'stone', tone);
    box(x, bottom + 0.45, z, width + 0.88, 0.88, depth + 0.88, 'granite', 0.9);
    box(x, bottom + 1.16, z, width + 0.36, 0.54, depth + 0.36, 'trim', tone);
    box(x, top - 0.31, z, width + 0.42, 0.62, depth + 0.42, 'trim', tone);
    box(x, top + 0.14, z, width + 0.78, 0.28, depth + 0.78, 'trim', tone);
  }

  function tower(x, z, width, depth, bottom, top) {
    pier(x, z, width, depth, bottom, top - 3.85, 0.975);
    box(x, top - 3.18, z, width + 1.35, 0.85, depth + 1.35, 'trim', 1.01);
    box(x, top - 2.55, z, width + 0.38, 0.42, depth + 0.38, 'shadow', 1.27);
    box(x, top - 2.03, z, width + 1.56, 0.62, depth + 1.56, 'trim');
    box(x, top - 1.12, z, width + 0.42, 1.2, depth + 0.42, 'stone', 0.96);
    box(x, top - 0.27, z, width - 1.35, 0.55, depth - 1.35, 'trim', 0.93);
  }

  for (const side of [-1, 1]) {
    const [wingStart, wingEnd] = side === -1 ? [-200, -50] : [50, 200];
    const x = value => side * value;
    const limits = (a, b) => [Math.min(x(a), x(b)), Math.max(x(a), x(b))];

    for (const [a, b, c, d] of wingBlocks) {
      block(...limits(a, b), c, d, GROUND, ROOF, 'stone', 0.965);
      block(...limits(a, b), c, d, ROOF, ROOF + 0.18, 'roof', 0.96);
    }

    for (const [a, b] of [[66, 113], [133, 180]]) {
      const [west, east] = limits(a, b);
      wingWindows(elevation('x', COURT_NORTH, 1), west, east, 9);
      wingWindows(elevation('x', COURT_SOUTH, -1), west, east, 9);
      wingWindows(elevation('z', west, 1), COURT_NORTH, COURT_SOUTH, 8);
      wingWindows(elevation('z', east, -1), COURT_NORTH, COURT_SOUTH, 8);
      for (let z = 416; z < COURT_SOUTH; z += 5.5) {
        box((west + east) / 2, GROUND + 0.012, z, east - west - 2, 0.022, 0.075, 'trim', 0.9);
      }
      box((west + east) / 2, GROUND + 0.012, (COURT_NORTH + COURT_SOUTH) / 2, 0.2, 0.022, 39, 'metal', 0.82);
    }

    wingWindows(elevation('x', WING_SOUTH, 1), ...limits(60, 112), 10, true);
    wingWindows(elevation('x', WING_SOUTH, 1), ...limits(134, 189), 11, true);
    wingWindows(elevation('z', x(50), -side), 432, 475, 8);
    wingWindows(elevation('z', x(200), side), 398, 475, 14);
    const vestibule = elevation('x', 472, 1);
    lowerCornice(vestibule, ...limits(112, 134));
    plinth(vestibule, ...limits(112, 134));
    for (const offset of [-6.8, 0, 6.8]) {
      vestibule(x(123) + offset, 3.95, 0.5, 4.5, 6.05, 0.25, 'shadow');
      vestibule(x(123) + offset, 3.9, 0.66, 3.95, 5.25, 0.15, 'glass');
      vestibule(x(123) + offset, 3.9, 0.78, 0.2, 5.25, 0.11, 'metal');
      vestibule(x(123) + offset, 6.65, 0.64, 4.75, 0.48, 0.48, 'trim');
      for (const y of [10.1, 14.35, 18.6, 22.85, 27.1]) window(vestibule, x(123) + offset, y, 2.35, 2.2, true);
    }
    const marqueeDepth = side === -1 ? 3.75 : 2.35;
    box(x(123), 7.65, 472 + marqueeDepth / 2, 21, 0.7, marqueeDepth, 'trim', 0.99);
    box(x(123), 7.28, 472 + marqueeDepth / 2, 18.5, 0.11, marqueeDepth - 0.34, 'metal');

    tower(x(55), 475.8, 10, 9.5, GROUND, 36.7);
    tower(x(194.2), 475.8, 10, 9.5, GROUND, 36.7);

    // Tall window register behind the courtyard roofs. The two rows of
    // square piers shown on the plan support its overhanging north edge.
    block(...limits(35, 195), 383, 403.6, 31.6, 53, 'stone', 0.92);
    block(...limits(35, 195), 383, 403.6, 53, 53.34, 'roof', 0.89);
    const upper = elevation('x', 403.6, 1);
    const upperNorth = elevation('x', 383, -1);
    const [upperStart, upperEnd] = limits(36, 185);
    for (const face of [upper, upperNorth]) {
      band(face, upperStart, upperEnd, 33.25, 0.8, 1.08, 'trim');
      band(face, upperStart, upperEnd, 52, 0.9, 1.38, 'trim');
      band(face, upperStart, upperEnd, 53.45, 0.59, 1.3, 'trim', 0.98);
      const pitch = (upperEnd - upperStart) / 44;
      for (let i = 0; i < 44; i++) {
        const u = upperStart + (i + 0.5) * pitch;
        face(u, 42.83, 0.16, pitch - 0.7, 17.2, 0.32, 'shadow', 0.91);
        face(u, 42.83, 0.37, pitch - 0.92, 16.65, 0.14, 'glass', 0.85 + (i % 4) * 0.035);
        face(u, 42.83, 0.52, 0.16, 16.65, 0.13, 'metal');
        for (const y of [38.45, 42.85, 47.25]) face(u, y, 0.51, pitch - 0.83, 0.14, 0.13, 'metal');
        face(u - pitch * 0.5, 42.8, 0.45, 0.5, 17.5, 0.92, 'stone', 0.98);
      }
    }
    tower(x(190.2), 393.3, 13.3, 20.6, GROUND, 59);
    for (const z of REAR_PIER_Z) {
      for (const u of REAR_PIER_X) {
        pier(x(u), z, 1.85, 2.3, GROUND, 31.55);
      }
    }
    box((wingStart + wingEnd) / 2, 28.85, 391.5, 149, 0.6, 16.8, 'trim', 0.95);

    // Return from each wing to the central entrance, behind the end pavilion.
    block(...limits(35, 50), 411, 431, GROUND, 26.2, 'stone', 0.96);
    block(...limits(35, 50), 411, 431, 26.2, 26.45, 'roof', 0.94);
    const returnFace = elevation('x', 431, 1);
    plinth(returnFace, ...limits(35, 50));
    for (const a of [39, 45]) {
      for (const y of [10, 14.5, 19.2, 23.6]) window(returnFace, x(a), y, 2.2, 2.4, true);
    }
  }

  const entryZ = SOUTH_ENTRANCE_Z;
  const entry = elevation('x', entryZ, 1);
  for (const side of [-1, 1]) {
    const x = side * 31;
    box(x, 25.5, 410.6, 10, 50.1, 61.2, 'stone', 0.965);
    tower(x, 439.9, 9.9, 6.9, GROUND, 58.65);
    for (const z of [386, 398, 410, 422, 433]) {
      pier(side * 26.1, z, 1.6, 2.8, GROUND, 18.1, 0.94);
      box(side * 25.12, 7.2, z + 4.8, 0.28, 7, 4.8, 'shadow', 0.88);
      box(side * 24.93, 7.2, z + 4.8, 0.15, 6.55, 4.25, 'granite', 0.97);
    }
    // The ground storey has three door openings beneath the glazed hall.
    block(...(side === 1 ? [SOUTH_ENTRANCE_HALF_WIDTH, 10.6] : [-10.6, -SOUTH_ENTRANCE_HALF_WIDTH]),
      440, entryZ, GROUND, 8.6, 'granite', 0.88);
    block(...(side === 1 ? [17.4, 27] : [-27, -17.4]), 440, entryZ, GROUND, 8.6, 'granite', 0.88);
    for (const u of [side * 7.1, side * 22.2]) {
      entry(u, 4.2, 0.09, 4.9, 5.85, 0.18, 'shadow', 0.94);
      entry(u, 4.2, 0.24, 4.25, 5.32, 0.2, 'granite', 1.03);
      for (const y of [2.75, 4.16, 5.58]) entry(u, y, 0.4, 3.85, 0.18, 0.13, 'trim', 0.91);
    }
  }

  block(-26, 26, 380, entryZ, 48.5, 54.9, 'stone', 0.97);
  block(-32.3, 32.3, 382.4, 444.1, 54.9, 55.9, 'trim');
  block(-30.1, 30.1, 383.7, 443.1, 55.9, 57.8, 'stone', 0.98);
  block(-33.5, 33.5, 383.5, 443.4, 57.8, 58.38, 'trim');
  block(-31, 31, 384.4, 441.8, 58.38, 60, 'roof', 0.94);

  band(entry, -26, 26, 8.8, 1.05, 1.5, 'trim');
  band(entry, -26, 26, 45.96, 1.2, 1.45, 'trim');
  band(entry, -26, 26, 48.05, 2.25, 1.65, 'stone', 0.99);
  band(entry, -26, 26, 49.5, 0.43, 1.95, 'trim');
  band(entry, -26, 26, 50.85, 1.65, 1.3, 'stone', 0.91);
  band(entry, -26, 26, 52.05, 0.5, 2.45, 'trim', 1.03);

  for (const [a, b] of [[-26, -18.8], [-9.2, -4.8], [4.8, 9.2], [18.8, 26]]) {
    block(a, b, 438.7, entryZ - 0.13, 8.3, 48.8, 'stone', 0.95);
  }
  for (const x of [-14, 0, 14]) {
    entry(x, 27.42, -0.67, 9.6, 36.05, 0.61, 'shadow', 0.89);
    entry(x, 27.42, -0.22, 8.75, 35.15, 0.19, 'glass', 1.02);
    for (const mullion of [-4.25, -1.47, 1.47, 4.25]) {
      entry(x + mullion, 27.42, -0.05, 0.24, 35.2, 0.25, 'metal', 0.96);
    }
    for (let y = 11.55; y < 45; y += 3.2) {
      entry(x, y, -0.05, 8.8, 0.23, 0.24, 'metal');
    }
    for (const y of [21.05, 34.1]) entry(x, y, 0.11, 9.15, 0.43, 0.44, 'trim', 0.92);
    entry(x, 7.75, -0.31, 6.85, 1.12, 0.42, 'glass', 0.84);
    entry(x, 7.1, 0, 7.17, 0.32, 0.58, 'metal');
  }

  for (const x of [-24.2, -19.4, -8.95, 8.95, 19.4, 24.2]) {
    box(x, 27.5, 440.27, 1.65, 35.6, 2.4, 'stone', 0.97);
    box(x, 45.16, 441.35, 2.04, 0.63, 1.4, 'trim');
  }
  const shaftHeight = 34.7;
  for (const x of [-23.05, -9.5, 9.5, 23.05]) {
    const z = 443.1;
    box(x, 9.61, z, 3.26, 0.52, 3.26, 'granite', 0.94);
    add(new CylinderGeometry(1.38, 1.45, 0.52, 16), x, 10.13, z, 'trim');
    add(new CylinderGeometry(1.025, 1.28, shaftHeight, 16), x, 27.74, z, 'stone');
    add(new CylinderGeometry(1.23, 1.057, 0.49, 16), x, 45.33, z, 'trim');
    box(x, 45.67, z, 2.88, 0.39, 2.88, 'trim');
  }

  // Joints in the station's continuous pavement mark the route to the concourse.
  for (let z = 383; z < 444; z += 4.6) {
    box(0, GROUND + 0.01, z, 51.7, 0.016, 0.092, 'trim', 0.93);
  }
  for (const x of [-21, -14, -7, 7, 14, 21]) {
    box(x, GROUND + 0.01, 412, 0.08, 0.016, 64, 'trim', 0.91);
  }
  for (const z of [389, 403, 417, 431]) {
    box(0, 48.05, z, 52, 0.68, 0.75, 'trim', 0.92);
    for (const x of [-20, -10, 0, 10, 20]) {
      box(x, 47.57, z, 0.65, 0.22, 0.65, 'light', 0.92);
    }
  }
}
