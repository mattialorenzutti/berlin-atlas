import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function basinRathaus(parent, {x, z, w, d, h}) {
  const root = new THREE.Group();
  root.name = 'Rathaus · Bestelmeyer twin-tower scheme';
  root.position.set(x + w / 2, 0, z);
  parent.add(root);

  const stone = [], trim = [], recess = [], glass = [], dark = [], clock = [], roof = [];
  const box = (parts, x, y, z, w, h, d) => {
    parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  };
  const block = (parts, x, z, bottom, top, w, d) => {
    box(parts, x, (bottom + top) / 2, z, w, top - bottom, d);
  };
  const arc = (parts, x, y, z, r, height) => {
    const shape = new THREE.Shape();
    shape.moveTo(-r, 0);
    shape.lineTo(r, 0);
    shape.lineTo(r, height - r);
    shape.absarc(0, height - r, r, 0, Math.PI);
    shape.closePath();
    parts.push(new THREE.ShapeGeometry(shape, 8).rotateY(Math.PI / 2).translate(x, y, z));
  };
  const window = (face, bottom, centre, width, height) => {
    box(recess, face + .32, bottom + height / 2, centre, .5, height, width);
    // Keep office lighting stable across frames and group neighbouring bays.
    const room = Math.floor(centre / 11) + 3 * Math.floor(bottom / 5);
    const occupied = Math.sin(room * 37 + bottom) > .38;
    box(occupied ? glass : dark, face + .60, bottom + height / 2, centre, .07, height * .80, width * .74);
    box(trim, face + .56, bottom, centre, 1.05, .28, width + .42);
  };
  const arcade = (face, bottom, centre, radius, height) => {
    arc(trim, face + .18, bottom - .36, centre, radius + .42, height + .76);
    arc(recess, face + .24, bottom, centre, radius, height);
    arc(glass, face + .29, bottom + .42, centre, radius * .77, height - .86);
  };
  const row = (start, end, count, place) => {
    const pitch = (end - start) / count;
    for (let bay = 0; bay < count; bay++) place(start + (bay + .5) * pitch, pitch);
  };

  // Sep. 324.1–3: the paired towers bookend the taller centre and its loggia.
  const towerZ = .26 * d, towerWidth = .08 * d;
  const left = -towerZ + towerWidth / 2;
  const right = towerZ - towerWidth / 2;
  const middle = right - left;
  const mainHeight = 1.34 * h;
  const base = .23 * h;
  block(stone, -11.8, 0, h + 3.2, mainHeight, 25.2, middle);
  block(stone, .2, 0, .25, mainHeight, 2.1, middle);
  block(trim, -11.1, 0, mainHeight - .6, mainHeight + 1.1, 28.8, middle + 1.2);
  block(trim, .86, 0, base - .3, base + .3, 2.1, middle);

  row(left + 1, right - 1, 36, (centre, pitch) => {
    arcade(1.26, base + .65, centre, pitch * .31, .21 * h);
    for (let floor = 0; floor < 3; floor++) {
      window(1.26, h * (.49 + .24 * floor), centre, pitch * .52, h * .15);
    }
  });
  row(left + 3, right - 3, 5, centre => {
    arcade(1.26, .8, centre, 1.45, base * .79);
    block(trim, 2, centre, .12, .64, 3.3, 5.4);
  });

  const shaftTop = 2.08 * h, atticTop = 2.42 * h, lanternTop = 2.91 * h;
  const towerX = -10.4;
  const towerDepth = Math.min(towerWidth, 35);
  const face = towerX + towerDepth / 2;
  for (const side of [-1, 1]) {
    const centre = side * towerZ;
    const inner = towerZ + towerWidth / 2;
    block(trim, -.25, side * (d / 2 + inner) / 2, h - .15, h + .8, 3.3, d / 2 - inner);
    row(inner + 3, d / 2 - 3, 17, (offset, pitch) => {
      for (let floor = 0; floor < 3; floor++) {
        window(0, h * (.31 + .21 * floor), side * offset, pitch * .45, h * .125);
      }
    });
    row(inner + 10, d / 2 - 10, 13, (offset, pitch) => {
      arcade(0, .85, side * offset, pitch * .25, .21 * h);
    });

    block(stone, towerX, centre, .2, shaftTop, towerDepth, towerWidth);
    block(trim, towerX, centre, shaftTop - .9, shaftTop + 1.2, towerDepth + 2.6, towerWidth + 2.6);
    block(stone, towerX, centre, shaftTop, atticTop, towerDepth * .81, towerWidth * .81);
    block(trim, towerX, centre, atticTop - .7, atticTop + .9, towerDepth * .88, towerWidth * .88);
    block(stone, towerX, centre, atticTop, lanternTop, towerDepth * .59, towerWidth * .59);
    block(trim, towerX, centre, lanternTop - .45, lanternTop + 1, towerDepth * .65, towerWidth * .65);

    row(centre - .33 * towerWidth, centre + .33 * towerWidth, 4, (offset, pitch) => {
      for (let floor = 0; floor < 7; floor++) {
        window(face, h * (.21 + .18 * floor), offset, .47 * pitch, h * .115);
      }
      arcade(towerX + towerDepth * .405, shaftTop + 2.1, offset, .24 * pitch, h * .21);
    });
    arcade(towerX + towerDepth * .295, atticTop + h * .06, centre, towerWidth * .12, h * .34);

    const dialHeight = h * 1.78;
    const dialRadius = towerWidth * .22;
    trim.push(new THREE.CircleGeometry(dialRadius + .55, 28).rotateY(Math.PI / 2)
      .translate(face + .22, dialHeight, centre));
    clock.push(new THREE.CircleGeometry(dialRadius, 28).rotateY(Math.PI / 2)
      .translate(face + .29, dialHeight, centre));
    for (let hour = 0; hour < 12; hour++) {
      const angle = hour * Math.PI / 6;
      const marker = new THREE.BoxGeometry(.07, dialRadius * .12, .36);
      trim.push(marker.rotateX(angle).translate(face + .37,
        dialHeight + Math.cos(angle) * dialRadius * .81, centre + Math.sin(angle) * dialRadius * .81));
    }
    for (const [angle, length] of [[-.99, .45], [.99, .68]]) {
      trim.push(new THREE.BoxGeometry(.08, dialRadius * length, .45)
        .translate(0, dialRadius * length / 2, 0).rotateX(angle)
        .translate(face + .39, dialHeight, centre));
    }

    const dome = towerWidth * .15;
    roof.push(new THREE.SphereGeometry(dome, 20, 10).scale(1, 1.22, 1)
      .translate(towerX, lanternTop + 1 + dome * .94, centre));
    roof.push(new THREE.ConeGeometry(dome * .2, dome * .75, 12)
      .translate(towerX, lanternTop + 1 + dome * 2.4, centre));
  }

  function mesh(name, parts, color, roughness = .85) {
    const geometry = mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part));
    const normals = geometry.getAttribute('normal');
    const colors = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      const tone = .82 + normals.getY(i) * .18 + normals.getX(i) * .06 + normals.getZ(i) * .11;
      colors.fill(tone, 3 * i, 3 * i + 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.MeshBasicMaterial({color, vertexColors: true});
    material.sunlit = new THREE.MeshStandardMaterial({color, roughness});
    const surface = new THREE.Mesh(geometry, material);
    surface.name = name;
    root.add(surface);
    return material;
  }

  const walls = mesh('Rathaus masonry', stone, 0xc9bba4);
  const mouldings = mesh('Rathaus cornices, arcade surrounds and hands', trim, 0xe0d4bb);
  mesh('Rathaus window reveals', recess, 0x393431);
  mesh('Rathaus tower clock faces', clock, 0x594e41);
  const domes = mesh('Rathaus cupolas and finials', roof, 0x5e6658);
  mesh('Rathaus unlit offices', dark, 0x536063, .38);
  const panes = mesh('Rathaus glazing', glass, 0x536063, .38);

  function color(material, hex) {
    material.color.setHex(hex);
    material.sunlit.color.copy(material.color);
  }

  function update(modern, light) {
    color(walls, modern ? 0xc3bcae : 0xc9bba4);
    color(mouldings, modern ? 0xdfd9cd : 0xe0d4bb);
    color(domes, modern ? 0x64796d : 0x5e6658);
    const night = light === 'night';
    const late = light === 'late';
    const lit = modern ? 0xffdfa6 : 0xffbf76;
    color(panes, night ? lit : late ? (modern ? 0x928271 : 0x947055) : 0x536063);
    panes.sunlit.emissive.setHex(lit);
    panes.sunlit.emissiveIntensity = night ? (modern ? .8 : .48) : late ? .16 : 0;
  }
  update(false, 'day');
  return update;
}
