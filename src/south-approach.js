import {eastPlanting} from './pilot-planting.js';
import {parkWoods} from './park-woods.js';
import {parkFurniture} from './park-furniture.js';
import {roadEdges} from './road-edges.js';
import {eastWalk,crossingPads} from './tiergarten-paving.js';
import {promenadePaving} from './potsdamer-paving.js';
import {parkLighting} from './park-lights.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {parkTrees,surfaces,surfaces2026,linkTrees,sharedTrees,seats,lights,promenadeTrees,promenadeSurface,vergeEnd} from './tiergarten-plan.js';
export {parkTrees};
import {plantGrove} from './grove.js';
import {surface,roadFinish,sidewalkFinish} from './street.js';
import {meadowFinish} from './meadow.js';

// A short guard on the waterside of the west landing, open at the walk.
function westLanding(modern){
  const parts=[];
  const box=(x,y,z,w,h,d,tint)=>{
    const g=new THREE.BoxGeometry(w,h,d).translate(x,y,z);
    const color=new THREE.Color(tint),n=g.attributes.normal;
    const rgb=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++)color.toArray(rgb,i*3);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    parts.push(g);
  };
  const metal=modern?0x354648:0x4d4b40,cap=modern?0xa17a51:0xbfb49e;
  for(let i=0;i<=8;i++){
    const z=815.2+1.45*i;
    box(-388.8,.785,z,.12,1.08,.12,metal);
    if(!modern)box(-388.8,.41,z,.36,.33,.36,cap);
  }
  for(let i=0;i<4;i++)box(-388.8,.45+i*.23,821,.055,.05,11.6,metal);
  box(-388.8,1.34,821,.22,.095,11.8,cap);
  for(const k of [-1,1]){
    const z=821+k*5.8;
    for(let i=1;i<=3;i++)box(-388.8+i*1.45,.785,z,.12,1.08,.12,metal);
    for(let i=0;i<4;i++)box(-386.625,.45+i*.23,z,4.35,.05,.055,metal);
    box(-386.625,1.34,z,4.45,.095,.22,cap);
  }
  if(modern)for(let i=0;i<39;i++)box(-388.75+i*.425,.258,821,.406,.028,11.96,i%3?0xa58361:0x987658);
  const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Tiergarten · west landing';
  return mesh;
}

function promenadeFurniture(){
  const pieces=[];
  function box(x,y,z,w,h,d,tint){
    const g=new THREE.BoxGeometry(w,h,d).rotateY(.665).translate(x,y,z);
    const shade=new THREE.Color(tint),n=g.attributes.normal;
    const rgb=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++)shade.clone().multiplyScalar(.7+.28*n.getY(i)+.14*n.getX(i)).toArray(rgb,3*i);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    pieces.push(g);
  }
  for(const [x,z] of promenadeTrees){
    box(x,.4,z,2.4,.1,2.4,0x837d70);
    box(x,.45,z,2.1,.04,2.1,0x544636);
  }
  for(const [x,z] of seats){
    for(const s of [-1,1])box(x+s*.76,.61,z-s*.60,.29,.46,.56,0x373b3c);
    for(let j=-2;j<=2;j++)box(x+.086*j,.89,z+.11*j,2.65,.12,.115,0xac7649);
    for(const s of [-1,1])box(x+s*.76+.17,1.05,z-s*.60+.22,.08,.75,.08,0x373b3c);
    for(let j=0;j<3;j++)box(x+.16,1.1+j*.14,z+.21,2.65,.115,.075,0xac7649);
  }
  for(const [x,z] of lights){
    box(x,2.86,z,.13,5,.13,0x353d40);
    box(x+.29,5.32,z+.37,.25,.14,1.15,0x313838);
  }
  return new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshBasicMaterial({vertexColors:true}));
}

export function southApproach(parent){
  const group=new THREE.Group();
  group.name='Tiergarten · southern approach';
  parent.add(group);
  const woods=parkWoods(group),rest=parkFurniture(group);
  const palette={
    apron:[0xc4bca9,'slabs'],
    walkBorder:[0x988d79,'stone'],crossing:[0x8e8980,'slabs'],lawn:[0x5e804b,'meadow',0x719554],
    mark:[0xf4eddc],stone:[0xd1c5ae,'slabs'],edge:[0x9a907f,'stone'],grass:[0x708650,'meadow',0x829758],
    park:[0x305342,'meadow',0x45634a],plinth:[0x938979],street:[0x766f66,'asphalt'],fillet:[0x766f66,'asphalt'],
    divider:[0xd1c5ae,'stone'],ring:[0x766f66,'asphalt'],yard:[0xb5aa95,'slabs'],
    junction:[0x85837e,'asphalt'],threshold:[0xa9a090,'slabs'],path:[0xb4ac91,'stone']
  };
  const batches=new Map();
  const tintPark=new THREE.Color(palette.park[2]),tintGrass=new THREE.Color(palette.grass[2]);
  const verge=[tintPark.r/tintGrass.r,tintPark.g/tintGrass.g,tintPark.b/tintGrass.b];
  const furniture=promenadeFurniture();
  furniture.visible=false;
  group.add(furniture);
  const variants=[{mesh:furniture,phase:2026}];
  for(const phase of [1942,2026]){
    const guard=westLanding(phase===2026);
    guard.visible=phase===1942;
    group.add(guard);
    variants.push({mesh:guard,phase});
    const mesh=roadEdges(phase===2026);
    mesh.visible=phase===1942;
    group.add(mesh);
    variants.push({mesh,phase});
  }
  const lighting=[parkLighting(group,false),parkLighting(group,true)];
  lighting[1].group.visible=false;
  for(const [i,{group:mesh,setLight}] of lighting.entries()){
    variants.push({mesh,phase:i?2026:1942});
    setLight('day');
  }
  let lastLight;
  const layers=[...surfaces,...surfaces2026.filter(s=>s.phase===2026 && s!==promenadeSurface)];
  for(const {points,y,kind,phase,rise,paving} of layers){
    if(paving)continue;
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const g=new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
    const {uv,position}=g.attributes;
    // Keep the same meadow texture and tint along the eastern bank, even
    // beyond the last zebra crossing. Shared vertices get the same colour.
    if(kind==='grass'){
      const rgb=new Float32Array(position.count*3).fill(1);
      if(rise || (points[0][0]===45 && points[0][1]<vergeEnd)){
        for(let i=0;i<position.count;i++){
          const t=THREE.MathUtils.smoothstep(position.getX(i),45,62);
          for(let k=0;k<3;k++)rgb[3*i+k]+=t*(verge[k]-1);
        }
      }
      g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    }
    if(rise)for(let i=0;i<position.count;i++)
      position.setY(i,rise(position.getX(i),position.getZ(i))-y);
    const texture=palette[kind][1],metres=texture==='asphalt'||texture==='slabs'||texture==='meadow';
    for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)*(metres?1:.25),position.getZ(i)*(metres?-1:.25));
    const key=kind+phase;
    if(!batches.has(key))batches.set(key,{kind,phase,pieces:[]});
    batches.get(key).pieces.push(g.translate(0,y,0));
  }
  const finishes=[],grain=surface('stone'),flatWalk=grain.clone();
  flatWalk.repeat.set(.25,-.25);
  const paving=sidewalkFinish(0xffffff,flatWalk);
  paving.vertexColors=paving.sunlit.vertexColors=true;
  const plainWalk=new THREE.MeshBasicMaterial({color:palette.stone[0]});
  const walk=new THREE.Mesh(eastWalk(layers),plainWalk);
  walk.name='Tiergarten · east walk';
  walk.userData.noSunCast=true;
  const pads=new THREE.Mesh(crossingPads(),new THREE.MeshBasicMaterial({vertexColors:true}));
  pads.name='Tiergarten · crossing pads';
  pads.visible=false;
  pads.raycast=()=>{};
  pads.userData.noSunCast=true;
  group.add(walk,pads);
  variants.push({mesh:pads,phase:2026});
  finishes.push([walk,plainWalk,paving],[pads,pads.material,paving]);
  const promenade=new THREE.Mesh(promenadePaving(),new THREE.MeshBasicMaterial({vertexColors:true}));
  promenade.name='Potsdamer Platz · promenade';
  promenade.userData.noSunCast=true;
  promenade.visible=false;
  group.add(promenade);
  variants.push({mesh:promenade,phase:2026});
  finishes.push([promenade,promenade.material,paving]);
  const byKind={},finish={
    meadow:meadowFinish,asphalt:roadFinish,
    slabs:color=>sidewalkFinish(color,flatWalk),
    stone:color=>new THREE.MeshBasicMaterial({color,map:grain})
  };
  for(const {kind,phase,pieces} of batches.values()){
    const [color,texture,tint]=palette[kind];
    const material=new THREE.MeshBasicMaterial({color:kind==='junction'?0x978f80:color,vertexColors:kind==='grass'});
    const mesh=new THREE.Mesh(mergeGeometries(pieces),material);
    mesh.name=kind;
    if(phase){
      mesh.visible=phase===1942;
      variants.push({mesh,phase});
    }
    mesh.userData.noSunCast=true;
    group.add(mesh);
    if(texture){
      byKind[kind]??=finish[texture](color,tint);
      if(kind==='grass')byKind[kind].vertexColors=byKind[kind].sunlit.vertexColors=true;
      finishes.push([mesh,material,byKind[kind]]);
    }
  }
  const trees=new THREE.Group(),local=new THREE.Vector3();
  trees.position.y=-.06;
  group.add(trees);
  const grove=plantGrove(trees,[...parkTrees,...linkTrees],eastPlanting);
  const shared=new Set(sharedTrees);
  const alleys=new THREE.Group();
  alleys.position.y=-.4;
  group.add(alleys);
  let year=1942,rowsGrove,textured=false;
  const rows=[];
  const include=i=>year===2026 ? i>=parkTrees.length||shared.has(parkTrees[i]) : i<parkTrees.length;
  return {
    rows,
    setRows(positions){
      rows.push(...positions);
      rowsGrove=plantGrove(alleys,rows);
      rowsGrove.setMaterials(textured);
    },
    setLight(setting){
      if(setting===lastLight)return;
      lastLight=setting;
      rest(year===2026,setting);
      for(const lamps of lighting)lamps.setLight(setting);
    },
    setYear(next){
      if(year!==next)rest(next===2026,lastLight??'day');
      year=next;
      alleys.visible=year===2026 && trees.visible;
      for(const {mesh,phase} of variants)mesh.visible=phase===year;
    },
    setMaterials(enabled){
      textured=enabled;
      rowsGrove?.setMaterials(enabled);
      for(const [mesh,plain,finish] of finishes)mesh.material=enabled?finish:plain;
      grove.setMaterials(enabled);
    },
    update(camera,visible,wind){
      trees.visible=visible;
      alleys.visible=visible && year===2026;
      group.worldToLocal(local.copy(camera.position));
      const nearWoods=woods(local,year===2026,wind,visible);
      if(!visible)return false;
      grove.wind.value=wind;
      const near=grove.update(local,include,year===2026)||nearWoods;
      if(!alleys.visible || !rowsGrove)return near;
      rowsGrove.wind.value=wind;
      return rowsGrove.update(local) || near;
    }
  };
}
