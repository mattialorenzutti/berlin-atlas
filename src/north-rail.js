import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const centre = -1496;
const piers = [-430,-397,-365,-329,-299,-266,-233,-200,-163,-122,-81,-40,0,40,81,122,163,200,233,266,299,329,365,397,430];
export const railBarriers=piers.flatMap(x=>[centre-101,centre,centre+101].map(z=>({x,z,w:7,d:5.3})));
for(const x of [-460,460])railBarriers.push({x,z:centre,w:8,d:208});
const ground = .16;
const deck = 10;

const hallEnd = 190;
const districtEdge = 464;
const eave = 25;
const roofRise = 14;
const span = 50;
const spanCentres = [-75, -25, 25, 75].map(offset => centre + offset);

function batches(parent) {
  const parts = [];
  function add(geometry, x, y, z, color) {
    parts.push({geometry: geometry.translate(x, y, z), color});
  }
  const box = (x, y, z, w, h, d, color) => add(new THREE.BoxGeometry(w, h, d), x, y, z, color);

  function finish(name, options = {}) {
    const geometry = mergeGeometries(parts.map(({geometry: piece, color}) => {
      const normals = piece.attributes.normal;
      const tint = new THREE.Color(color);
      const colors = new Float32Array(normals.count * 3);
      for (let i = 0; i < normals.count; i++) {
        const tone = .79 + .19 * normals.getY(i) - .07 * normals.getX(i) + .04 * normals.getZ(i);
        colors[i * 3] = tint.r * tone;
        colors[i * 3 + 1] = tint.g * tone;
        colors[i * 3 + 2] = tint.b * tone;
      }
      piece.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return piece;
    }));
    for (const part of parts) part.geometry.dispose();
    geometry.computeBoundingBox();
    const material = new THREE.MeshBasicMaterial({vertexColors: true});
    material.sunlit = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .77, ...options});
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  return {add, box, finish};
}

function viaduct(parent) {
  const structure = batches(parent);
  const {box} = structure;
  const masonry = 0xaca18e;
  const coping = 0xd0c3a8;
  box(0, deck - 1.05, centre, 928, 2.1, 208, masonry);
  for (const side of [-1, 1]) {
    const edge = centre + side * 103.3;
    box(0, deck - 1.85, edge, 928, .45, 1, coping);
    box(0, deck + .43, edge, 928, .86, 1, masonry);
    box(0, deck + .91, edge, 928, .18, 1.35, coping);
  }
  // The railway occupies a raised deck. Two existing service drives pass
  // through clear 30 m openings centred on basin-local x = ±347.
  for (const x of piers) {
    for (const z of [centre - 101, centre, centre + 101]) {
      box(x, (ground + deck - 2) / 2, z, 6, deck - 2 - ground, 4.4, masonry);
      box(x, deck - 2.55, z, 7.6, 1.1, 5.6, coping);
      box(x, ground + .32, z, 7, .64, 5.3, 0x897e70);
    }
  }
  for (const x of [-460, 460]) box(x, (ground + deck - 2) / 2, centre, 8, deck - 2 - ground, 208, masonry);
  structure.finish('Nordbahnhof rail viaduct and drive openings');
}

function tracks(parent) {
  const ballast = batches(parent);
  const rails = batches(parent);
  const platforms = ballast;
  // Share the sleeper geometry across all sixteen lines.
  const ties=new THREE.InstancedMesh(new THREE.PlaneGeometry(.34,2.63).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial(),421*16);
  ties.name='Nordbahnhof sleepers';
  const transform=new THREE.Matrix4(),ink=new THREE.Color();
  let n=0;
  parent.add(ties);
  for (const spanCentre of spanCentres) {
    for (const z of [-18, -9, 9, 18].map(offset => spanCentre + offset)) {
      ballast.box(0, deck + .12, z, 928, .24, 3.35, 0x777367);
      for (let i=0;i<=420;i++) {
        const x=(i-210)*2.2;
        const tone = Math.abs(Math.round(x / 2.2)) % 4;
        ties.setMatrixAt(n,transform.makeTranslation(x,deck+.27,z));
        ties.setColorAt(n++,ink.setHex(tone ? 0x544c43 : 0x6b5d50));
      }
      for (const offset of [-.7175, .7175]) {
        rails.box(0, deck + .38, z + offset, 928, .14, .10, 0x585654);
        rails.box(0, deck + .46, z + offset, 928, .05, .115, 0xa29f96);
      }
    }
  }
  const joint = new THREE.PlaneGeometry(.12, .28).rotateX(-Math.PI / 2);
  for (const offset of [-75, -50, -25, 0, 25, 50, 75]) {
    const z = centre + offset;
    const width = offset % 50 ? 12 : 8.8;
    platforms.box(0, deck + .46, z, 532, .92, width, 0xb7ad9a);
    platforms.box(0, deck + .94, z, 530, .06, width - 1.54, 0x969085);
    for (const side of [-1, 1]) {
      platforms.box(0, deck + .96, z + side * (width / 2 - .31), 530, .065, .21, 0xe0d4bb);
      for (let x = -258; x < 260; x += 5) {
        platforms.add(joint.clone(), x, deck + .984, z + side * (width / 2 - .62), 0x6b655b);
      }
    }
  }
  rails.finish('Nordbahnhof standard-gauge through tracks', {roughness: .56, metalness: .24});
  platforms.finish('Nordbahnhof ballast, platforms and edge courses');
}

function halls(parent) {
  const roof = batches(parent);
  const structure = batches(parent);
  const glazing = batches(parent);
  const panes = batches(parent);
  const steel = 0x505d5d;
  const roofMetal = 0x78827c;

  for (const z of spanCentres) {
    // The archival plan records the volume transverse to the basin.
    // Barrel roofs, trusses and clerestories interpret its unresolved section.
    const point = i => {
      const angle = Math.PI * i / 16;
      return new THREE.Vector3(0, eave + roofRise * Math.sin(angle), z - span / 2 * Math.cos(angle));
    };
    const arch = Array.from({length: 17}, (_, i) => point(i));
    for (let i = 0; i < arch.length - 1; i++) {
      const a = arch[i], b = arch[i + 1];
      const mid = a.clone().lerp(b, .5);
      const angle = Math.atan2(b.y - a.y, b.z - a.z);
      const slope = (length, thickness, width) => new THREE.BoxGeometry(length, thickness, width).rotateX(-angle);
      const clear = i >= 6 && i <= 9;
      const covering = clear ? glazing : roof;
      covering.add(slope(380, .3, a.distanceTo(b) + .08), 0, mid.y, mid.z, clear ? 0x709295 : roofMetal);
      structure.box(0, a.y + .15, a.z, 380.4, .28, .34, steel);
      for (let x = -188; x <= 188; x += 15.04) {
        structure.add(slope(.51, .85, a.distanceTo(b) + .22), x, mid.y - .20, mid.z, steel);
      }
    }

    for (const end of [-1, 1]) {
      const x = end * (hallEnd - .25);
      const gable = new THREE.Shape();
      gable.moveTo(-span / 2, eave);
      for (const a of arch.slice(1)) gable.lineTo(a.z - z, a.y);
      gable.closePath();
      panes.add(new THREE.ShapeGeometry(gable).rotateY(-end * Math.PI / 2),
        x, 0, z, 0x819899);
      structure.box(x, eave, z, .74, .82, span, steel);
      for (let i = 1; i < arch.length - 1; i++) {
        const a = arch[i];
        structure.box(x + end * .04, (a.y + eave) / 2, a.z, .62, a.y - eave, .29, steel);
      }
    }
  }

  for (const z of [centre - 100, centre - 50, centre, centre + 50, centre + 100]) {
    structure.box(0, eave - .6, z, 380, 1.15, 1.24, steel);
    for (let x = -188; x <= 188; x += 23.5) {
      structure.box(x, (deck + eave) / 2, z, .86, eave - deck, .86, steel);
      structure.box(x, deck + 1.48, z, 1.42, 1.03, 1.42, 0xbdb29c);
      structure.box(x, eave - 1.5, z, 2.08, .55, 1.1, steel);
    }
  }
  const exterior = [centre - 100, centre + 100];
  for (const z of exterior) {
    glazing.box(0, eave - 2.37, z, 377, 2.5, .34, 0x789093);
    for (let x = -188; x <= 188; x += 5.875) {
      structure.box(x, eave - 2.37, z, .2, 2.54, .42, steel);
    }
    structure.box(0, eave - 3.65, z, 380, .28, .94, steel);
  }
  roof.finish('Nordbahnhof barrel roofs');
  structure.finish('Nordbahnhof riveted roof ribs and columns');
  const windows = glazing.finish('Nordbahnhof ridge glazing and side clerestories', {roughness: .53});
  const ends = panes.finish('Nordbahnhof glazed arch ends', {roughness: .52});
  ends.material.side = THREE.DoubleSide;
  ends.material.sunlit.side = THREE.DoubleSide;
  return [windows, ends];
}

function stock(parent, modern) {
  const body = batches(parent);
  const glass = batches(parent);
  for (const [lead, offset, direction, cars] of [[-208, -84, -1, 5], [225, -16, 1, 6], [198, 43, -1, 6], [-195, 84, 1, 5]]) {
    const z = centre + offset;
    const bodyColor = modern ? 0xe4e2d9 : 0x454d39;
    const lower = modern ? 0x777878 : 0x393531;
    const stripe = modern ? 0xac332d : 0xb1a16d;
    const length = modern ? 24.8 : 20.4;
    const first = lead - direction * (modern ? 0 : 24.7);
    for (let car = 0; car < cars; car++) {
      const x = first - direction * car * (length + .76);
      body.box(x, deck + 2.27, z, length, 2.8, 2.86, bodyColor);
      body.box(x, deck + 1.15, z, length - .2, .43, 2.68, lower);
      body.box(x, deck + 3.72, z, length - .2, .23, 2.37, modern ? 0xb6b9b6 : 0x676761);
      body.box(x, deck + .90, z, 8, .51, 1.94, lower);
      for (const truck of [-1, 1]) {
        body.box(x + truck * (length / 2 - 2.8), deck + .78, z, 2.9, .61, 2.38, 0x353735);
      }
      for (const side of [-1, 1]) {
        const face = z + side * 1.445;
        body.box(x, deck + 1.70, face, length - .5, .20, .06, stripe);
        for (let bay = -4; bay <= 4; bay++) {
          glass.box(x + bay * (length / 11.8), deck + 2.84, face, length * .059, .78, .075, 0x526264);
        }
        for (const door of [-1, 1]) {
          body.box(x + door * (length / 2 - 1.2), deck + 2.12, face, 1.28, 1.86, .08, modern ? 0xa3312d : 0x323729);
          glass.box(x + door * (length / 2 - 1.2), deck + 2.68, face + side * .06, .63, .71, .035, 0x526264);
        }
      }
      body.box(x - direction * (length / 2 + .38), deck + 1.46, z, .78, .53, 1.46, 0x424641);
    }

    if (modern) {
      const nose = lead + direction * (length / 2 - .1);
      body.add(new THREE.CylinderGeometry(1.42, 1.42, 2.63, 16), nose, deck + 2.12, z, bodyColor);
      body.box(nose, deck + 1.70, z, 2.80, .22, 2.87, stripe);
      glass.box(nose + direction * 1.09, deck + 2.90, z, .54, .87, 1.87, 0x536569);
    } else {
      const boiler = 0x353934;
      const x = lead + direction * 2.65;
      body.box(lead, deck + 1.16, z, 14, .57, 2.58, 0x793e33);
      body.add(new THREE.CylinderGeometry(1.16, 1.16, 9.6, 14).rotateZ(Math.PI / 2), x, deck + 2.63, z, boiler);
      body.add(new THREE.CylinderGeometry(.36, .43, .77, 12), x + direction * 3, deck + 4.10, z, boiler);
      body.add(new THREE.CylinderGeometry(.35, .46, .45, 12), x - direction, deck + 3.92, z, boiler);
      body.box(lead - direction * 3.75, deck + 2.58, z, 3.24, 2.75, 2.86, boiler);
      body.box(lead - direction * 3.75, deck + 4.08, z, 3.55, .25, 3.06, 0x42433e);
      body.box(lead - direction * 9.9, deck + 2.12, z, 8.3, 2.32, 2.85, boiler);
      body.box(lead - direction * 10.1, deck + 3.34, z, 6.6, .31, 2.40, 0x2e2d28);
      for (const side of [-1, 1]) {
        const face = z + side * 1.445;
        glass.box(lead - direction * 3.18, deck + 3.26, face, 1.03, .93, .08, 0x526264);
        for (let axle = -2; axle <= 2; axle++) {
          body.add(new THREE.CylinderGeometry(.66, .66, .17, 12).rotateX(Math.PI / 2),
            lead + 1.62 * axle, deck + 1.17, z + side * 1.10, 0x6d3a31);
        }
        body.box(lead, deck + 1.19, z + side * 1.20, 7, .13, .09, 0xa18f73);
      }
    }
  }
  body.finish(modern ? 'Nordbahnhof modern passenger trains' : 'Nordbahnhof steam locomotives and coaches');
  return glass.finish('Nordbahnhof train windows', {roughness: .48});
}

function fixtures(parent, modern) {
  const fittings = batches(parent);
  const bulbs = batches(parent);
  for (const z of spanCentres) {
    for (let x = -250; x <= 250; x += 20) {
      fittings.box(x, deck + 2.69, z, .13, 3.50, .13, 0x555b57);
      fittings.box(x, deck + 4.52, z, .3, .11, 2.23, 0x555b57);
      for (const side of [-1, 1]) {
        const offset = z + side * .93;
        bulbs.box(x, deck + 4.38, offset, modern ? .75 : .25, .20, modern ? .21 : .31, 0xffffff);
      }
    }
  }
  fittings.finish('Nordbahnhof platform lighting standards');
  return bulbs.finish('Nordbahnhof platform lamp lenses');
}

export function northRail(parent) {
  const root = new THREE.Group();
  root.name = 'Nordbahnhof · transverse train sheds';
  parent.add(root);
  viaduct(root);
  tracks(root);
  const roofGlass = halls(root);
  const layouts = [false, true].map(modern => {
    const scene = new THREE.Group();
    scene.name = modern ? 'Nordbahnhof · 2026 railway' : 'Nordbahnhof · 1942 railway';
    root.add(scene);
    const windows = stock(scene, modern);
    const lamps = fixtures(scene, modern);
    return {scene, windows, lamps};
  });

  function lightSurface(mesh, tint, emissive, intensity) {
    mesh.material.color.setHex(tint);
    mesh.material.sunlit.color.copy(mesh.material.color);
    mesh.material.sunlit.emissive.setHex(emissive);
    mesh.material.sunlit.emissiveIntensity = intensity;
  }

  function update(modern, light) {
    const night = light === 'night';
    const late = light === 'late';
    const warm = modern ? 0xffe9c1 : 0xffb475;
    for (const mesh of roofGlass) {
      lightSurface(mesh, night ? 0xae9d84 : late ? 0xc6bfb5 : 0xffffff, warm, night ? .12 : late ? .035 : 0);
    }
    for (const [i, {scene, windows, lamps}] of layouts.entries()) {
      scene.visible = i === Number(modern);
      lightSurface(windows, night ? warm : 0xffffff, warm, night ? .49 : late ? .14 : 0);
      lightSurface(lamps, night ? warm : late ? 0xdcb990 : 0xb2b6ae, warm, night ? .83 : late ? .33 : 0);
    }
  }

  update(false, 'day');
  return update;
}
