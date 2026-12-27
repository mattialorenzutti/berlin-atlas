import { ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three';

const ground = .45;
const wingStart = 46;
const wingEnd = 172;
const wingBays = 21;
const wingPitch = (wingEnd - wingStart) / wingBays;
const directions = [-1, 1];

export const NORTH_ENTRY_POSTS = Object.freeze(
  directions.flatMap(side => [4.2, 6.6, 9, 11.4, 13.8, 16.2].map(x => side * x)),
);

const column = new LatheGeometry([
  [0, -10.85], [1.22, -10.85], [1.22, -10.60], [1.10, -10.60],
  [1.10, -10.40], [1.04, -10.27], [1.04, -9.99], [.93, -9.80],
  [.98, -5.50], [.95, -.30], [.91, 4.85], [.84, 9.65],
  [.91, 9.84], [.91, 10.05], [1.05, 10.13], [1.13, 10.48],
  [1.23, 10.48], [1.23, 10.85], [0, 10.85],
].map(([radius, height]) => new Vector2(radius, height)), 16);

function archProfile(radius, spring) {
  const arch = new Shape();
  arch.moveTo(-radius, 0);
  arch.lineTo(radius, 0);
  arch.lineTo(radius, spring);
  arch.absarc(0, spring, radius, 0, Math.PI, false);
  arch.lineTo(-radius, 0);
  return arch;
}

const smallArch = new ExtrudeGeometry(archProfile(1.08, 2.87), {
  depth: .08, bevelEnabled: false, curveSegments: 10,
});
const archTrim = new Shape();
archTrim.moveTo(-1.33, 0);
archTrim.lineTo(-1.08, 0);
archTrim.lineTo(-1.08, 2.87);
archTrim.absarc(0, 2.87, 1.08, Math.PI, 0, true);
archTrim.lineTo(1.08, 0);
archTrim.lineTo(1.33, 0);
archTrim.lineTo(1.33, 2.87);
archTrim.absarc(0, 2.87, 1.33, 0, Math.PI, false);
archTrim.closePath();
const smallArchTrim = new ExtrudeGeometry(archTrim, {
  depth: .28, bevelEnabled: false, curveSegments: 10,
});

// Sep. 433.1–2 show the axial entrance with a five-by-five glazed screen,
// blank pylons, a lower order of columns and a second register set behind it.
// Sep. 369.3 sets the transverse entrance block in front of the railway hall.
export function buildNorth({ box, add }) {
  function block(x1, x2, y1, y2, z1, z2, material, tone = 1) {
    box((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2,
      Math.abs(x2 - x1), y2 - y1, z2 - z1, material, tone);
  }

  function cornice(x, w, y, near, far, scale = 1) {
    const d = far - near;
    const z = (near + far) / 2;
    box(x, y + .28 * scale, z, w + .48 * scale, .56 * scale, d + .48 * scale, 'trim', .93);
    box(x, y + .77 * scale, z, w + .92 * scale, .42 * scale, d + .92 * scale, 'trim');
    box(x, y + 1.07 * scale, z, w + 1.50 * scale, .18 * scale, d + 1.50 * scale, 'trim', 1.02);
    box(x, y + 1.30 * scale, z, w + 1.72 * scale, .28 * scale, d + 1.72 * scale, 'stone');
  }

  function teeth(x, w, y, z, height, pitch) {
    const count = Math.round(w / pitch);
    const span = w / count;
    box(x, y, z + .27, w, height, .35, 'trim', .79);
    for (let i = 0; i < count; i++) {
      box(x + (i + .5 - count / 2) * span, y, z, span * .46, height, .61, 'trim');
    }
  }

  function sash(x, bottom, z, w, h, columns, rows) {
    const y = bottom + h / 2;
    box(x, y, z - .06, w, h, .16, 'glass');
    for (const side of directions) {
      box(x + side * (w / 2 + .065), y, z, .18, h + .28, .36, 'metal', .77);
      box(x, y + side * (h / 2 + .065), z, w, .18, .36, 'metal', .77);
    }
    for (let i = 1; i < columns; i++) {
      const mullion = i * 2 === columns ? .13 : .071;
      box(x + w * (i / columns - .5), y, z - .19, mullion, h, .20, 'metal', .91);
    }
    for (let i = 1; i < rows; i++) {
      box(x, bottom + h * i / rows, z - .19, w, .085, .17, 'metal', .9);
    }
  }

  function ashlar(x, w, bottom, z, rows, course, pitch) {
    const left = x - w / 2;
    const right = x + w / 2;
    for (let row = 0; row < rows; row++) {
      for (let i = 0; left + (i - .5 * (row % 2)) * pitch < right; i++) {
        const run = left + (i - .5 * (row % 2)) * pitch;
        const a = Math.max(left, run) + .045;
        const b = Math.min(right, run + pitch) - .045;
        if (b <= a) continue;
        const tone = .94 + .018 * ((i * 7 + row * 3) % 5);
        box((a + b) / 2, bottom + (row + .5) * course, z, b - a, course - .083, .35, 'granite', tone);
      }
    }
  }

  // Entrance. Oversized middle opening keeps the axis clear at walking height.
  for (const x of NORTH_ENTRY_POSTS) {
    box(x, ground + 2.78, -1.15, .65, 5.56, 1.65, 'stone', .92);
    box(x, ground + .22, -1.15, .96, .44, 2.10, 'granite');
    box(x, 5.76, -1.15, .83, .47, 1.94, 'trim');
  }
  for (const side of directions) {
    block(side * 17.55, side * 26, ground, 10.1, -2.70, 1.50, 'stone');
    block(side * 17.55, side * 18.75, ground, 6, -2.70, -.2, 'trim', .91);
    block(side * 18.75, side * 26, ground, 1.55, -3.24, 1.50, 'granite');
    ashlar(side * 21.9, 6.28, 1.55, -2.76, 4, 1.19, 2.18);
  }
  box(0, 6.35, -.60, 35.1, .70, 4.55, 'trim', .92);
  box(0, 8.70, -.80, 42.9, 4, 4, 'stone', .92);
  box(0, 8.68, -2.91, 35.8, 2.43, .20, 'trim', .83);
  box(0, 8.68, -3.01, 34.9, 1.88, .14, 'stone', .95);
  for (const side of directions) {
    box(0, 8.68 + side * .99, -3.11, 35.07, .14, .18, 'trim');
    box(side * 17.51, 8.68, -3.11, .13, 2.12, .18, 'trim');
  }
  cornice(0, 43.2, 10.5, -2.75, 2.4, .8);
  block(-26, 26, 11.64, 12.55, .2, 7.0, 'stone');

  // Stone reveals and the five rows of the north concourse screen.
  const screenPitch = 9.40;
  const screenBottom = 12.55;
  const screenRise = 7.65;
  for (let row = 0; row < 5; row++) {
    const bottom = screenBottom + row * screenRise;
    box(0, bottom + .31, .83, 52, .62, 2.06, 'trim', .98);
    for (let i = -2; i <= 2; i++) {
      const x = i * screenPitch;
      sash(x, bottom + .55, 1.52, 7.30, 6.61, 7, 2);
      for (const side of directions) {
        block(x + side * 3.66, x + side * 4.04, bottom + .73, bottom + 7.15,
          -.13, 1.59, 'trim', side === -1 ? .87 : .94);
      }
      box(x, bottom + .70, .39, 7.9, .28, 1.52, 'trim');
      box(x, bottom + 7.15, .52, 7.9, .48, 1.62, 'trim', .90);
    }
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * screenPitch;
      const w = i === 0 || i === 5 ? 3.55 : 2.1;
      box(x, bottom + screenRise / 2, .60, w, screenRise, 2.10, 'stone', .91);
      for (let course = 0; course < 5; course++) {
        const width = w - (course % 2 ? .30 : 0);
        box(x, bottom + (course + .5) * screenRise / 5, -.51,
          width, screenRise / 5 - .05, .58, 'stone', .97 + .015 * (course % 3));
      }
    }
  }
  block(-26, 26, 50.8, 53.3, -.08, 6.3, 'stone');
  // Higher, closely spaced upright teeth distinguish the screen from the wings.
  teeth(0, 52, 53.36, -.25, 1.46, .78);
  box(0, 52.53, -.29, 52.2, .18, 1.2, 'trim', .97);
  cornice(0, 52, 54.25, -.35, 6.15, .9);
  block(-26, 26, 54.5, 55.2, 5.7, 60, 'roof');
  for (const x of [-19.5, -6.5, 6.5, 19.5]) {
    block(x - .32, x + .32, 53.55, 54.56, 5.9, 60, 'trim', .92);
  }
  for (const z of [9, 19, 29, 39, 49, 58]) {
    box(0, 53.6, z, 52, 1.3, .91, 'trim', .89);
  }

  for (const side of directions) {
    const x = side * 36;
    block(side * 25.24, side * 26, 12.55, 50.80, -.38, 2.1, 'stone');

    // Projecting blank pylons, rusticated through the plinth and capped by a
    // stepped attic. Long sides enclose the unpierced entrance walls.
    block(side * 26, side * 46, ground, 55.4, 0, 43, 'stone');
    box(x, 1.35, 21.2, 20.48, 1.8, 43.0, 'granite', .94);
    ashlar(x, 20.44, 2.08, -.28, 5, 1.18, 3.48);
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 10; i++) {
        box(side * 46.04, 2.08 + (row + .5) * 1.18, 2.15 + 4.25 * i,
          .35, 1.094, 4.15, 'granite', .95 + .02 * ((i + row) % 4));
      }
    }
    cornice(x, 20.56, 7.95, -.45, 43, .60);
    box(x, 30.96, -.05, 20, 44.1, .18, 'stone');
    box(x, 54.45, 21.42, 20.6, .65, 43.38, 'trim');
    box(x, 55.55, 21.45, 20.4, .70, 43.15, 'trim', .83);
    teeth(x, 20.6, 55.55, -.13, .70, .75);
    for (let i = 0; i < 56; i++) {
      const z = .36 + i * .76;
      box(side * 25.82, 55.55, z, .61, .7, .35, 'trim');
      box(side * 46.18, 55.55, z, .61, .7, .35, 'trim');
    }
    cornice(x, 20.6, 55.9, -.50, 43.17);
    for (let step = 0; step < 3; step++) {
      box(x, 57.88 + step * .92, 21.34, 19.51 - step * 1.35, .92,
        41.6 - step * 1.62, 'stone', .99 + step * .01);
    }
    block(side * 26, side * 30, ground, 53.7, 42.8, 60, 'stone', .88);
    for (const z of [10, 21, 32, 43, 54]) {
      box(side * 25.83, 8.2, z, .32, 1.67, .38, 'metal');
      box(side * 25.60, 8.2, z, .20, 1.25, .28, 'light', .83);
    }

    // The colonnaded wing has a recessed glazed wall, an upper light register
    // and an external plinth of small arched openings.
    const wingX = side * (wingStart + wingEnd) / 2;
    block(side * wingStart, side * wingEnd, ground, 8.3, 1.24, 33.8, 'granite', .86);
    block(side * wingStart, side * wingEnd, ground, 50.3, 19.5, 34, 'stone', .92);
    block(side * wingStart, side * wingEnd, 29.9, 33.7, .75, 20, 'stone');
    block(side * wingStart, side * wingEnd, 33.7, 35.6, 13.3, 20, 'stone');
    block(side * wingStart, side * wingEnd, 48.6, 50.57, 12.75, 20, 'stone');
    block(side * wingStart, side * wingEnd, 50.7, 51.47, 13.4, 34.2, 'roof');
    cornice(wingX, wingEnd - wingStart, 7.9, .26, 12.4, .64);
    cornice(wingX, wingEnd - wingStart, 32.91, .44, 17.0, .9);
    teeth(wingX, wingEnd - wingStart, 32.55, .56, .6, .81);
    cornice(wingX, wingEnd - wingStart, 50.48, 12.38, 34.0, .9);
    teeth(wingX, wingEnd - wingStart, 50.18, 12.49, .62, .82);
    for (let step = 0; step < 3; step++) {
      block(side * 47, side * 198.7, ground - .12, ground + .19 * (step + 1),
        -3.91 + step * .88, 1.34, 'granite', .89 + step * .025);
    }
    block(side * 46, side * 200, ground, 2.15, -.05, 8, 'granite', .92);
    for (let i = 0; i < wingBays; i++) {
      const center = side * (wingStart + wingPitch * (i + .5));
      const pier = side * (wingStart + wingPitch * i);
      const yShaft = 19.37;
      if (i > 0) add(column, pier, yShaft, 2.15, 'stone', .97 + .013 * (i % 4));
      box(pier, 19.32, 6.76, 1.18, 21.73, 2.3, 'stone', .91);
      sash(center, 8.68, 6.88, 4.84, 21.08, 6, 15);
      add(smallArch, center, 2.15, .57, 'shadow');
      add(smallArchTrim, center, 2.15, .4, 'trim', .89);
      for (const offset of [-.72, -.36, 0, .36, .72]) {
        box(center + offset, 3.69, .46, .069, 3.08, .13, 'metal', .83);
      }
      box(center, 5.35, .45, 1.98, .075, .12, 'metal', .83);
      ashlar(center - 2.16, 1.58, 2.15, .64, 5, 1.035, 1.10);
      ashlar(center + 2.16, 1.58, 2.15, .64, 5, 1.035, 1.10);
      box(center, 7.59, .64, 5.90, .54, .35, 'granite', .99);
      for (const sub of [-1.5, 1.5]) {
        sash(center + sub, 35.68, 14.44, 2.07, 12.79, 2, 8);
        box(center + sub, 35.68, 13.67, 2.29, .24, 1.49, 'trim');
        box(center + sub, 48.43, 13.63, 2.44, .31, 1.6, 'trim', .92);
      }
      for (const sub of [-3, 0]) {
        box(center + sub, 42.25, 13.54, .84, 13.5, 2.38, 'stone', .97);
        for (let course = 0; course < 9; course++) {
          box(center + sub, 35.9 + course * 1.54, 12.34, .88 + .12 * (course % 2),
            1.47, .27, 'stone', .99);
        }
      }
    }

    // The end pavilions advance from the wing, with shorter gridded windows
    // and a raised terminal to the upper register.
    block(side * 172, side * 199.2, ground, 31.85, 0, 35.4, 'stone', .96);
    block(side * 172, side * 199.2, 31.85, 32.3, .03, 54, 'roof');
    block(side * 172, side * 194.1, 32.3, 51.0, 11.8, 33.9, 'stone');
    const pavilionX = side * 185.6;
    cornice(pavilionX, 27.2, 31.8, -.02, 35.4, .84);
    teeth(pavilionX, 27.2, 31.5, -.07, .55, .74);
    for (let step = 0; step < 2; step++) {
      box(pavilionX, 33.19 + step * .39, 4.74, 25.8 - step * 1.23, .39,
        8.5 - step * .84, 'stone', 1.01);
    }
    cornice(side * 183.05, 22.1, 51.0, 11.75, 34.02);
    teeth(side * 183.05, 22.1, 50.78, 11.69, .52, .76);
    for (let step = 0; step < 3; step++) {
      box(side * 183.05, 52.86 + step * .86, 22.88, 21.2 - step * 1.26, .86,
        21.3 - step * 1.34, 'stone');
    }
    ashlar(pavilionX, 27.20, 2.16, -.19, 5, 1.175, 3.62);
    cornice(pavilionX, 27.24, 8.04, -.18, 35.28, .49);
    for (let row = 0; row < 6; row++) {
      const bottom = 8.94 + row * 3.64;
      for (let bay = 0; bay < 5; bay++) {
        const bayX = side * (175.3 + bay * 4.10);
        sash(bayX, bottom, -.37, 3.38, 3.16, 3, 2);
        box(bayX, bottom + .05, -.50, 3.62, .22, .78, 'trim');
      }
      for (let bay = 0; bay <= 5; bay++) {
        const pierX = side * (173.25 + bay * 4.10);
        box(pierX, bottom + 1.61, -.40, .68, 3.33, .89, 'stone', .95);
        box(pierX, bottom + .23, -.55, .83, .43, 1.1, 'trim');
      }
    }
    for (let row = 0; row < 5; row++) {
      for (let bay = 0; bay < 4; bay++) {
        const z = 5.2 + bay * 3.4;
        box(side * 199.28, 13.15 + row * 3.18, z, .20, 1.69, 1.04, 'glass', .88);
        box(side * 199.43, 12.33 + row * 3.18, z, .47, .19, 1.28, 'trim');
      }
    }

    // Returns bound the service court behind the upper wings.
    block(side * 46, side * 62, ground, 31.4, 34, 60, 'stone', .94);
    block(side * 171.5, side * 199.2, ground, 31.4, 35.4, 60, 'stone', .93);
    block(side * 62, side * 171.5, ground, 24.4, 53.5, 60, 'stone', .91);
    block(side * 46, side * 62, 31.4, 32, 33.95, 60, 'roof');
    block(side * 171.5, side * 199.2, 31.4, 32, 35.4, 60, 'roof');
    block(side * 62, side * 171.5, 24.4, 25, 53.5, 60, 'roof');
  }
}
