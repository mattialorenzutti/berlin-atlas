import {markWater} from './water-geometry.js';
import {plantGrove} from './grove.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const moabitBounds = {left: -885, right: -490, back: -1140, front: -60};
const axis = -687.5;
const middle = -600;
const wing = (left, right, back, front, h) => ({
  x: (left + right) / 2, z: (back + front) / 2, w: right - left, d: front - back, h,
});

// Sep. 370.3 and the oriented GBI plan show long ranges, gate breaks,
// a large open court and smaller pavilions grouped at the two ends.
const gardenCenters = [-750, -450];
const sides = [-1, 1];
export const moabitObstacles = gardenCenters.flatMap(z => sides.map(side => ({
  x: axis + side * 28, z, w: 22, d: 174, h: .53,
})));

export function moabitFloor(x,z,modern){
  if(x< -910 || x> -464 || z< -1170 || z> -32)return null;
  const a=Math.abs(x-axis),b=Math.abs(z-middle);
  if(a>197.5 || b>540)return .2;
  if(a<=11 || b<=10){
    if(!modern && a<=8 && Math.abs(b-150)<135)return .43;
    return .28;
  }
  if(!modern && a<108 && Math.abs(b-150)<135)return .36;
  return a<176 && b<514.5 ? .23 : .172;
}
export function moabitBarriers(modern,trees){
  const blocks=moabitWings.slice();
  for(const x of [-843,-532])for(const side of sides)for(const k of sides)
    blocks.push({x:x+side*15.6,z:middle+k*13.6,w:4.9,d:7.75});
  if(modern)blocks.push(...moabitObstacles);
  for(const z of gardenCenters)for(const side of sides){
    if(modern){
      for(let row=-3;row<=3;row++){
        const plot=z+row*30;
        blocks.push({x:axis+side*(81-Math.abs(row)*2.6),z:plot,w:61,d:22},
          {x:axis+side*46,z:plot,w:.32,d:.32});
      }
    }else{
      blocks.push({x:axis+side*112,z,w:1.5,d:250});
      if(trees)for(let i=-6;i<=6;i++)blocks.push({x:axis+side*107,z:z+i*19,w:.58,d:.58});
    }
  }
  if(!modern)for(const z of [-878,-854,-346,-322])for(const side of sides)
    blocks.push({x:axis+side*57,z,w:90,d:5});
  return blocks;
}

export const moabitWings = [
  wing(-863, -826, -1080, -861, 27), wing(-857, -829, -861, -610, 25),
  wing(-857, -829, -590, -341, 25), wing(-863, -826, -341, -120, 27),
  wing(-549, -512, -1080, -861, 27), wing(-546, -518, -861, -610, 25),
  wing(-546, -518, -590, -341, 25), wing(-549, -512, -341, -120, 27),
  ...[-1099, -101].flatMap(z => [
    wing(-863, axis - 11, z - 15, z + 15, 29),
    wing(axis + 11, -512, z - 15, z + 15, 29),
  ]),
  ...[-1000, -200].flatMap(z => [-1, 1].map(side =>
    wing(axis + side * 66 - 21, axis + side * 66 + 21, z - 42, z + 42, 18))),
  ...[-931, -269].flatMap(z => [-1, 1].map(side =>
    wing(axis + side * 66 - 47, axis + side * 66 + 47, z - 9, z + 9, 15))),
];

function batch(parent, name, color, roughness = .86) {
  const pieces = [];
  const add = (geometry, x, y, z, tone = 1) => {
    const normals = geometry.attributes.normal;
    const shades = new Float32Array(normals.count * 3);
    for (let i = 0; i < normals.count; i++) {
      const shade = tone * (.83 + .17 * normals.getY(i) + .09 * normals.getX(i) + .055 * normals.getZ(i));
      shades.fill(shade, i * 3, i * 3 + 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(shades, 3));
    pieces.push(geometry.translate(x, y, z));
  };
  const box = (x, y, z, w, h, d, tone) => add(new T.BoxGeometry(w, h, d), x, y, z, tone);
  const finish = () => {
    const options = {color, vertexColors: true};
    const material = new T.MeshBasicMaterial(options);
    material.sunlit = new T.MeshStandardMaterial({...options, roughness});
    const mesh = new T.Mesh(mergeGeometries(pieces), material);
    mesh.name = name;
    parent.add(mesh);
    for (const geometry of pieces) geometry.dispose();
    return material;
  };
  return {add, box, finish};
}

export function moabit(parent) {
  const precinct = new T.Group();
  precinct.name = 'Moabit · western courtyard precinct';
  parent.add(precinct);

  const stone = batch(precinct, 'Moabit masonry', 0xb5a893);
  const trim = batch(precinct, 'Moabit plinths, cornices and pilasters', 0xd3c5ac);
  const roof = batch(precinct, 'Moabit zinc roofs', 0x646964);
  const dark = batch(precinct, 'Moabit window reveals', 0x333b3b);
  const glazing = batch(precinct, 'Moabit occupied windows', 0x53686b, .38);
  const paving = batch(precinct, 'Moabit court and gate approaches', 0xada492);
  const field = batch(precinct, 'Moabit precinct ground', 0x736e5e);
  field.box(axis, .086, middle, 395, .172, 1080);
  paving.box(axis, .202, middle, 352, .055, 1029);
  paving.box(axis, .25, middle, 395, .06, 20, .87);
  paving.box(axis, .25, middle, 22, .06, 1080, .87);

  for (const {x, z, w, d, h} of moabitWings) {
    stone.box(x, h / 2, z, w, h, d);
    trim.box(x, 1.1, z, w + .8, 1.6, d + .8, .88);
    trim.box(x, h - .28, z, w + 1.1, .72, d + 1.1);
    trim.box(x, h - 2, z, w + .4, .35, d + .4, .94);
    roof.box(x, h + .57, z, w - 2.4, 1.1, d - 2.4);
    for (const alongX of [false, true]) {
      const span = alongX ? w : d;
      const bays = Math.max(3, Math.round(span / 7.45));
      const pitch = span / bays;
      const levels = Math.round((h - 4) / 5.5);
      for (const sign of [-1, 1]) {
        const surface = sign * (alongX ? d : w) / 2;
        const facade = (surfaceBatch, run, y, width, height, thickness, projection) => {
          const outward = surface + sign * projection;
          if (alongX) surfaceBatch.box(x + run, y, z + outward, width, height, thickness);
          else surfaceBatch.box(x + outward, y, z + run, thickness, height, width);
        };
        const pane = (surfaceBatch, run, y, width, height, projection) => {
          const outward = surface + sign * projection;
          const turn = alongX ? (sign < 0 ? Math.PI : 0) : sign * Math.PI / 2;
          const panel = new T.PlaneGeometry(width, height).rotateY(turn);
          if (alongX) surfaceBatch.add(panel, x + run, y, z + outward);
          else surfaceBatch.add(panel, x + outward, y, z + run);
        };
        for (let bay = 0; bay < bays; bay++) {
          const run = (bay + .5) * pitch - span / 2;
          if (bay % 4 === 0) facade(trim, run - pitch * .47, h / 2, .68, h - 4, .52, .18);
          for (let level = 0; level < levels; level++) {
            const y = 4.25 + 5 * level, height = level === 0 ? 3.85 : 2.85;
            const width = pitch * .39;
            pane(dark, run, y, width, height, .17);
            if ((bay * 13 + level * 19 + Math.round(z)) % 7 === 0) {
              pane(glazing, run, y, width * .74, height * .8, .245);
            }
            facade(trim, run, y - height / 2 - .11, width + .26, .22, .27, .16);
          }
        }
      }
    }
  }

  // Gatehouses preserve four pedestrian openings beneath their stone lintels.
  for (const x of [-843, -532]) {
    stone.box(x, 16.75, middle, 29, 8.5, 20);
    trim.box(x, 21, middle, 31, 1.2, 22);
    for (const z of [middle - 10.7, middle + 10.7]) trim.box(x, 6.5, z, 30, 13, 1.3);
  }
  for (const z of [-1099, -101]) {
    stone.box(axis, 20, z, 22, 13, 30);
    trim.box(axis, 26.75, z, 25, 1.2, 32);
    for (const x of [axis - 11.7, axis + 11.7]) trim.box(x, 6.5, z, 1.3, 13, 31);
  }

  // Recessed bronze doors flank the passage. Leave its 20 m centre open.
  for(const x of [-843,-532])for(const side of sides){
    const face=x+side*15.6;
    for(let i=-2;i<=2;i++){
      trim.box(face,16.75,middle+3.75*i,1.1,5.6,2.94);
      (i%2?dark:glazing).box(face+side*.62,16.75,middle+3.75*i,.26,4.96,2.35);
      trim.box(face+side*.8,16.75,middle+3.75*i,.22,4.99,.19);
    }
    for(const k of sides){
      const z=middle+k*13.6;
      stone.box(face,10.7,z,4.2,21.4,7);
      trim.box(face,1.1,z,5,2.2,7.7);
      for(const y of [3,11.9,13,20.8])trim.box(face,y,z,4.9,.41,7.75);
      dark.box(face+side*2.14,4.35,z,.25,7.8,3.65);
      for(const u of [-1,1])glazing.box(face+side*2.32,5.1,z+u*.83,.14,5,1.36);
    }
    for(const y of [12.25,21.55])trim.box(face,y,middle,5.4,.62,35.4);
    for(let k=-10;k<=10;k++)trim.box(face+side*1.7,20.52,middle+k*1.56,1.28,.92,.69);
  }
  const historic = new T.Group(), present = new T.Group();
  historic.name = 'Moabit · 1942 formal gardens';
  present.name = 'Moabit · 2026 public gardens';
  precinct.add(historic, present);

  const lawn = batch(historic, 'Moabit formal lawns', 0x788352);
  const gravel = batch(historic, 'Moabit formal gravel walks', 0xcaaf88);
  const hedges = batch(historic, 'Moabit clipped hedges and rows of trees', 0x485b36);
  const formalTrees=[],gardenTrees=[];
  for (const z of gardenCenters) {
    lawn.box(axis, .32, z, 216, .08, 270);
    gravel.box(axis, .395, z, 16, .07, 270);
    for (const side of [-1, 1]) {
      const x = axis + side * 112;
      hedges.box(x, .72, z, 1.5, .89, 250);
      for (let row = -6; row <= 6; row++) formalTrees.push([x-side*5,z+row*19]);
    }
  }
  for (const z of [-878, -854, -346, -322]) {
    for (const side of [-1, 1]) {
      lawn.box(axis + side * 57, .395, z, 92, .07, 9);
      hedges.box(axis + side * 57, .72, z, 90, .69, 5);
    }
  }

  const meadow = batch(present, 'Moabit rain gardens and meadows', 0x63834f);
  const stoneBeds = batch(present, 'Moabit planter edges and seating', 0xbdb7a6);
  const stems = batch(present, 'Moabit public garden timber and trunks', 0x66533d);
  const luminaires = batch(present, 'Moabit garden lighting', 0x7f7462, .35);
  for (const {x, z, w, d, h} of moabitObstacles) {
    stoneBeds.box(x, h - .15, z, w, .28, d);
    const plane=new T.PlaneGeometry(w-1.1,d-1.2,6,36).rotateX(-Math.PI/2);
    const pool=new T.Mesh(plane,new T.MeshBasicMaterial({color:0x487888}));
    pool.name='Moabit reflecting basin';
    pool.position.set(x,h+.035,z);
    present.add(pool);
    markWater(pool,'garden');
    pool.updateWorldMatrix(true,false);
    pool.userData.waterBounds=[plane.boundingBox.clone().applyMatrix4(pool.matrixWorld)];
  }
  for (const z of gardenCenters) {
    for (const side of sides) {
      for (let row = -3; row <= 3; row++) {
        const plot = z + row * 30;
        const x = axis + side * (81 - Math.abs(row) * 2.6);
        stoneBeds.box(x, .39, plot, 61, .34, 22);
        meadow.box(x, .58, plot, 59.5, .10, 20.4, .88 + (row + 3) % 3 * .08);
        stems.box(x, .76, plot + 10.6, 17, .41, .9);
        for (const off of [-17, 12]) {
          gardenTrees.push([x+off,plot-2]);
        }
        const lampX = axis + side * 46;
        stems.box(lampX, 1.05, plot, .32, 1.65, .32);
        luminaires.box(lampX, 1.98, plot, .5, .24, .5);
      }
    }
  }
  [dark, paving, field, lawn, gravel, hedges, meadow, stoneBeds, stems].forEach(part => part.finish());
  const walls = stone.finish(), details = trim.finish(), metal = roof.finish();
  const windows = glazing.finish(), lamps = luminaires.finish();
  const recolor = (material, color) => {
    material.color.setHex(color);
    material.sunlit.color.copy(material.color);
  };
  const glow = (material, base, emission, strength) => {
    material.color.setHex(base).lerp(new T.Color(emission), Math.min(strength, 1));
    material.sunlit.color.copy(material.color);
    material.sunlit.emissive.setHex(emission);
    material.sunlit.emissiveIntensity = strength;
  };

  const update = (modern, light) => {
    historic.visible = !modern;
    present.visible = modern;
    recolor(walls, modern ? 0xb7b3a8 : 0xb5a893);
    recolor(details, modern ? 0xd9d2c3 : 0xd3c5ac);
    recolor(metal, modern ? 0x5b6c68 : 0x646964);
    const intensity = light === 'night' ? (modern ? .85 : .54) : light === 'late' ? .23 : 0;
    glow(windows, 0x53686b, modern ? 0xffdfa9 : 0xf8b067, intensity);
    glow(lamps, 0x7f7462, 0xffe8b7, intensity);
  };
  const rows=[historic,present].map((parent,i)=>{
    const group=new T.Group();
    group.position.y=(i ? .63 : .36)-.55;
    parent.add(group);
    return {group,grove:plantGrove(group,i?gardenTrees:formalTrees)};
  });
  update.trees=(eye,modern,wind,visible)=>{
    const {group,grove}=rows[Number(modern)];
    group.visible=visible;
    grove.wind.value=wind;
    return visible && grove.update(eye);
  };
  update(false, 'day');
  return update;
}
