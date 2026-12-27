import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const palette = {
  stone: [0xb8ae99, 0xaba79e],
  trim: [0xd0c5ae, 0xc6c0b3],
  recess: [0x484742, 0x41484b],
  occupied: [0x484742, 0x41484b],
};

function material(color) {
  const flat = new T.MeshBasicMaterial({color});
  flat.sunlit = new T.MeshStandardMaterial({color, roughness: .87});
  return flat;
}

function archShape(w, h) {
  const shape = new T.Shape();
  const r = w / 2;
  shape.moveTo(-r, 0);
  shape.lineTo(r, 0);
  shape.lineTo(r, h - r);
  shape.absarc(0, h - r, r, 0, Math.PI);
  shape.closePath();
  return shape;
}

function facade(parent, {x, z, w}, direction, name) {
  const group = new T.Group();
  group.name = name;
  group.position.set(x + direction * w / 2, 0, z);
  group.rotation.y = direction * Math.PI / 2;
  parent.add(group);
  const parts = Object.fromEntries(Object.keys(palette).map(key => [key, []]));

  function add(geo, a, y, out, surface) {
    parts[surface].push((geo.index ? geo.toNonIndexed() : geo).translate(a, y, out));
  }

  function box(a, y, out, width, height, depth, surface) {
    add(new T.BoxGeometry(width, height, depth), a, y, out, surface);
  }

  function arch(a, y, out, width, height, depth, surface) {
    const geo = new T.ExtrudeGeometry(archShape(width, height), {
      depth, bevelEnabled: false, curveSegments: 9,
    });
    add(geo, a, y, out - depth, surface);
  }

  function finish() {
    const surfaces = Object.entries(parts).map(([key, geometries]) => {
      const mesh = new T.Mesh(mergeGeometries(geometries), material(palette[key][0]));
      mesh.name = name + ' · ' + key;
      group.add(mesh);
      return {mesh, key};
    });
    return (modern, light) => {
      for (const {mesh, key} of surfaces) {
        const luminous = key === 'occupied' && (light === 'late' || light === 'night');
        const glow = light === 'late' ? .38 : 1;
        const tint = modern ? 0xc5deed : 0xf2bd7b;
        const color = new T.Color(palette[key][Number(modern)]);
        if (luminous) color.lerp(new T.Color(tint), glow);
        mesh.material.color.copy(color);
        mesh.material.sunlit.color.copy(color);
        mesh.material.sunlit.emissive.setHex(tint);
        mesh.material.sunlit.emissiveIntensity = luminous ? glow * .68 : 0;
      }
    };
  }

  return {box, arch, finish};
}

function policeFront(parent, lot) {
  const {d, h} = lot;
  const {box, arch, finish} = facade(parent, lot, 1, 'Polizeipräsidium · street front');
  const width = d - 4;
  const pitch = width / 70;
  const upper = h * .39;
  const windowPitch = h * .081;
  box(0, h * .045, .19, width, h * .09, .56, 'stone');
  box(0, h * .19, .24, width, .7, .62, 'trim');
  box(0, upper, .31, width, .86, .81, 'trim');
  box(0, h - .65, .65, width + 1, .6, 1.6, 'trim');
  for (let bay = -34; bay <= 34; bay++) {
    const a = bay * pitch;
    for (let floor = 0; floor < 6; floor++) {
      const y = h * .46 + floor * windowPitch;
      box(a, y, .12, 2.25, windowPitch * .75, .28, 'trim');
      box(a, y, .27, 1.6, windowPitch * .57, .12,
        (floor + bay + 34) % 4 === 0 ? 'occupied' : 'recess');
    }
    if (Math.abs(bay) < 3) continue;
    arch(a, h * .205, .42, 3.58, h * .15, .56, 'trim');
    arch(a, h * .208, .56, 2.81, h * .128, .19, 'recess');
    box(a, h * .135, .19, 1.33, .96, .38, 'recess');
  }
  for (let a = -width / 2 + 2; a < width / 2; a += 3.5) {
    box(a, h - 1.34, .55, .66, .78, .97, 'trim');
  }

  // The arch and doors read as recesses against the existing solid wall.
  const portalHeight = h * .41;
  box(0, portalHeight / 2, 1.6, 25, portalHeight, 3.35, 'stone');
  arch(0, .25, 3.59, 9.9, portalHeight * .81, .52, 'trim');
  arch(0, .26, 3.71, 8.25, portalHeight * .73, .36, 'recess');
  for (const a of [-9, 9]) {
    box(a, 2.12, 3.32, 3.7, 4.2, .24, 'recess');
    box(a, portalHeight * .57, 3.32, 1.5, 1.47, .24, 'recess');
    box(a * .7, (portalHeight - 1) / 2, 3.26, 1.24, portalHeight - 1, .67, 'trim');
  }
  box(0, portalHeight, 1.65, 26.5, .96, 4.1, 'trim');
  return finish();
}

function navalFront(parent, lot) {
  const {d, h} = lot;
  const {box, finish} = facade(parent, lot, -1, 'Oberkommando der Kriegsmarine · basin front');
  const half = (d - 4) / 2;
  const middle = half * .28;
  const crown = h * 1.44;
  const depth = Math.min(24, lot.w);
  box(0, (h + crown - 2.6) / 2, -depth / 2 + .42, middle * 2, crown - h + 2.6, depth, 'stone');

  function section(left, right, top, out, base, isMiddle) {
    const width = right - left;
    const center = (left + right) / 2;
    const count = Math.round(width / 6);
    const pitch = width / count;
    for (const y of [h * .18, h * .42, h * .70, top - .7]) {
      box(center, y, out + .29, width + .7, .67, 1.1, 'trim');
    }
    if (isMiddle) box(center, crown + .18, -depth / 2 + .42, width + 1.8, 1.15, depth + 1.2, 'trim');

    for (let i = 0; i < count; i++) {
      const a = left + pitch * (i + .5);
      box(a - pitch * .48, (top + h * .18) / 2, out + .15, .77, top - h * .18 - 2, .55, 'trim');
      for (let floor = 1; floor <= 7; floor++) {
        const y = h * (.06 + floor * .115);
        if (isMiddle && Math.abs(a) < 17 && floor === 1) continue;
        box(a, y, out + .18, 2.19, h * .075, .37, 'stone');
        box(a, y, out + .39, 1.56, h * .059, .19, (i + floor) % 4 === 0 ? 'occupied' : 'recess');
      }
      if (!isMiddle) continue;
      for (const fraction of [.14, .39, .64, .89]) {
        const y = h + (crown - h) * fraction;
        box(a, y, out + .38, 1.63, h * .064, .23, i % 5 === 0 ? 'occupied' : 'recess');
      }
    }
    box(center, h * .036, out + .13, width, h * .072, .41, base);
  }

  section(-half, -middle, h, 0, 'stone', false);
  section(-middle, middle, crown, .42, 'trim', true);
  section(middle, half, h, 0, 'stone', false);

  // Seven narrow openings are set between the piers of the low central portico.
  box(0, 2.85, .63, 32, 5.15, 1.12, 'recess');
  for (let i = 0; i <= 7; i++) {
    box((i - 3.5) * 4.4, 2.85, 2.08, 1.31, 5.52, 2.8, 'trim');
  }
  box(0, 5.87, 1.78, 33, 1, 4.2, 'trim');
  box(0, .44, 2, 34, .55, 5.9, 'stone');
  return finish();
}

// Positions follow the interpreted 1942 lots, in the basin group's metres.
export function basinFronts(parent, police, navy) {
  const setPolice = policeFront(parent, police);
  const setNavy = navalFront(parent, navy);
  return (modern, light) => {
    setPolice(modern, light);
    setNavy(modern, light);
  };
}
