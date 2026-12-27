import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const limestone = new T.Color(0xc7bea9);
const moulding = new T.Color(0xd7cdb6);
const plinth = new T.Color(0xa59e8c);
const glassDay = new T.Color(0x4d5554);
const glassLate = new T.Color(0x8c7258);
const glassNight = new T.Color(0xb88a55);

function addStone(parts, geometry, tint) {
  const normal = geometry.attributes.normal;
  const rgb = new Float32Array(normal.count * 3);
  const color = new T.Color();
  for (let i = 0; i < normal.count; i++) {
    const shade = .85 + .12 * normal.getY(i) - .09 * normal.getX(i) + .04 * normal.getZ(i);
    color.copy(tint).multiplyScalar(shade).toArray(rgb, i * 3);
  }
  geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
  parts.push(geometry);
}

function towerGeometry(w, d, h) {
  const stone = [];
  const glazing = [];
  const shaftW = w * .66;
  const shaftD = d * .69;

  function course(width, depth, bottom, top, tint) {
    const geometry = new T.BoxGeometry(width, top - bottom, depth);
    addStone(stone, geometry.translate(0, (bottom + top) / 2, 0), tint);
  }

  function register(width, depth, bottom, top, bays) {
    const height = top - bottom;
    const recess = Math.min(w, d) * .043;
    course(width - 2 * recess, depth - 2 * recess, bottom, top, limestone);

    // Build the jambs and sills out in front of the panes to leave a real reveal.
    for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      const flank = angle === Math.PI / 2 || angle === 3 * Math.PI / 2;
      const faceWidth = flank ? depth : width;
      const faceDepth = flank ? width : depth;
      const bayWidth = faceWidth * .75 / bays;
      const sill = height * .23;
      const clearHeight = height - sill;
      const sidePier = faceWidth * .125;
      const rimDepth = recess * 1.03;
      function faceBox(span, rise, x, y, tint) {
        const geometry = new T.BoxGeometry(span, rise, rimDepth)
          .translate(x, y, faceDepth / 2 - rimDepth / 2).rotateY(angle);
        addStone(stone, geometry, tint);
      }

      faceBox(faceWidth, sill, 0, bottom + sill / 2, moulding);
      for (const side of [-1, 1]) {
        faceBox(sidePier, clearHeight, side * (faceWidth - sidePier) / 2,
          bottom + sill + clearHeight / 2, limestone);
      }

      for (let bay = 0; bay < bays; bay++) {
        const center = (bay + .5 - bays / 2) * bayWidth;
        faceBox(bayWidth * .21, clearHeight, center - bayWidth * .39,
          bottom + sill + clearHeight / 2, limestone);
        glazing.push(new T.PlaneGeometry(bayWidth * .81, clearHeight)
          .translate(center + bayWidth * .1, bottom + sill + clearHeight / 2,
            faceDepth / 2 - recess * .82).rotateY(angle));
      }
    }
  }

  // Sep. 368.8 depicts concentric stepped bases around the tower footprints.
  course(w, d, 0, h * .009, plinth);
  course(w * .91, d * .93, h * .009, h * .024, moulding);
  course(w * .82, d * .85, h * .024, h * .038, limestone);
  register(w * .73, d * .76, h * .038, h * .081, 3);
  course(w * .76, d * .79, h * .081, h * .093, moulding);

  // Sep. 392.17 and 528.1 show plain corner piers, a tall gridded shaft,
  // and a projecting cornice below a shorter, recessed flat-roofed attic.
  const floors = 13;
  const floorHeight = h * .791 / floors;
  for (let floor = 0; floor < floors; floor++) {
    const bottom = h * .093 + floor * floorHeight;
    register(shaftW, shaftD, bottom, bottom + floorHeight, 3);
  }
  course(w * .71, d * .74, h * .884, h * .897, limestone);
  course(w * .77, d * .77, h * .897, h * .919, moulding);
  register(w * .54, d * .62, h * .919, h * .984, 3);
  course(w * .61, d * .67, h * .984, h * .995, moulding);
  course(w * .56, d * .63, h * .995, h, plinth);

  return {stone: mergeGeometries(stone), glazing: mergeGeometries(glazing)};
}

export function basinTowers(parent, sites) {
  const group = new T.Group();
  group.name = 'Großes Becken · Turmbauten';
  parent.add(group);

  const stone = new T.MeshBasicMaterial({vertexColors: true});
  stone.sunlit = new T.MeshStandardMaterial({vertexColors: true, roughness: .86});
  const glass = new T.MeshBasicMaterial({color: glassDay});
  glass.sunlit = new T.MeshStandardMaterial({
    color: glassDay, roughness: .53, emissive: glassNight, emissiveIntensity: 0,
  });

  const geometries = new Map();
  for (const {x, z, w, d, h} of sites) {
    const key = [w, d, h].join('/');
    if (!geometries.has(key)) geometries.set(key, towerGeometry(w, d, h));
    const geometry = geometries.get(key);
    const tower = new T.Group();
    tower.name = 'Turmbau';
    tower.position.set(x, 2, z);
    group.add(tower);

    const shell = new T.Mesh(geometry.stone, stone);
    shell.name = 'Turmbau · Kalkstein';
    shell.castShadow = true;
    shell.receiveShadow = true;
    const windows = new T.Mesh(geometry.glazing, glass);
    windows.name = 'Turmbau · Fenster';
    tower.add(shell, windows);
  }

  return (modern, light) => {
    stone.color.setHex(modern ? 0xe8eeef : 0xffffff);
    stone.sunlit.color.copy(stone.color);
    const color = light === 'night' ? glassNight : light === 'late' ? glassLate : glassDay;
    glass.color.copy(color);
    glass.sunlit.emissiveIntensity = light === 'night' ? .69 : light === 'late' ? .25 : 0;
  };
}
