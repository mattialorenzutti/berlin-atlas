import * as THREE from 'three';
import {ARCH_DISTANCE} from './alignment.js';
import {bronzeHead, workshop} from './pylon-sculpture.js';

const sides = [-1, 1];
const portico = {
  columns: [2.8, 8, 13.2, 18.4, 36.4, 41.6],
  gate: 27.4, halfWidth: 6.9, radius: 2.94,
  rows: [57.4, 65],
  footWidth: 2.52,
  returnX: 45.8,
  returnWidth: 3.6,
  returnInner: 53.8,
  returnOuter: 67.45,
};

export function porticoBlocked(u, v, margin = .33) {
  const x = Math.abs(u);
  const z = Math.abs(v - ARCH_DISTANCE);
  const {columns, rows, footWidth, returnX, returnWidth, returnInner, returnOuter} = portico;
  if (z < returnInner - margin || z > returnOuter + margin) return false;
  if (Math.abs(x - returnX) <= returnWidth / 2 + margin) return true;
  const off = Math.abs(x - portico.gate);
  if (z >= rows[0] - 1.55 - margin && z <= rows[1] + 1.55 + margin
    && off >= portico.radius - margin && off <= portico.halfWidth + margin) return true;
  const clearance = footWidth / 2 + margin;
  return rows.some(row => Math.abs(z - row) <= clearance)
    && columns.some(column => Math.abs(x - column) <= clearance);
}

// All sculptural motifs are original. Model in a local X/Y/Z frame, then
// compress relief depth and turn the group onto its own face of the stone.
function carving(add, origin, size, turn, depth = 1, detail = false) {
  const [x, y, z] = origin;
  const segments = detail ? 14 : 6;
  const surface = detail ? 1.06 : 1.15;

  function place(geometry, tone = surface) {
    geometry.scale(size, size, size * depth).rotateY(turn);
    add(geometry, x, y, z, tone);
  }

  function oval(at, radii, tilt = 0, tone) {
    const geometry = new THREE.SphereGeometry(1, segments, detail ? 8 : 4);
    geometry.scale(...radii).rotateZ(tilt).translate(...at);
    place(geometry, tone);
  }

  function limb(at, to, radius, tip, tone) {
    const start = new THREE.Vector3(...at);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const geometry = new THREE.CylinderGeometry(tip, radius, direction.length(), segments);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), direction.normalize(),
    ));
    geometry.translate(...start.lerp(end, .5));
    place(geometry, tone);
  }

  function folds(rings, phase, tone) {
    const {loft, pieces} = workshop();
    const rows = rings.map(([cx, cy, cz, rx, rz]) => [cy, cx, cz, rx, rz]);
    loft(rows, detail ? 24 : 12, (a, row) => 1 + .10 * Math.cos(a * 6 + phase + rows[row][0] * 2));
    place(pieces[0].g, tone);
  }

  function head(shift, tone) {
    if (detail) {
      bronzeHead(shift < 0 ? -1 : 1, geometry => {
        geometry.scale(.153, .153, .14).rotateY(shift * 3).translate(shift * .4, .778, .008);
        place(geometry, tone);
      });
      return;
    }
    limb([0, .75, .012], [shift * .4, .85, .017], .056, .048, tone);
    oval([shift * .4, .885, .030], [.073, .103, .064], shift, tone);
    oval([shift * .4, .927, .017], [.078, .066, .072], shift, tone * .88);
    oval([shift * .4, .873, .095], [.019, .026, .019], 0, tone);
    oval([shift * .4, .841, .075], [.041, .024, .033], 0, tone);
  }

  return {oval, limb, folds, head};
}

const gestures = [
  [[-.25, .59, .10], [-.31, .73, .12], [.20, .58, .17], [.09, .53, .24]],
  [[-.21, .62, .12], [-.12, .72, .19], [.20, .61, .10], [.31, .71, .13]],
  [[-.24, .69, .11], [-.34, .64, .12], [.23, .67, .13], [.25, .83, .15]],
  [[-.20, .62, .10], [-.26, .51, .14], [.21, .61, .12], [.14, .49, .20]],
];

function drapedFigure({oval, limb, folds, head}, pose, tone) {
  const shift = (pose - 1.5) * .047;
  const [leftElbow, leftHand, rightElbow, rightHand] = gestures[pose];

  // The garment curves around a weight-bearing leg and breaks over both feet.
  oval([-.092, .04, .075], [.069, .033, .116], .15, tone);
  oval([.10, .043, .099], [.067, .035, .115], -.12, tone);
  folds([
    [shift * .6, .052, .005, .161, .081],
    [shift, .15, .013, .178, .112],
    [shift, .30, .031, .139, .135],
    [shift * .45, .46, .018, .143, .117],
    [0, .57, .004, .115, .098],
    [-shift * .35, .68, .012, .166, .109],
    [0, .76, .008, .151, .081],
    [0, .792, .009, .071, .055],
  ], pose, tone);
  oval([0, .76, .012], [.151, .05, .086], shift, tone);
  head(shift, tone);
  for (const [sign, elbow, hand] of [[-1, leftElbow, leftHand], [1, rightElbow, rightHand]]) {
    const shoulder = [sign * .135, .734, .024];
    oval(shoulder, [.073, .081, .073], sign * .38, tone);
    limb(shoulder, elbow, .057, .043, tone);
    oval(elbow, [.044, .046, .048], 0, tone);
    limb(elbow, hand, .043, .027, tone);
    oval(hand, [.035, .049, .029], sign * .37, tone);
  }
}

function horse({oval, limb}, raised) {
  const tone = .67;
  oval([0, .52, -.02], [.176, .186, .367], 0, tone);
  oval([0, .52, -.29], [.171, .196, .18], 0, tone);
  oval([0, .54, .25], [.157, .198, .173], 0, tone);
  limb([0, .54, .239], [0, .83, .362], .139, .078, tone);
  limb([0, .69, .203], [0, .90, .317], .059, .042, tone * .80);
  oval([0, .82, .412], [.078, .093, .127], 0, tone);
  oval([0, .774, .521], [.056, .052, .074], 0, tone);
  for (const x of [-.044, .044]) {
    limb([x, .868, .383], [x * 1.2, .969, .366], .031, .005, tone);
    oval([x * 1.42, .847, .451], [.017, .018, .018], 0, tone * .72);
  }

  for (const side of sides) {
    const x = side * .109;
    for (const fore of [-1, 1]) {
      const lifted = fore === 1 && side === raised;
      const upper = [x, .462, fore * .235];
      const knee = [x * 1.03, lifted ? .31 : .224, fore * .234 + (lifted ? .112 : -.035)];
      const foot = [x * 1.08, lifted ? .202 : .035, fore * .254 + (lifted ? .177 : 0)];
      limb(upper, knee, .084, .039, tone);
      oval(knee, [.046, .052, .049], 0, tone);
      limb(knee, foot, .035, .026, tone);
      oval(foot, [.047, .035, .064], 0, tone * .8);
    }
  }
  limb([0, .62, -.392], [.013, .408, -.472], .055, .039, tone);
  limb([.013, .408, -.472], [.048, .222, -.432], .039, .016, tone);
}

function buildPortico({add, box, drum}, face) {
  const at = distance => ARCH_DISTANCE + face * distance;
  const {columns, rows, footWidth, returnX, returnWidth, returnInner, returnOuter} = portico;
  const roofCenter = (rows[0] + rows[1]) / 2;
  for (const [y, width, height, depth, tone] of [
    [13.26, 93.8, 1.4, 11.45, .94],
    [14.12, 94.6, .32, 12.1, 1.09],
    [14.40, 96, .24, 13.0, .87],
    [14.83, 96.7, .62, 13.45, 1.14],
    [15.26, 95.6, .24, 12.65, 1.03],
  ]) box(0, y, at(roofCenter), width, height, depth, tone);
  for (const row of rows) {
    box(0, 11.96, at(row), 93.2, .65, 2.94, 1.02);
    box(0, 12.44, at(row), 93.8, .31, 3.47, 1.11);
  }
  for (const side of sides) {
    const returnDepth = returnOuter - returnInner;
    const returnCenter = (returnOuter + returnInner) / 2;
    const gatepost = side * returnX;
    box(gatepost, 1.02, at(returnCenter), returnWidth, .84, returnDepth, .92);
    box(gatepost, 6.32, at(returnCenter), returnWidth - .38, 10.0, returnDepth - .30, 1.03);
    box(gatepost, 11.48, at(returnCenter), returnWidth, .72, returnDepth, 1.13);
    for (const [i, x] of columns.entries()) {
      box(side * x, 12.09, at(roofCenter), 1.66, .92, 7.6, 1.07);
      for (const row of rows) {
        const u = side * x;
        const z = at(row);
        box(u, .91, z, footWidth, .64, footWidth, 1.03);
        drum(u, 1.38, z, 1.16, .30, 1.1, 20);
        add(new THREE.CylinderGeometry(.82, 1.04, 9.23, 20), u, 6.13, z, .86 + .025 * (i % 3));
        drum(u, 10.86, z, .93, .23, 1.1, 20);
        add(new THREE.CylinderGeometry(1.15, .91, .36, 20), u, 11.15, z, 1.04);
        box(u, 11.48, z, 2.51, .4, 2.51, 1.13);
      }
    }
  }
}

function pierBand({add,figure=add}, x, z, turn, width, motif) {
  const place = (u, y, v) => [x + Math.cos(turn) * u + Math.sin(turn) * v, y,
    z - Math.sin(turn) * u + Math.cos(turn) * v];
  const frame = (u, y, w, h, d, tone, v = .12) => add(
    new THREE.BoxGeometry(w, h, d).rotateY(turn), ...place(u, y, v), tone,
  );
  frame(0, 17.27, width, 11.66, 4.6, .91, -2.25);
  for (const [y, h, d, tone] of [
    [11.38, .32, 1.16, 1.09], [11.86, .64, 1.52, 1.13],
    [12.38, .34, .96, .93], [22.08, .44, 1.28, 1.08],
    [22.64, .64, 1.53, 1.13], [23.08, .24, 1.08, .95],
  ]) frame(0, y, width + .72, h, d, tone);
  const panels = Math.round(width / 14.5);
  const pitch = width / panels;
  for (let i = 0; i < panels; i++) {
    const center = pitch * (i + .5) - width / 2;
    frame(center, 17.29, pitch - .27, 9.60, .14, .86, .11);
    frame(center, 13.32, pitch - .31, .17, .31, .97);
    for (const s of sides) frame(center + s * (pitch / 2 - .2), 17.28, .17, 9.38, .37, .98);
    const count = Math.round(pitch / 2.55);
    for (let j = 0; j < count; j++) {
      const pose = (motif + i * 3 + j) % gestures.length;
      const offset = center + ((j + .5) / count - .5) * (pitch - .32);
      const raised = (j + i) % 3 === 1;
      const scale = [7.85, 8.34, 7.6, 8.07][pose] - (raised ? 1.17 : 0);
      const relief = carving(figure, place(offset, raised ? 14.02 : 12.66, raised ? .14 : .22),
        scale, turn + .13 * (pose - 1.5), raised ? .17 : .35);
      drapedFigure(relief, pose, raised ? .98 : 1.05 + .025 * (pose % 2));
    }
  }
}

// BLDAM Sep. 286.1–3: paired portals on the near screen, with the
// second pair of figures visible through the opening on the far screen.
function buildGates({add, box, bronze}, face) {
  const {gate: gateCenter, halfWidth: gateHalfWidth, radius, rows} = portico;
  const z = ARCH_DISTANCE + face * (rows[0]+rows[1])/2;
  const depth = rows[1]-rows[0]+3.1;
  const spring = 7.85;
  const head = new THREE.Shape();
  head.moveTo(-gateHalfWidth, spring);
  head.lineTo(-radius, spring);
  head.absarc(0, spring, radius, Math.PI, 0, true);
  head.lineTo(gateHalfWidth, spring);
  head.lineTo(gateHalfWidth, 11.72);
  head.lineTo(-gateHalfWidth, 11.72);
  head.closePath();
  const surround = new THREE.Shape();
  surround.absarc(0, spring, radius, 0, Math.PI);
  surround.lineTo(-radius - .66, spring);
  surround.absarc(0, spring, radius + .66, Math.PI, 0, true);
  surround.closePath();
  for (const side of sides) {
    const x = side * gateCenter;
    add(new THREE.ExtrudeGeometry(head, {depth, curveSegments: 18, bevelEnabled: false}),
      x, 0, z-depth/2, 1.04);
    for(const t of sides){
      box(x+t*(gateHalfWidth+radius)/2,spring/2,z,gateHalfWidth-radius,spring,depth,1.04);
      add(new THREE.ExtrudeGeometry(surround, {depth:.22,curveSegments:18,bevelEnabled:false}),
        x,0,z+t*depth/2-.11,1.14);
      for(const end of sides){
        box(x+t*(radius+.33),spring/2,z+end*depth/2,.66,spring,.34,1.14);
      }
    }
    box(x,13.52,z,gateHalfWidth*2+.36,3.76,depth+3.2,1.08);
    for(let i=0;i<4;i++)box(x,15.91+i*1.07,z,14.3-1.76*i,1.08,12.9-i*1.8,1.1);
    {
      const figure = carving(bronze, [x,19.69,z], 9.4, face===1 ? 0 : Math.PI, 1, true);
      drapedFigure(figure, 2, .69);
      figure.limb([.25, .04, .15], [.25, 1.10, .15], .013, .011, .73);
      figure.limb([.25, 1.07, .15], [.25, 1.12, .15], .010, .031, .76);
      figure.limb([.25, 1.12, .15], [.25, 1.22, .15], .031, 0, .76);
    }
  }
}

export function buildArchSculpture(parts) {
  const {add, box, bronze = add} = parts;
  for (const side of sides) {
    buildPortico(parts, side);
    buildGates({add,box,bronze},side);
    for (const pier of sides) {
      pierBand(parts, pier * 65.42, ARCH_DISTANCE + side * 58.23, side === 1 ? 0 : Math.PI, 35.62,
        pier === side ? 0 : 2);
    }
    pierBand(parts, side * 83.23, ARCH_DISTANCE, side * Math.PI / 2, 116.46, side === 1 ? 1 : 3);

    const z = ARCH_DISTANCE + side * 43;
    const turn = side === 1 ? 0 : Math.PI;
    box(0, 117.51, z, 29, 1.02, 18, .94);
    box(0, 118.38, z, 26.5, .72, 16.8, 1.10);
    for (const sign of sides) {
      horse(carving(bronze, [sign * 3.3, 118.75, z + side * 1.55], 9.3, turn, 1, true), sign);
      drapedFigure(carving(bronze, [sign * 9.7, 118.75, z + side * .4], 8.4, turn, 1, true),
        sign === side ? 1 : 2, .71);
    }
    drapedFigure(carving(bronze, [0, 119.35, z - side * 4.15], 9.8, turn, 1, true), 2, .74);
  }
}

// Shared sculptural vocabulary for explicitly interpretive plaza studies.
export function standingStudy(add,origin,scale,angle,pose){
  drapedFigure(carving(add,origin,scale,angle),pose,.86);
}
