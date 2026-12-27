import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const podiumFront = -1310;
const podiumBack = -1392;
const towerFront = -1291;
const threshold = 2.4;

export function nordbahnhof(parent) {
  const root = new THREE.Group();
  root.name = 'Nordbahnhof · Sep. 387 Modell 1';
  parent.add(root);

  const stone = [], base = [], trim = [], roof = [], reveal = [];
  const glass = [], occupied = [], bars = [], dial = [], clockMetal = [];
  const historicDoors = [], modernDoors = [];

  function box(parts, x, y, z, w, h, d) {
    parts.push(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
  }
  function block(parts, x, z, bottom, top, w, d) {
    box(parts, x, (bottom + top) / 2, z, w, top - bottom, d);
  }
  // Facade coordinates: horizontal distance along the wall and depth outwards.
  function face(x, z, angle = 0) {
    return (parts, u, y, offset, w, h, d) => {
      parts.push(new THREE.BoxGeometry(w, h, d).translate(u, y, offset)
        .rotateY(angle).translate(x, 0, z));
    };
  }

  function opening(surface, u, y, width, height, lit, columns = 2, rows = 2) {
    surface(trim, u, y, .12, width + .74, height + .64, .56);
    surface(reveal, u, y, .41, width, height, .10);
    surface(lit ? occupied : glass, u, y, .48, width - .42, height - .42, .06);
    for (let column = 1; column < columns; column++) {
      surface(bars, u + width * (column / columns - .5), y, .55, .11, height - .30, .10);
    }
    for (let row = 1; row < rows; row++) {
      surface(bars, u, y + height * (row / rows - .5), .55, width - .30, .10, .10);
    }
    surface(trim, u, y - height / 2, .43, width + .66, .27, .60);
  }

  function cornice(surface, centre, width, top, pitch) {
    surface(trim, centre, top - .50, .35, width, 1.00, .85);
    surface(trim, centre, top + .03, .60, width, .30, 1.25);
    const count = Math.floor(width / pitch);
    for (let tooth = 0; tooth < count; tooth++) {
      surface(trim, centre + (tooth - (count - 1) / 2) * pitch,
        top - 1.17, .41, pitch * .47, .51, .68);
    }
  }

  function balustrade(surface, centre, width, y, pitch) {
    for (const delta of [-.64, .64]) surface(trim, centre, y + delta, .30, width, .25, .55);
    const count = Math.floor(width / pitch);
    for (let i = 0; i < count; i++) {
      surface(trim, centre + (i - (count - 1) / 2) * pitch, y, .29, .20, 1.17, .35);
    }
  }

  const bodyDepth = podiumFront - podiumBack;
  const bodyCentre = (podiumFront + podiumBack) / 2;
  block(base, 0, bodyCentre, .2, 8.6, 378, bodyDepth - 1);
  block(stone, 0, bodyCentre, 8.6, 35.5, 378, bodyDepth - 1);
  block(stone, 0, bodyCentre, 35.5, 39, 378, bodyDepth - 3.6);
  block(roof, 0, bodyCentre, 39, 39.25, 376, bodyDepth - 4.4);

  function triplet(surface, centre, pitch, seed) {
    for (let bay = -1; bay <= 1; bay++) {
      const u = centre + bay * pitch;
      opening(surface, u, 5.25, pitch * .47, 3.3, (seed + bay) % 4 === 0);
      for (const [floor, y] of [12, 18, 24, 30].entries()) {
        opening(surface, u, y, pitch * .51, floor === 0 ? 4.65 : 3.6,
          (seed + bay * 3 + floor * 5) % 7 < 2 && (seed + bay * 3 + floor * 5) > 0);
      }
      // Bring the attic wall forward only behind the three raised clerestory bays.
      surface(stone, u, 37.30, -.64, pitch * .56, 2.95, 1.65);
      opening(surface, u, 37.35, pitch * .30, 1.55, false);
    }
    for (const edge of [-1.5, -.5, .5, 1.5]) {
      surface(stone, centre + edge * pitch, 21.7, .43, pitch * .18, 24.3, .84);
      surface(trim, centre + edge * pitch, 33.45, .51, pitch * .24, .47, 1.08);
      surface(trim, centre + edge * pitch, 9.72, .51, pitch * .24, .47, 1.08);
    }
    balustrade(surface, centre, pitch * 2.66, 36.45, .81);
  }

  function podiumBands(surface, centre, width) {
    for (const y of [1.1, 2.9, 4.35, 5.8, 7.25, 8.6]) {
      surface(base, centre, y, .07, width, y === 8.6 ? .65 : .18, y === 8.6 ? .68 : .40);
    }
    cornice(surface, centre, width, 35.25, 1.35);
  }

  const front = face(0, podiumFront - .50);
  for (const side of [-1, 1]) {
    podiumBands(front, side * 105, 168);
    const shoulder = face(side * 34, podiumFront + 1.05);
    block(stone, side * 34, podiumFront - .4, 8.6, 38.8, 24, 2.9);
    block(base, side * 34, podiumFront - .4, .20, 8.6, 24, 2.9);
    podiumBands(shoulder, 0, 24);
    triplet(shoulder, 0, 6.8, 24);
    for (let group = 0; group < 5; group++) {
      const u = side * (60 + group * 28);
      triplet(front, u, 7.15, 17 + group * 3);
    }
    for (const u of [48, 74, 102, 130, 158, 187]) {
      front(trim, side * u, 22, .08, 1.10, 25.1, .72);
    }
  }

  for (const side of [-1, 1]) {
    const end = face(side * 189, bodyCentre, side * Math.PI / 2);
    podiumBands(end, 0, bodyDepth - 1);
    for (let group = -1; group <= 1; group++) {
      triplet(end, 25 * group, 6.7, 21 + 5 * group);
    }
  }
  const rear = face(0, podiumBack + .50, Math.PI);
  podiumBands(rear, 0, 378);
  for (let group = -6; group <= 6; group++) triplet(rear, group * 28, 7, 35 + group * 2);

  // The photographs show three doorway axes continuing into tall middle windows.
  const middle = face(0, towerFront);
  const towerDepth = 34;
  const towerCentre = towerFront - towerDepth / 2;
  block(stone, 0, towerCentre, 8.9, 105.2, 32, towerDepth);
  block(stone, 0, towerCentre, .2, 8.9, 32, towerDepth - 5.5);
  block(roof, 0, towerCentre, 125.8, 126.35, 29.8, 31.8);
  block(trim, 0, towerCentre, 38.8, 39.55, 33.0, 34.8);
  block(trim, 0, towerCentre, 48.0, 48.58, 33.0, 34.8);
  block(trim, 0, towerCentre, 104.3, 106.25, 35.1, 37.3);
  block(stone, 0, towerCentre, 106.25, 109.0, 31.4, 33.3);
  block(stone, 0, towerCentre, 123.2, 126.0, 31.4, 33.3);
  block(trim, 0, towerCentre, 125.8, 127, 33.5, 35.5);

  for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const distance = Math.abs(Math.sin(angle)) > .5 ? 16 : 17;
    const wall = face(Math.sin(angle) * distance, towerCentre + Math.cos(angle) * distance, angle);
    cornice(wall, 0, 33.3, 104.5, 2.05);
    wall(trim, 0, 89.5, .40, 19.4, .55, 1.05);
    for (let bay = -1; bay <= 1; bay++) {
      opening(wall, bay * 6, 44.0, 3.7, 6.1, bay === 0);
      for (let story = 0; story < 5; story++) {
        opening(wall, bay * 5.9, 52.8 + story * 8.0, 4.65, 6.6, (story + bay + 1) % 4 === 1, 2, 4);
      }
    }
    // Build the crown as an actual loggia with clear openings between its piers.
    for (let pier = 0; pier <= 5; pier++) {
      wall(stone, -11.5 + pier * 4.6, 116.05, -1, 1.55, 14.5, 2.0);
      wall(trim, -11.5 + pier * 4.6, 109.4, -.99, 1.78, .65, 2.2);
      wall(trim, -11.5 + pier * 4.6, 122.55, -.99, 1.78, .65, 2.2);
    }
    for (const edge of [-1, 1]) wall(stone, edge * 13.8, 116.05, -1.35, 3.6, 14.5, 2.7);
    for (let bay = -2; bay <= 2; bay++) balustrade(wall, bay * 4.6, 2.85, 109.75, .73);
    balustrade(wall, 0, 27.5, 127.8, .88);
  }

  for (const u of [-5, 0, 5]) {
    opening(middle, u, 12.8, 3.65, 5.1, true, 2, 3);
    opening(middle, u, 23.1, 3.65, 12.55, true, 3, 7);
    opening(middle, u, 32.15, 3.65, 3.6, false, 2, 2);
  }
  cornice(middle, 0, 32.8, 35.7, 1.2);
  middle(trim, 0, 8.86, .70, 17.2, .72, 1.65);
  balustrade(middle, 0, 16.8, 9.89, .71);
  for (const edge of [-8.05, -2.52, 2.52, 8.05]) {
    middle(stone, edge, 5.57, .72, .91, 6.34, 1.44);
  }
  for (const u of [-5.12, 0, 5.12]) {
    middle(reveal, u, 5.44, -2.65, 4.48, 6.08, .20);
    middle(occupied, u, 5.47, -2.52, 4.06, 5.89, .06);
    for (const frame of [-1.93, 0, 1.93]) {
      middle(historicDoors, u + frame, 5.5, -2.40, .18, 6.14, .16);
    }
    middle(historicDoors, u, 7.08, -2.40, 4.22, .25, .14);
    middle(historicDoors, u, 3.05, -2.41, 4.15, 1.20, .16);
    for (const frame of [-1.99, -.65, .65, 1.99]) {
      middle(modernDoors, u + frame, 5.47, -2.40, .095, 5.99, .12);
    }
    middle(modernDoors, u, 7.80, -2.40, 4.14, .12, .12);
  }
  middle(modernDoors, 0, 8.30, 1.48, 8.5, .17, .19);

  // The square mounting plate, concentric bezel, ticks and separate hands read at different scales.
  const clockY = 97.2;
  const clockZ = towerFront + .17;
  const radius = 2.48;
  middle(trim, 0, clockY, .14, 5.75, 5.75, .37);
  middle(clockMetal, 0, clockY, .36, 5.29, 5.29, .13);
  dial.push(new THREE.CircleGeometry(radius, 48).translate(0, clockY, clockZ + .30));
  for (const [inner, outer] of [[2.32, 2.46], [1.91, 1.96]]) {
    clockMetal.push(new THREE.RingGeometry(inner, outer, 48).translate(0, clockY, clockZ + .35));
  }
  for (let minute = 0; minute < 60; minute++) {
    const hour = minute % 5 === 0;
    const angle = minute * Math.PI / 30;
    clockMetal.push(new THREE.BoxGeometry(hour ? .14 : .045, hour ? .34 : .11, .07)
      .translate(0, hour ? 1.65 : 2.12, 0).rotateZ(angle).translate(0, clockY, clockZ + .41));
  }
  for (const [angle, length, width] of [[Math.PI / 3, 1.27, .21], [-Math.PI / 3, 1.82, .15]]) {
    clockMetal.push(new THREE.BoxGeometry(width, length + .40, .09)
      .translate(0, (length - .40) / 2, 0).rotateZ(angle).translate(0, clockY, clockZ + .50));
  }
  clockMetal.push(new THREE.CircleGeometry(.24, 20).translate(0, clockY, clockZ + .57));

  function mesh(name, parts, color, roughness = .85) {
    const geometry = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    const normals = geometry.getAttribute('normal');
    const tones = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      tones.fill(.83 + .16 * normals.getY(i) + .065 * normals.getX(i) + .11 * normals.getZ(i),
        i * 3, i * 3 + 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(tones, 3));
    const material = new THREE.MeshBasicMaterial({color, vertexColors: true});
    material.sunlit = new THREE.MeshStandardMaterial({color, roughness});
    const surface = new THREE.Mesh(geometry, material);
    surface.name = name;
    root.add(surface);
    return surface;
  }

  const wall = mesh('Nordbahnhof masonry', stone, 0xc5b69d).material;
  const plinth = mesh('Nordbahnhof rusticated base', base, 0xa89882).material;
  const mouldings = mesh('Nordbahnhof cornices and surrounds', trim, 0xd5c7af).material;
  const roofs = mesh('Nordbahnhof roof terraces', roof, 0x777467).material;
  mesh('Nordbahnhof window reveals', reveal, 0x433e35);
  const unlit = mesh('Nordbahnhof unlit glazing', glass, 0x444d50, .4).material;
  const panes = mesh('Nordbahnhof occupied glazing', occupied, 0x444d50, .4).material;
  const frames = mesh('Nordbahnhof window bars', bars, 0x6d6255, .62).material;
  const clock = mesh('Nordbahnhof clock dial', dial, 0xddcca6, .50).material;
  mesh('Nordbahnhof clock hardware', clockMetal, 0x39372f, .47);
  const periodEntry = mesh('Nordbahnhof period entrance joinery', historicDoors, 0x594a3b);
  const modernEntry = mesh('Nordbahnhof contemporary entrance joinery', modernDoors, 0xa0a8a1, .45);

  function colour(material, value) {
    material.color.setHex(value);
    material.sunlit.color.copy(material.color);
  }
  function update(modern, light) {
    const atNight = light === 'night';
    const atDusk = light === 'late';
    const glazing = modern ? 0x50656a : 0x444d50;
    const glow = modern ? 0xffdfaa : 0xe9ad6a;
    colour(wall, modern ? 0xbdb7aa : 0xc5b69d);
    colour(plinth, modern ? 0xa29e95 : 0xa89882);
    colour(mouldings, modern ? 0xd0cbbf : 0xd5c7af);
    colour(roofs, modern ? 0x686e68 : 0x777467);
    colour(frames, modern ? 0x657175 : 0x6d6255);
    colour(unlit, glazing);
    colour(panes, atNight ? glow : atDusk ? (modern ? 0x908279 : 0x86684e) : glazing);
    panes.sunlit.emissive.setHex(glow);
    panes.sunlit.emissiveIntensity = atNight ? (modern ? .72 : .48) : atDusk ? .14 : 0;
    clock.sunlit.emissive.setHex(0xddbb84);
    clock.sunlit.emissiveIntensity = atNight ? .27 : atDusk ? .06 : 0;
    periodEntry.visible = !modern;
    modernEntry.visible = modern;
  }
  update(false, 'day');
  return update;
}
