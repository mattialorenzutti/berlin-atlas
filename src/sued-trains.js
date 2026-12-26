// Südbahnhof hall study. The regular envelope follows Sep. 369.3 and the
// model in Sep. 392.3. Section heights, platform count and roof bays are
// reconstruction choices informed by the interior perspective, Sep. 350.3.
import {BoxGeometry, CylinderGeometry, Quaternion, TorusGeometry, Vector3} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const north = 60;
const south = 380;
const length = south - north;
const middle = (south + north) / 2;
const platformLevel = -7.95;
const railLevel = -8.65;
const platformAxes = Array.from({length: 11}, (_, index) => (index - 5) * 32);
const trackAxes = platformAxes.slice(0, -1).flatMap(x => [x + 9.5, x + 22.5]);

function layTracks(box, add) {
  const sleepers = [];
  for (let z = north + .5; z < south; z += 1.6) {
    sleepers.push(new BoxGeometry(2.55, .13, .28).translate(0, 0, z - middle));
  }
  const sleeperBed = mergeGeometries(sleepers);
  for (const sleeper of sleepers) sleeper.dispose();
  box(0, -9.47, middle, 366, .94, length, 'granite', .83);
  for (const x of trackAxes) {
    box(x, -8.97, middle, 3.15, .24, length, 'granite', .59);
    add(sleeperBed.clone(), x, -8.81, middle, 'shadow', .88);
    // Standard-gauge rail heads and the darker webs and feet underneath.
    for (const offset of [-.7175, .7175]) {
      box(x + offset, -8.763, middle, .14, .14, length, 'metal', .73);
      box(x + offset, railLevel - .03, middle, .075, .06, length, 'metal', 1.34);
    }
  }
}

function furnishPlatforms(box, add) {
  for (const x of platformAxes) {
    box(x, -8.56, middle, 11.9, .88, length - 8, 'granite', .94);
    box(x, platformLevel - .085, middle, 12, .17, length - 8, 'stone', .87);
    for (const side of [-1, 1]) {
      box(x + side * 5.75, platformLevel - .07, middle, .5, .14, length - 8, 'trim', 1.05);
      box(x + side * 5.18, platformLevel - .011, middle, .07, .024, length - 8, 'granite', .58);
    }
    for (let z = north + 20; z < south - 9; z += 24) {
      if (Math.abs(x) === 32 && z > 125 && z < 315) continue;
      box(x, platformLevel + .055, z, .64, .11, .57, 'trim', .88);
      add(new CylinderGeometry(.071, .095, 3.47, 8), x, platformLevel + 1.75, z, 'metal', .67);
      box(x, platformLevel + 3.48, z, 1.58, .09, .09, 'metal', .7);
      for (const dx of [-.77, .77]) {
        add(new CylinderGeometry(.21, .14, .17, 8), x + dx, platformLevel + 3.34, z, 'light', .98);
        add(new CylinderGeometry(.1, .26, .14, 8), x + dx, platformLevel + 3.5, z, 'metal', .8);
      }
    }
    for (let z = north + 52; z < south - 15; z += 64) {
      if (Math.abs(x) === 32 && z > 120 && z < 318) continue;
      for (const side of [-1, 1]) {
        const bench = x + side * 1.08;
        for (const end of [-1, 1]) {
          box(bench, platformLevel + .2, z + end * 1.34, .51, .4, .28, 'granite', .82);
        }
        box(bench, platformLevel + .46, z, .57, .12, 3.2, 'metal', .8);
        box(bench - side * .26, platformLevel + .71, z, .1, .39, 3.2, 'metal', .75);
        box(x + side * .24, -4.92, z + 4, .13, .58, 2.65, 'shadow', .86);
        box(x + side * .32, -4.92, z + 4, .06, .45, 2.49, 'trim', .91);
      }
    }
  }
}

function buildSideWalls(box) {
  for (const side of [-1, 1]) {
    const x = side * 182;
    box(x, -5, middle, 4, 10, length, 'granite', .91);
    box(x, .39, middle, 4.3, .78, length, 'trim', .92);
    box(x, 3.1, middle, 3.7, 5.1, length, 'stone', .94);
    box(x, 5.92, middle, 4.34, .56, length, 'trim', 1.07);
    box(x, 30.55, middle, 3.8, 3.45, length, 'stone', .98);
    box(x, 32.48, middle, 4.18, .46, length, 'trim', .95);
    box(x, 34.04, middle, 3.75, 2.65, length, 'stone', .95);
    box(x, 35.63, middle, 4.36, .5, length, 'trim', 1.07);
    box(x, 36.56, middle, 3.8, 1.38, length, 'stone', .92);
    box(x, 37.35, middle, 4.52, .28, length, 'trim', 1.07);

    for (let z = north + 10; z < south; z += 10) {
      box(x, 17.42, z - 5, 3.7, 23, 2.2, 'stone', .97);
      box(x, -4.6, z - 5, 4.28, 8.9, 2.8, 'granite', .86);
      box(x + side * 1.22, 17.28, z - 5, 2.78, 20.55, 1.65, 'stone', 1.035);
      box(x + side * 1.32, 6.95, z - 5, 3.04, .92, 2.25, 'trim', .99);
      box(x + side * 1.34, 27.64, z - 5, 3.13, .85, 2.22, 'trim', 1.07);
      box(x, 16.86, z, .23, 19.5, 7.34, 'glass', .9 + .04 * Math.cos(z));
      box(x, 27.12, z, 2.48, .65, 7.65, 'trim', .93);
      box(x, 6.81, z, 2.55, .63, 7.65, 'trim', 1.03);
      box(x, 18.57, z, .83, .38, 7.6, 'metal', .8);
      for (const offset of [-3.65, -1.84, 0, 1.84, 3.65]) {
        box(x, 16.87, z + offset, .8, 19.5, .19, 'metal', .74);
      }
      for (const y of [11.3, 15.55, 22.69]) {
        box(x, y, z, .49, .15, 7.53, 'metal', .85);
      }
      box(x + side * 1.91, 31.19, z, .29, .8, 5.48, 'granite', .91);
      box(x - side * 2.13, -3.9, z, .54, 2.2, 6.5, 'stone', .85);
      box(x - side * 2.38, -3.9, z, .22, 1.71, 5.94, 'granite', .87);
    }
    box(x, 17.42, south - .9, 3.7, 23, 2.2, 'stone', .97);
  }
}

function buildRailMap(box, add) {
  // Sep. 350.4 records the relief format and the European network. The
  // coastline and routes here are an interpretive diagram of the drawing.
  box(179.53, 13, middle, .88, 24, 75, 'stone', .84);
  box(179.03, 13, middle, .23, 20.3, 66, 'trim', .85);
  box(178.89, 13, middle, .22, 18.97, 64.7, 'stone', 1.05);
  for (const side of [-1, 1]) {
    box(178.8, 13, middle + side * 33.5, .53, 22.01, 1.12, 'trim', 1.065);
    box(178.8, 13 + side * 10.45, middle, .53, 1.12, 68, 'trim', 1.065);
    for (const offset of [35.1, 37.25]) {
      const z = middle + side * offset;
      add(new CylinderGeometry(.91, 1.02, 21, 18), 179.4, 12.92, z, 'stone', .98);
      box(179.34, 2.13, z, 2.17, .58, 2.17, 'trim', 1.06);
      box(179.34, 23.68, z, 2.13, .53, 2.12, 'trim', 1.06);
    }
  }
  box(179.15, 25.55, middle, 1.34, .97, 76.7, 'trim', .97);
  box(179.05, 26.28, middle, 1.62, .49, 77.2, 'trim', 1.09);
  for (let z = middle - 31.5; z <= middle + 31.5; z += 3) {
    box(178.6, 24.92, z, .31, .35, 1.05, 'stone', .88);
  }
  for (let z = middle - 32; z <= middle + 32; z += 16) {
    box(179.1, -3.57, z, 1.49, 7.96, 10.68, 'granite', .89);
    box(178.31, -3.31, z, .27, 6.46, 7.83, 'shadow', .92);
    box(178.2, -3.31, z, .19, 6.05, 7.38, 'metal', .75);
    for (const side of [-1, 1]) {
      box(178.17, -3.36, z + side * 4.53, .48, 7.23, .49, 'trim', 1.02);
      box(178.17, -.79, z + side * 1.91, .28, .09, 3.29, 'metal', 1.02);
    }
  }

  const contours = [
    [[-30,4],[-28,5.9],[-24,6.1],[-23,7.9],[-22,9],[-22,10.5],[-25,11.1],[-24.1,12.4],[-22,12.1],[-19.5,13.2],[-18.1,14.75],[-15.2,15],[-16.2,16.55],[-14.2,17.7],[-13,16.2],[-13.1,15.4],[-10.2,15.15],[-9.6,16.55],[-9.1,17.6],[-7.4,18.55],[-8.1,19.2],[-10,18.35],[-13.3,18.9],[-13.1,20.1],[-11.2,21.7],[-7.6,22.1]],
    [[.3,22.05],[-1.65,20.65],[-1.75,19.5],[-2.6,17.35],[-.4,17.1],[1.2,18.1],[2.9,18.3],[5.4,17.9],[4.2,16.6],[2.4,16.55],[2.7,15.4],[5.1,14.45],[5.45,13.7],[9,13.28],[11,14.04],[14.65,13.4],[17.7,12.55],[19.25,11.03],[21.3,11.32],[20.4,9.02],[22.4,8.06],[22.95,7.21],[18.17,6.68],[16.1,7.29],[14.4,6.92],[12.7,7.48],[10.35,7.08],[9.18,6],[9.88,5.5],[8.1,4.58],[7.5,5.53],[6,5.55],[5.35,7.42],[3.9,8.17],[2.35,7.98],[1.84,6.91],[2.68,6.38],[2.21,5.65],[.42,5.92],[-.5,7.1],[-2.4,7.75],[-3.95,9.45],[-6.05,9.2],[-7.5,8.08],[-10.5,8.39],[-12.14,7.6],[-13.34,6.47],[-15.9,5.7],[-18,5.7],[-18.95,4.27],[-21.08,4],[-22.02,4.65],[-24.21,4.2]],
    [[-23.85,16.35],[-24.9,16.82],[-23.86,18.12],[-24.73,18.63],[-24.22,20.1],[-21.84,20.95],[-21.5,20.35],[-22.36,19.2],[-21.21,18.73],[-21.45,17.48],[-19.58,16.72],[-19.69,15.75],[-18.8,15.2],[-20.62,14.72],[-23.2,15.1],[-22.62,16.2],[-23.85,16.35]],
    [[-28.53,16.28],[-29.75,16.12],[-28.9,17.1],[-28.39,18.3],[-26.97,18.72],[-26.45,18.1],[-26.83,16.71],[-28.53,16.28]],
    [[-1.8,4.88],[-.8,5.12],[.5,4.76],[.11,4.35],[-1.8,4.88]],
  ];
  const cities = [
    [-20,15.6],[-18.5,12.4],[-15.8,14],[-13,13.12],[-10,14.3],[-7,14.7],[-3,15.4],[2.1,14.7],[7,14.85],[13.3,16.93],[22.2,18.7],
    [-19.6,7.3],[-14.4,9.52],[-10.8,10.57],[-7.6,11.78],[-4.4,11.25],[-1.6,11.1],[2.5,11],[6.1,10.71],[11.9,10.4],[18.2,12.29],[-1.7,8.8],[.2,7.3],[6.8,7.4],[12.9,7.94],[20.8,8.93],
  ];
  const routes = [
    [0,1,12,11],[1,2,3,4,5,7,8,9,10],[3,13,12],[4,14,15,16,17,18,19,20],[6,5,15,21,22],[7,16,21],[8,17,24],[9,20,25],[13,14,21],[18,23,24,25],
  ];
  const up = new Vector3(0, 1, 0);
  const stroke = (a, b, x, radius, material, tone) => {
    const delta = new Vector3(0, b[1] - a[1], b[0] - a[0]);
    const geometry = new CylinderGeometry(radius, radius, delta.length(), 6);
    geometry.applyQuaternion(new Quaternion().setFromUnitVectors(up, delta.normalize()));
    add(geometry, x, (a[1] + b[1]) / 2, middle + (a[0] + b[0]) / 2, material, tone);
  };
  for (const contour of contours) {
    for (let i = 1; i < contour.length; i++) stroke(contour[i - 1], contour[i], 178.751, .058, 'granite', 1.02);
  }
  for (const route of routes) {
    for (let i = 1; i < route.length; i++) stroke(cities[route[i - 1]], cities[route[i]], 178.715, .038, 'metal', .85);
  }
  for (const [z, y] of cities) {
    add(new CylinderGeometry(.14, .14, .14, 10).rotateZ(Math.PI / 2), 178.695, y, middle + z, 'trim', 1.12);
  }

  for (const z of [middle - 26, middle, middle + 26]) {
    const x = 165;
    box(x, 25.97, z, .12, 19.4, .12, 'metal', .8);
    add(new TorusGeometry(1.78, .077, 8, 40).rotateX(Math.PI / 2), x, 16.22, z, 'metal', .89);
    add(new TorusGeometry(1.15, .06, 6, 32).rotateX(Math.PI / 2), x, 17.05, z, 'metal', .89);
    for (let index = 0; index < 10; index++) {
      const angle = index * Math.PI / 5;
      const lampX = x + Math.sin(angle) * 1.78;
      const lampZ = z + Math.cos(angle) * 1.78;
      box(lampX, 16.51, lampZ, .095, .58, .095, 'metal', .83);
      box(lampX, 16.91, lampZ, .19, .28, .19, 'light', 1.08);
    }
  }
}

function buildPiers(box) {
  for (const x of [-128, -64, 64, 128]) {
    for (let z = 100; z < south; z += 40) {
      box(x, -7.58, z, 4.48, .74, 5.68, 'granite', .92);
      box(x, -5.74, z, 3.86, 2.95, 4.94, 'granite', 1.01);
      box(x, -4.13, z, 4.03, .27, 5.13, 'trim', 1.06);
      box(x, 14.4, z, 3.35, 36.8, 4.39, 'stone', .98);
      for (const side of [-1, 1]) {
        box(x + side * 1.65, 14.4, z, .35, 36.8, 3.26, 'trim', .93);
        box(x, 14.4, z + side * 2.18, 2.66, 36.8, .27, 'trim', .95);
      }
      box(x, 33.05, z, 4.07, .7, 5.03, 'trim', 1.06);
      box(x, 33.71, z, 4.67, .62, 5.59, 'trim', 1.03);
      box(x, 34.52, z, 4.8, 1, 5.76, 'stone', .97);
    }
  }
}

function buildRoof(box) {
  const axes = [-184, ...Array.from({length: 23}, (_, i) => (i - 11) * 16), 184];
  for (const side of [-1, 1]) {
    box(side * 32, 38.64, middle, .56, 2.51, length, 'glass', 1.04);
    for (let z = north; z <= south; z += 4) {
      box(side * 32, 38.64, z, .73, 2.51, .16, 'metal', .9);
    }
    for (const [y, h] of [[37.3, .45], [39.94, .65], [40.74, .3]]) {
      box(side * 32, y, middle, 1.32, h, length, 'trim', 1.03);
    }
  }
  for (let index = 0; index < axes.length - 1; index++) {
    const west = axes[index];
    const east = axes[index + 1];
    const x = (west + east) / 2;
    const width = east - west;
    const central = Math.abs(x) < 32;
    const top = central ? 40.53 : 37.3;
    const sideLights = [88, 152].includes(Math.abs(x));
    box(west, top - .63, middle, .93, 1.2, length, 'stone', .97);
    box(west, top - 1.33, middle, 1.31, .21, length, 'trim', 1.03);
    if (index === axes.length - 2) {
      box(east, top - .63, middle, .93, 1.2, length, 'stone', .97);
    }
    for (let z = north + 10; z < south; z += 20) {
      const primary = (z - north - 10) % 40 === 0;
      const skylight = central || (sideLights && !primary);
      const seam = z - 10;
      box(x, top - (primary ? 1.3 : .87), seam, width, primary ? 2.6 : 1.73, primary ? 2.1 : 1.35, 'stone', .98);
      box(x, top - (primary ? 2.64 : 1.78), seam, width, .29, primary ? 2.42 : 1.61, 'trim', 1.025);
      if (skylight) {
        const inset = central ? 2 : 3.4;
        const inner = width - inset * 2;
        for (const side of [-1, 1]) {
          box(x + side * (width - inset) / 2, top - .2, z, inset, .63, 20, 'roof', .97);
          box(x, top - .2, z + side * 8, inner, .63, 4, 'roof', .97);
          box(x + side * inner / 2, top + .22, z, .48, .54, 12.6, 'metal', .88);
          box(x, top + .22, z + side * 6.1, inner, .54, .4, 'metal', .88);
        }
        box(x, top + .24, z, inner, .16, 12, 'glass', central ? 1.12 : 1);
        for (const dz of [-4, -2, 0, 2, 4]) {
          box(x, top + .32, z + dz, inner, .13, .125, 'metal', .76);
        }
        for (const dx of [-inner / 4, 0, inner / 4]) {
          box(x + dx, top + .34, z, .13, .18, 12, 'metal', .76);
        }
      } else {
        const variation = .96 + .035 * Math.cos(index * 5 + z / 20);
        box(x, top - .34, z, width - .02, .67, 19.98, 'roof', variation);
        for (const side of [-1, 1]) {
          box(x + side * (width / 2 - 1.05), top - .89, z, .86, .48, 18.4, 'trim', .94);
          box(x, top - .89, z + side * 8.83, width - 2, .48, .83, 'trim', .94);
        }
        box(x, top - .68, z, width - 3, .18, 16.97, 'stone', .88);
        box(x - width / 2 + .13, top + .01, z, .095, .085, 20, 'metal', .78);
      }
    }
    box(x, top - 1.17, south, width, 2.35, 1.17, 'stone', .98);
    box(x, top + .085, south, width, .2, 1.36, 'trim', 1.02);
  }
}

function buildTrain(box, add, x, front, direction, coaches) {
  const at = distance => front + direction * distance;
  box(x, -7.8, at(8.2), 2.95, .53, 16.4, 'shadow', .72);
  add(new CylinderGeometry(1.01, 1.01, 10.2, 20).rotateX(Math.PI / 2), x, -6.08, at(6.35), 'metal', .48);
  add(new CylinderGeometry(.86, .86, .32, 20).rotateX(Math.PI / 2), x, -6.08, at(1.14), 'shadow', .65);
  for (const distance of [2.46, 5.52, 8.57]) {
    add(new TorusGeometry(1.015, .045, 5, 20), x, -6.08, at(distance), 'metal', .84);
  }
  add(new CylinderGeometry(.36, .29, .8, 12), x, -4.77, at(2.6), 'metal', .62);
  add(new CylinderGeometry(.48, .36, .53, 12), x, -4.92, at(6.9), 'metal', .68);
  box(x, -6.36, at(12.13), 3.04, 2.83, 3.21, 'metal', .57);
  box(x, -4.82, at(12.13), 3.18, .3, 3.39, 'roof', .59);
  box(x, -6.75, at(16.39), 2.98, 1.93, 5.12, 'metal', .59);
  box(x, -5.69, at(16.65), 2.6, .27, 3.92, 'shadow', .68);
  add(new CylinderGeometry(.249, .249, .25, 12).rotateX(Math.PI / 2), x, -6.05, at(.86), 'light', 1.09);
  for (const side of [-1, 1]) {
    const out = x + side * 1.54;
    box(out, -5.99, at(11.8), .12, .84, 1.04, 'glass', .72);
    box(x + side * .94, -7.63, at(7.6), .15, .13, 6.92, 'metal', .92);
    add(new CylinderGeometry(.17, .17, .44, 10).rotateX(Math.PI / 2), x + side * 1.05, -7.69, at(.36), 'metal', .76);
    for (const distance of [2.05, 4.04, 6.45, 8.85, 11.25, 14.66, 17.66]) {
      const radius = distance > 4 && distance < 12 ? .73 : .43;
      add(new CylinderGeometry(radius, radius, .23, 14).rotateZ(Math.PI / 2), x + side * .76, railLevel + radius, at(distance), 'shadow', .73);
    }
  }
  for (let coach = 0; coach < coaches; coach++) {
    const z = at(30.7 + coach * 23.35);
    box(x, -6.35, z, 3.01, 2.71, 22.7, 'metal', coach % 2 ? .69 : .64);
    box(x, -7.8, z, 2.79, .46, 22.77, 'shadow', .68);
    const roof = new CylinderGeometry(1, 1, 22.8, 16, 1, false, 0, Math.PI);
    roof.rotateY(Math.PI / 2).rotateX(Math.PI / 2).scale(1.53, .48, 1);
    add(roof, x, -4.99, z, 'roof', .72);
    for (const side of [-1, 1]) {
      box(x + side * 1.517, -6.51, z, .042, .095, 22.26, 'trim', .79);
      for (let window = 0; window < 10; window++) {
        const offset = (window - 4.5) * 1.85;
        box(x + side * 1.524, -5.96, z + offset, .075, .89, 1.48, 'trim', .66);
        box(x + side * 1.567, -5.96, z + offset, .035, .74, 1.33, 'glass', .76);
        box(x + side * 1.59, -5.96, z + offset, .05, .74, .065, 'metal', .81);
      }
      for (const end of [-1, 1]) {
        box(x + side * 1.523, -6.27, z + end * 10.23, .044, 2.42, 1.16, 'shadow', 1.03);
        box(x + side * 1.553, -5.87, z + end * 10.23, .043, .87, .71, 'glass', .72);
        for (const axle of [6.66, 8.18]) {
          add(new CylinderGeometry(.44, .44, .23, 12).rotateZ(Math.PI / 2), x + side * .76, railLevel + .44, z + end * axle, 'shadow', .7);
        }
      }
    }
  }
}

export function buildTrains({box, add,steam=true}) {
  layTracks(box, add);
  furnishPlatforms(box, add);
  buildSideWalls(box);
  buildRailMap(box, add);
  buildPiers(box);
  buildRoof(box);
  if(steam)buildSteam({box,add});
}

export function buildSteam({box,add}){
  // Period silhouettes orient the track-level view, as in Sep. 350.3.
  buildTrain(box, add, 41.5, 140, 1, 4);
  buildTrain(box, add, -54.5, 275, -1, 4);
  buildTrain(box, add, 105.5, 303, -1, 4);
  buildTrain(box, add, -137.5, 155, 1, 3);
}

// A hypothetical electric fleet for the contemporary reuse scenario.
export function buildElectric({box,add}){
  for(const [x,start,dir] of [[41.5,140,1],[-54.5,275,-1],[105.5,303,-1],[-137.5,155,1]]){
    const coach=(z,w,h,d,y,kind,t=1)=>box(x,y,start+dir*z,w,h,d,kind,t);
    for(let car=0;car<5;car++){
      const z=car*23+12;
      coach(z,3.04,2.7,22.6,-6.23,'trim',.94);
      coach(z,2.72,.32,22.3,-4.75,'metal');
      coach(z,2.95,.73,22.4,-7.87,'granite',.76);
      for(const side of [-1,1]){
        box(x+side*1.53,-5.99,start+dir*z,.06,1.04,22.45,'shadow');
        box(x+side*1.533,-6.88,start+dir*z,.07,.22,22.5,'roof');
        for(let i=-4;i<=4;i++)
          box(x+side*1.57,-5.98,start+dir*(z+i*2.05),.06,.88,1.86,'glass');
        for(const end of [-1,1]){
          const v=start+dir*(z+end*9.96);
          box(x+side*1.565,-6.3,v,.1,2.46,1.66,'roof');
          box(x+side*1.64,-5.99,v,.07,.9,1.24,'glass');
          for(const off of [-.84,.84])
            add(new CylinderGeometry(.44,.44,.2,12).rotateZ(Math.PI/2),x+side*.75,-8.21,start+dir*(z+end*7.8+off),'shadow');
        }
      }
    }
    coach(.58,2.76,1.43,.33,-5.91,'glass',.57);
    coach(.39,2.63,.22,.15,-6.98,'light');
    coach(.38,1.06,.42,.48,-7.73,'metal');
  }
}
