// Two interpretations of the added space between the stairs and the square.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {columns,lampHalos} from './berlin-columns.js';
import {forecourt} from './square.js';
import {lamps} from './promenade.js';
import {museumEntrance,museumBlocked} from './museum.js';
import {plantGrove} from './grove.js';
import {reflectingPool} from './reflecting-pool.js';
import {copingMaterial,copingStrip} from './pool-coping.js';

const z0=forecourt.z,pi=Math.PI;
export const historicLights=[];
for(const s of [-1,1]){
  // Follow the paired paving bands and leave the splay between courts open.
  for(let z=-14;z<160;z+=24)historicLights.push([s*172,z]);
  for(let z=196;z<=(s<0?268:364);z+=24)if(s<0 || Math.abs(z-263)>22)historicLights.push([s<0?-225:199,z]);
}
export const civicLights=[];
for(const s of [-1,1])for(let i=-3;i<=3;i++)
  for(const x of [54,159])civicLights.push([s*x,z0+i*24]);
export const gardens=[-1,1].flatMap(s=>[-1,1].map(t=>({x:s*105,z:z0+t*36,w:80,d:54})));
export function pavilionBlocked(x,z){
  const u=Math.abs(x),v=Math.abs(z-z0),r=Math.hypot(u,v);
  return museumBlocked(x,z) || (u>=64.5 && u<=145.5 && v>=8.5 && v<=63.5) ||
    (u>=13.5 && r>23.9 && r<28.2) || (u>15 && r>34.5 && r<37.6);
}

function batch(root){
  const parts=[];
  function add(geometry,color){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const n=g.attributes.position.count,colors=new Float32Array(n*3),rgb=new T.Color(color);
    for(let i=0;i<n;i++)rgb.toArray(colors,i*3);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    parts.push(g);
  }
  const box=(x,y,z,w,h,d,c,a=0)=>add(new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z),c);
  function beam(a,b,width,height,c){
    const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize());
    add(new T.BoxGeometry(width,height,a.distanceTo(b)).applyQuaternion(q).translate(...mid.toArray()),c);
  }
  function done(name,options={}){
    const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true,...options}));
    mesh.name=name;
    root.add(mesh);
    return mesh;
  }
  return {add,box,beam,done};
}

function islandPlanting(root,positions){
  const vertices=[];
  let seed=4142;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // One low tuft shared by all islands. Taper each blade across a bent
  // shoulder so the planting reads from the rim and from above.
  for(let i=0;i<14;i++){
    const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a);
    const radius=.14+.28*random(),height=.25+.45*random(),w=.025+.03*random();
    const base=[dx*.06,0,dz*.06];
    const left=[dx*radius*.48-dz*w,height*.67,dz*radius*.48+dx*w];
    const right=[dx*radius*.48+dz*w,height*.67,dz*radius*.48-dx*w];
    const tip=[dx*radius,height,dz*radius];
    vertices.push(...base,...left,...right,...left,...tip,...right);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  const material=new T.MeshBasicMaterial({side:T.DoubleSide});
  material.sunlit=new T.MeshLambertMaterial({side:T.DoubleSide});
  const plant=new T.InstancedMesh(geometry,material,positions.length*12);
  plant.name='Water gardens · island sedges';
  const matrix=new T.Matrix4(),scale=new T.Vector3(),tint=new T.Color();
  const hues=[0x888453,0x78854c,0x9d925d,0x596c46];
  positions.forEach(([x,z],island)=>{
    for(let i=0;i<12;i++){
      const edge=i<6?-1:1;
      const u=x+edge*(3.1+1.65*random()),v=z+(i%6-2.5)*1.12+.46*random();
      const size=.64+.53*random();
      const id=island*12+i;
      plant.setMatrixAt(id,matrix.makeRotationY(random()*pi*2)
        .scale(scale.set(size,.71+.51*random(),size)).setPosition(u,1.17,v));
      plant.setColorAt(id,tint.set(hues[Math.floor(random()*hues.length)]));
    }
  });
  plant.userData.noSunCast=true;
  root.add(plant);
  return plant;
}
export function glows(root,lights,ground,drawGlass=true){
  const group=new T.Group(),lit=batch(group),spill=batch(group);
  for(const [x,z,y,r,power=1] of lights){
    if(drawGlass && y)lit.add(new T.CylinderGeometry(y>6 ? .42:.15,y>6 ? .42:.15,y>6 ? .86:.46,12).translate(x,y,z),0xffdb9c);
    const g=new T.PlaneGeometry(2*r,2*r,12,12).toNonIndexed().rotateX(-pi/2);
    spill.add(g,0xffb868);
    // Smooth falloff without a per-lamp shadow map or a transparent texture.
    const {position,color}=g.attributes;
    for(let i=0;i<position.count;i++){
      const d=Math.hypot(position.getX(i),position.getZ(i))/r;
      const k=power*Math.max(0,Math.exp(-5*d*d)-.007);
      color.setXYZ(i,k,.52*k,.2*k);
    }
    g.translate(x,(ground??(z>=390 ? .65 : .54))+.055,z);
  }
  if(drawGlass && lights.some(p=>p[2]))lit.done('Lantern glass',{transparent:true,toneMapped:false});
  const bulbs=lights.filter(p=>p[2]).map(([x,z,y])=>[x,y,z]);
  if(bulbs.length)group.add(lampHalos(bulbs));
  spill.done('Pavement light',{transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  group.setLight=(night,late)=>{
    group.visible=night||late;
    group.getObjectByName('Pavement light').material.opacity=night?1:.25;
  };
  root.add(group);
  return group;
}
const stone=0xded2bb,ink=0x293b3c,wood=0xae6535;
function pavilion(root){
  const positions=[];
  const shell=batch(root),glazing=batch(root),strip=batch(root);
  const point=(a,r,h)=>new T.Vector3(r*Math.sin(a),h,z0+r*Math.cos(a));
  function band(target,r,h,R,H,c,segments=144){
    const g=new T.LatheGeometry([new T.Vector2(r,h),new T.Vector2(R,H)],segments);
    target.add(g.translate(0,0,z0),c);
  }
  // Section through a deep, upturned eave. The inner edge frames an open court.
  const profile=[[12,12.7],[18,11.6],[26,10.65],[34,10.25],[40,10.55],[44,11.25]];
  for(let j=1;j<profile.length;j++){
    const [r,h]=profile[j-1],[R,H]=profile[j];
    if(j===2){
      band(glazing,r,h,R,H,0x9ed4db);
      for(const [v,y] of [[r,h],[R,H]]){
        band(shell,v,y,v,y-.6,ink);
        band(strip,v,y+.03,v+.15,y+.03,0xffd695);
      }
    }else{
      band(shell,r,h,R,H,j===1?0x3d5452:0x486561);
      band(shell,r,h-.55,R,H-.55,0x754427);
    }
  }
  for(const [r,h] of [profile[0],profile.at(-1)]){
    band(shell,r,h-.62,r,h+.14,ink);
    band(strip,r+.02,h-.48,r+.02,h-.28,0xffcc82);
    band(shell,r-.22,h+.14,r+.22,h+.14,0xc8af83);
  }
  for(let i=0;i<144;i++){
    const a=i*pi/72;
    for(let j=1;j<profile.length;j++){
      const [r,h]=profile[j-1],[R,H]=profile[j];
      shell.beam(point(a,r,h-.65),point(a,R,H-.65),.17,.34,i%3?0xc78249:0xe5ac6f);
      if(i%6===0)strip.beam(point(a,r,h-.86),point(a,R,H-.86),.09,.08,0xffd192);
      if(i%2===0)shell.beam(point(a,r,h+.05),point(a,R,H+.05),.07,.11,0x94aaa2);
    }
  }
  for(const side of [0,pi]){
    for(let i=0;i<24;i++){
      const a=side+.6+i*(pi-1.2)/24,b=side+.6+(i+1)*(pi-1.2)/24;
      glazing.add(new T.CylinderGeometry(27,27,9.3,3,1,true,a,b-a).translate(0,5.17,z0),0x69b5c2);
      for(const y of [.73,7.6,9.6])shell.beam(point(a,27,y),point(b,27,y),.17,.16,ink);
      const post=point(a,27,5.16);
      shell.box(post.x,post.y,post.z,.12,9.28,.19,ink,a);
      if(i%4===2){
        for(const sign of [-1,1])shell.beam(point(a,25,.52),point(a+sign*.13,25,10.15),.59,.73,wood);
      }
    }
    for(let i=0;i<28;i++){
      const a=side+.5+i*(pi-1)/28,b=side+.5+(i+1)*(pi-1)/28;
      shell.beam(point(a,36,.75),point(b,36,.75),2,.48,stone);
      shell.beam(point(a,36,1.06),point(b,36,1.06),2.14,.16,wood);
      strip.beam(point(a,37,.88),point(b,37,.88),.07,.075,0xffbf64);
    }
  }
  for(const r of [12,12.7,43.8,45])band(shell,r,.553,r+.25,.553,ink);
  const edges=batch(root);
  const soil=batch(root);
  for(const {x,z,w,d} of gardens){

    for(const sign of [-1,1]){
      edges.add(copingStrip(1,d).translate(x+sign*(w/2-.5),.65,z),stone);
      edges.add(copingStrip(w-2,1).translate(x,.65,z+sign*(d/2-.5)),stone);
    }
    const s=Math.sign(x);
    for(let j=-2;j<=2;j++){
      const u=x+s*25,v=z+j*9;
      shell.box(u,.88,v,12,.4,8.4,ink);
      soil.box(u,1.11,v,11.7,.12,8.1,0x70654d);
      soil.box(u,1.167,v,7,.008,7.5,0x78805d);
      positions.push([u,v]);
    }
    strip.box(x,.73,z-Math.sign(z-z0)*(d/2-.46),w-2,.045,.11,0xffdb91);
  }
  const coping=edges.done('Water gardens · stone coping');
  coping.material.sunlit=copingMaterial();
  const islandSoil=soil.done('Water gardens · raised planting soil');
  islandSoil.material.sunlit=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  const sedges=islandPlanting(root,positions);
  const frame=shell.done('Circular pavilion · timber and patinated roof',{side:T.DoubleSide});
  const glass=glazing.done('Curved glass screens',{transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false});
  const trees=new T.Group();
  trees.name='Water gardens · island trees';
  // plantGrove starts at .55 m. The top of the island soil is at 1.17 m.
  trees.position.y=.62;
  root.add(trees);
  const grove=plantGrove(trees,positions);
  const local=new T.Vector3();
  const line=strip.done('Recessed ribbons',{transparent:true});
  const spill=glows(root,Array.from({length:20},(_,i)=>{
    const p=point(i*pi/10,28,0);return [p.x,p.z,0,14,.24];
  }));
  return {
    reflectors:[frame,glass,line,coping,islandSoil,sedges,...trees.children],
    update(camera,wind,showTrees,materials){
      trees.visible=showTrees;
      grove.wind.value=wind;
      grove.setMaterials(materials);
      camera.getWorldPosition(local);
      root.worldToLocal(local);
      sedges.visible=showTrees && Math.hypot(local.x,local.y,local.z-z0)<155;
      if(!showTrees)return false;
      camera.getWorldPosition(local);
      return grove.update(trees.worldToLocal(local));
    },
    light(night,late){
      spill.setLight(night,late);
      line.material.opacity=night?1:late ? .72:.34;
    }
  };
}
export function forecourtStudy(historic,civic){
  const proposal=new T.Group();
  proposal.name='Civic pavilion';
  civic.add(proposal);
  const model=pavilion(proposal);
  museumEntrance(proposal);
  const water=reflectingPool(gardens.map(g=>({...g,w:g.w-2,d:g.d-2})),{x:0,y:.71,z:z0});
  civic.add(water);
  const posts=batch(civic);
  for(const [x,z] of civicLights){
    posts.box(x,2.77,z,.17,4.52,.17,ink);
    posts.box(x,5.17,z,.23,.46,.23,stone);
    posts.box(x,5.47,z,.28,.14,.28,ink);
  }
  posts.done('Civic lights');
  const galleryLights=[];
  for(const s of [-1,1])for(let i=0;i<9;i++)galleryLights.push([s*189,-8+i*16,0,14,.22]);
  const old=glows(historic,[...galleryLights,...[...historicLights,...lamps].map(([x,z])=>[x,z,7.32,22,.48])]);
  const modern=glows(civic,[...galleryLights,
    ...columns.map(([x,z])=>[x,z,0,21,.32]),
    ...lamps.map(([x,z])=>[x,z,7.32,20,.26]),
    ...civicLights.map(([x,z])=>[x,z,5.17,17,.33])]);
  return {proposal,water,reflectors:model.reflectors,update(camera,wind,trees,materials){
    return model.update(camera,wind,proposal.visible && trees,materials);
  },light(setting){
    const night=setting==='night',late=setting==='late';
    old.setLight(night,late);
    modern.setLight(night,late);
    model.light(night,late);
  }};
}
