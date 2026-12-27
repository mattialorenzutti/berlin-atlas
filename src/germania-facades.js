import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {elevations} from './elevations.js';
import {runderBlocks,corner2026} from './runder-plan.js';
import {boulevardBuildings,boulevardFronts,boulevardProfile} from './boulevard-fronts.js';
import {wings} from './precincts.js';
import {southWings} from './court-roofs.js';
import {gardenWings,palaceBlocks} from './palace.js';
import {southJoin} from './square.js';
import {AXIS_ORIGIN,AXIS_ANGLE} from './scenario.js';

// Repeat a relief bay in its own local frame. +Z faces the street.
// The darker rear plane is behind the stone reveals, just above the massing.
function moduleGeometry(build,study=false){
  const parts=[];
  function add(g,x,y,z,tone,finish=0,pane=Number(finish===1)){
    const geo=g.index?g.toNonIndexed():g;
    const n=geo.attributes.normal,c=new Float32Array(n.count*3);
    const rgb=Array.isArray(tone)?tone:[tone,tone,tone];
    for(let i=0;i<n.count;i++){
      const light=.51+.38*n.getY(i)+.16*n.getZ(i)-.18*n.getX(i);
      c[i*3]=rgb[0]*light;
      c[i*3+1]=rgb[1]*light;
      c[i*3+2]=rgb[2]*light;
    }
    geo.setAttribute('color',new THREE.BufferAttribute(c,3));
    geo.setAttribute('pane',new THREE.BufferAttribute(new Uint8Array(n.count).fill(pane),1));
    if(study)geo.setAttribute('finishId',new THREE.BufferAttribute(new Float32Array(n.count).fill(finish),1));
    parts.push(geo.translate(x,y,z));
  }
  const box=(x,y,z,w,h,d,t=1,finish)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,t,finish);
  build(box,add);
  return mergeGeometries(parts);
}

// Keep the glazing footprint and the occupied-room mask through the LOD swap.
function arcadePanes(add,floors){
  const arch=new THREE.Shape();
  arch.moveTo(-2,0);
  arch.lineTo(2,0);
  arch.lineTo(2,5.4);
  arch.absarc(0,5.4,2,0,Math.PI);
  arch.closePath();
  add(new THREE.ShapeGeometry(arch,6),0,0,.23,.11,1);
  for(let i=0;i<floors;i++){
    const y=9.55+5*i;
    add(new THREE.PlaneGeometry(2.32,3.6),0,y+3.1,.23,.16,1);
  }
}

// A six-metre bay. The ground arcade is cut through the outer skin.
function bay(floors,portal,study,profile){
  return moduleGeometry((box,add)=>{
    const h=10+floors*5;
    if(study){
      box(0,h/2,.1,6,h,.2,.11);
      arcadePanes(add,floors);
    }else box(0,h/2,.13,6,h,.2,.11,1);
    const opening=new THREE.Shape();
    opening.moveTo(-3,0);
    opening.lineTo(-2,0);
    opening.lineTo(-2,5.4);
    opening.absarc(0,5.4,2,Math.PI,0,true);
    opening.lineTo(2,0);
    opening.lineTo(3,0);
    opening.lineTo(3,9);
    opening.lineTo(-3,9);
    opening.closePath();
    add(new THREE.ExtrudeGeometry(opening,{depth:1.28,bevelEnabled:false,curveSegments:6}),0,0,.24,.94);
    box(0,3,.32,.12,6,.16,.58,2);
    box(0,5.36,.32,4,.18,.17,.7,2);
    if(study){
      // Stone archivolt with a separate springing course and bronze fanlight.
      add(new THREE.TorusGeometry(2.16,.115,5,18,Math.PI),0,5.4,1.54,1.14);
      for(let j=1;j<=5;j++){
        const a=j*Math.PI/6;
        add(new THREE.BoxGeometry(1.95,.084,.11).rotateZ(a),Math.cos(a),5.4+Math.sin(a),.34,.69,2);
      }
      for(const x of [-1,1])box(x,2.95,.34,.085,4.83,.15,.62,2);
      box(0,3.56,.34,4,.1,.15,.62,2);
      box(0,.78,.34,4,.52,.16,.6,2);
      for(const side of [-1,1]){
        box(side*.19,1.8,.52,.055,.68,.08,1.2,3);
        for(const y of [1.51,2.09])box(side*.19,y,.4,.055,.055,.24,.72,2);
      }
      if(profile==='chancellery'){
        // The western arcade has projecting springers and radial stone joints.
        for(const side of [-1,1]){
          box(side*2.52,5.73,1.57,.97,.22,.54,1.23);
          box(side*2.5,2.54,1.59,.95,.115,.44,.78);
        }
        for(let i=1;i<10;i++){
          const a=i*Math.PI/10,r=2.18;
          add(new THREE.BoxGeometry(.28,.06,.12).rotateZ(a),r*Math.cos(a),5.4+r*Math.sin(a),1.64,.73);
        }
      }else if(profile==='okw'){
        // The eastern range emphasizes tall piers and a continuous lintel.
        box(0,8.24,1.57,5.96,.24,.45,1.13);
        for(const side of [-1,1])box(side*2.57,3.66,1.74,.42,6.45,.43,1.09);
      }
    }
    for(const sign of [-1,1]){
      box(sign*2.5,1,1.56,1,2,.46,.88);
      box(sign*2.5,5.38,1.57,1,.34,.48,1.18);
    }
    box(0,7.53,1.58,.59,.84,.36,1.16);
    box(0,8.77,1.56,6,.42,.82,1.14);
    box(0,9.26,.66,6,.58,.85,.64);
    for(let i=0;i<floors;i++){
      const y=9.55+5*i;
      // Stone spandrels, deep jambs, sill, mullion and transom.
      box(0,y+.65,.75,6,1.3,1.01,.94);
      for(const sign of [-1,1])box(sign*2.08,y+3.15,.75,1.84,3.7,1.01,.98);
      box(0,y+1.3,1.3,2.78,.24,.56,1.23);
      box(0,y+3.15,.34,.12,3.7,.18,.76,2);
      box(0,y+3.98,.34,2.32,.12,.18,.76,2);
      box(0,y+4.85,1.27,2.66,.25,.26,1.05);
      if(profile==='chancellery' && i===0)box(0,y+4.99,1.37,3.03,.24,.6,1.14);
      if(profile==='okw')box(0,y+1.23,1.06,5.97,.115,.35,.73);
    }
    box(0,h-.37,1.18,6,.34,.96,.42);
    box(0,h-.06,1.03,6,.34,2.04,1.21);
    box(0,h+.34,.77,6,.48,1.54,.94);
    if(portal){
      for(const sign of [-1,1]){
        const x=sign*2.53;
        box(x,1.45,2.1,.96,2.9,1.42);
        add(new THREE.CylinderGeometry(.36,.46,h-5,10),x,h/2+.4,2.25,1.2);
        box(x,h-2,2.24,1.12,.68,1.3,1.15);
      }
      box(0,h-1.1,2.1,6,1.2,2.1);
      box(0,h-.32,2.23,6,.38,2.42,1.25);
      for(let i=0;i<4;i++)box(0,.63+i*.18,2.45-i*.26,4.1,.18,2.9-i*.52,.95);
    }
  },study);
}

// Compact recessed windows for the garden and courtyard ranges. The
// plinth and cornice still belong to the main wall behind the relief.
function secondaryBay(floors,detail,profile){
  return moduleGeometry((box,add)=>{
    const openings=[[5.9,4.7],...Array.from({length:floors},(_,i)=>[12.7+5*i,3.7])];
    const width=profile==='okw'?1.94:2.32;
    const jamb=profile==='chancellery'?.49:.42;
    const reveal=profile==='okw'?.39:.48;
    for(const [y,h] of openings){
      add(new THREE.PlaneGeometry(width,h),0,y,.14,.18,1);
      if(!detail)continue;
      for(const side of [-1,1])box(side*(width+jamb)/2,y,.29,jamb,h,reveal,1.02);
      box(0,y+h/2+.18,.29,width+2*jamb,.36,reveal,1.12);
      box(0,y-h/2-.16,.33,width+2*jamb+.08,.32,reveal+.12,1.21);
      box(0,y,.19,.105,h,.1,.73,2);
      box(0,y+h*.19,.2,width,.12,.1,.72,2);
      if(profile==='chancellery' && y<6)box(0,y+h/2+.42,.32,width+1.23,.15,.55,1.18);
      if(profile==='okw')box(0,y-h/2-.39,.19,5.97,.115,.28,.77);
    }
    if(detail){
      const top=10+floors*5;
      for(const [y,h] of [[2.38,.3],[9.7,.34],[top-1.15,.36]])
        box(0,y,.23,6,h,.45,1.07);
      for(const x of [-2.83,2.83])box(x,(top+1.4)/2,.22,.34,top-3.4,.43,1.03);
    }
  },true);
}

// The openings stay in the same position at both levels of detail. Only
// glazing carries a pane role; the full-height backing is the existing wall.
function boulevardBay(floors,profile,role,door,detail){
  const court=role==='court';
  const principal=profile==='public' && role==='street';
  const width=court?1.82:principal?2.44:profile==='west'?2.12:2.27;
  const height=court?2.74:principal?3.5:3.04;
  const pane=court?3:2;
  const tint=court?[.15,.17,.18]:[.17,.21,.24];
  const reveal=court?.34:principal?.79:.56;
  const top=10+floors*5;
  return moduleGeometry((box,add)=>{
    function opening(y,w,h,kind){
      if(kind===4){
        const glazed=h*.36;
        add(new THREE.PlaneGeometry(w,glazed),0,y+(h-glazed)/2,.064,tint,1,kind);
        add(new THREE.PlaneGeometry(w,h-glazed),0,y-glazed/2,.064,[.24,.2,.15]);
      }else add(new THREE.PlaneGeometry(w,h),0,y,.064,tint,1,kind);
      if(!detail)return;
      const jamb=kind===4?.39:.24;
      for(const x of [-1,1]){
        box(x*(w+jamb)/2,y,reveal/2,jamb,h,reveal,.91);
      }
      box(0,y+h/2+jamb/2,reveal/2,w+2*jamb,jamb,reveal,1.01);
      box(0,y-h/2-.12,reveal/2,w+.53,.24,reveal+.14,1.1);
      box(0,y,.114,.08,h,.08,.39);
      if(kind===4 || principal)box(0,y+h*.19,.115,w,.095,.08,.47);
    }
    opening(door?3.79:5.48,door?3.05:width+.18,door?6.55:3.2,door?4:pane);
    for(let i=0;i<floors;i++)opening(12.53+5*i,width,height,pane);
    if(!detail)return;
    const baseHeight=court?.34:principal?.72:.48;
    if(!door)box(0,.79,.12,5.94,baseHeight,.28,.79);
    box(0,9.25,.13,5.94,principal?.56:.29,.36,1.01);
    box(0,top-1.37,.19,5.94,principal?.43:.28,.43,1.1);
    if(door){
      box(0,.53,.32,4.7,.22,.64,.96);
      box(0,7.16,reveal/2,4.4,.48,reveal+.29,1.13);
      for(const x of [-2.08,2.08])box(x,3.64,reveal/2,.49,5.98,reveal+.18,1.02);
    }
  });
}

function boulevardSurfaces(group,material,blocks){
  const path=ring=>ring.map(([x,z])=>new THREE.Vector2(x,-z));
  const yard=[],roof=[];
  function surface(outer,holes,y,tint){
    const shape=new THREE.Shape(path(outer));
    for(const ring of holes)shape.holes.push(new THREE.Path(path(ring)));
    const geo=new THREE.ShapeGeometry(shape).toNonIndexed().rotateX(-Math.PI/2).translate(0,y,0);
    const color=new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<color.length;i+=3)color.set(tint,i);
    geo.setAttribute('color',new THREE.BufferAttribute(color,3));
    return geo;
  }
  const slate=[.205,.243,.27],zinc=[.31,.335,.34],copper=[.19,.31,.29],gravel=[.39,.36,.313];
  const finishes={
    W01:zinc,W02:slate,W03:gravel,W04:zinc,W05:copper,W06:zinc,W07:slate,
    W08:zinc,W09:copper,W10:gravel,W11:zinc,W12:slate,W13:gravel,
    E01:slate,E02:gravel,E03:zinc,E04:copper,E05:slate,E06:gravel,E07:zinc,E08:copper,
    E09:zinc,E10:slate,E11:gravel,E12:zinc,E13:slate,E14:zinc,E15:gravel,E16:copper,
    ET1:copper,ET2:slate,ET3:zinc,ET4:gravel,ET5:slate
  };
  for(const block of blocks){
    const {outer,holes,h}=block;
    const roofTone=finishes[block.name]??zinc;
    roof.push(surface(outer,holes,h+.075,roofTone));
    for(const court of holes)yard.push(surface(court,[],.49,[.39,.37,.34]));
  }
  return [['Boulevard south · roofs',roof],['Boulevard south · courts',yard]].map(([name,parts])=>{
    const mesh=new THREE.Mesh(mergeGeometries(parts),material);
    mesh.name=name;
    mesh.userData.noSunCast=true;
    mesh.geometry.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  });
}

const dressedWings=new Set([...southWings,...gardenWings]);
const adjoiningMasses=[...dressedWings,...palaceBlocks,southJoin];
const returnClearance=.65;

// Split each frontage at the actual joins. Test the strip just outside
// the wall, so coplanar neighbours do not suppress the exposed face.
function exposedFronts(wing){
  const fronts=[];
  for(const side of [-1,1])for(const alongX of [true,false]){
    const {x,z,w,d,h}=wing;
    const centre=alongX?x:z;
    const edge=alongX?z+side*d/2:x+side*w/2;
    const length=alongX?w:d;
    const angle=alongX?(side===1?0:Math.PI):side*Math.PI/2;
    const plaza=alongX && side===-1 && Math.abs(edge-405)<.01 && Math.abs(x)<360;
    if(plaza){
      fronts.push({x,z:edge,angle,length,height:h,plaza});
      continue;
    }
    let spans=[[centre-length/2,centre+length/2]];
    for(const block of adjoiningMasses){
      if(block===wing)continue;
      const across=alongX?block.z:block.x;
      const radius=(alongX?block.d:block.w)/2;
      const near=side*(across-edge)-radius,far=side*(across-edge)+radius;
      if(near>=returnClearance || far<=.001)continue;
      const parallel=alongX?block.x:block.z;
      const half=(alongX?block.w:block.d)/2;
      const a=parallel-half,b=parallel+half;
      spans=spans.flatMap(([start,end])=>{
        if(b<=start || a>=end)return [[start,end]];
        return [[start,Math.max(start,a)],[Math.min(end,b),end]];
      });
    }
    for(const [start,end] of spans){
      if(end-start<4+2*returnClearance)continue;
      const mid=(end+start)/2;
      fronts.push({x:alongX?mid:edge,z:alongX?edge:mid,angle,
        length:end-start-2*returnClearance,height:h,plaza});
    }
  }
  return fronts;
}

// At district scale keep the window rhythm without rendering individual jambs.
function distantBay(floors,finished){
  return moduleGeometry((box,add)=>{
    if(finished){
      arcadePanes(add,floors);
      return;
    }
    add(new THREE.PlaneGeometry(3.7,6.7),0,3.45,.28,.17,1);
    for(let i=0;i<floors;i++)add(new THREE.PlaneGeometry(2.32,3.6),0,12.7+5*i,.28,.22,1);
  },finished);
}

export function addGermaniaFacades(project,material,north=null,{tamms=false}={}){
  const group=new THREE.Group();
  const origin=north?.origin ?? AXIS_ORIGIN;
  group.position.set(origin.x,0,origin.z);
  group.rotation.y=north?.origin.angle ?? AXIS_ANGLE;
  project.add(group);
  const study=north ? null : elevations(group);
  let phase=0,activeYear=1942;
  const batches=new Map(),geometries=new Map();
  function instance(type,x,y,z,angle,sx,sy,sz,create,floors,finished,secondary,createFar){
    if(!geometries.has(type))geometries.set(type,create());
    const farType=createFar?'far/'+type:['far',floors,finished,secondary].join('/');
    if(!geometries.has(farType)){
      geometries.set(farType,createFar?createFar():secondary?secondaryBay(floors,false):distantBay(floors,finished));
    }
    const key=[phase,type,Math.floor(x/240),Math.floor(z/240)].join('/');
    if(!batches.has(key))batches.set(key,{phase,finished,secondary,geometry:geometries.get(type),far:geometries.get(farType),matrices:[]});
    const matrix=new THREE.Matrix4().makeRotationY(angle);
    matrix.scale(new THREE.Vector3(sx,sy,sz)).setPosition(x,y,z);
    batches.get(key).matrices.push(matrix);
  }
  function front(x,z,angle,length,height,base=0,entry=true,secondary=false,profile){
    const floors=Math.max(2,Math.round((height-10)/5));
    let count=Math.max(1,Math.round(length/6));
    if(count%2===0)count++;
    const step=length/count;
    const arcade=!!study && angle===Math.PI && Math.abs(z-405)<.01 && Math.abs(x)<360;
    const createFar=profile && secondary ? ()=>secondaryBay(floors,false,profile) : undefined;
    for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*step;
      const portal=entry && count>=9 && Math.abs(u)<1.51*step;
      const type=[secondary?'secondary'+floors:'bay'+floors+portal+arcade,profile].join('/');
      instance(type,x+u*Math.cos(angle),base,z-u*Math.sin(angle),
        angle,step/6,height/(10+5*floors),1,()=>secondary?secondaryBay(floors,true,profile):bay(floors,portal,arcade,profile),
        floors,arcade||secondary,secondary,createFar);
    }
  }
  for(const wing of north?.wings ?? wings){
    const {x,z,w,d,h,round,custom}=wing;
    if(custom || wing.lot)continue;
    if(!north && dressedWings.has(wing)){
      const profile=southWings.includes(wing)?(x<0?'chancellery':'okw'):undefined;
      for(const face of exposedFronts(wing)){
        front(face.x,face.z,face.angle,face.length,face.height,0,face.plaza,!face.plaza,profile);
      }
      continue;
    }
    if(round){
      for(let i=0;i<48;i++){
        const a=(i+.5)*Math.PI/24;
        const angle=Math.atan2(d*Math.sin(a),w*Math.cos(a));
        const length=Math.hypot(w*Math.cos(a),d*Math.sin(a))*Math.sin(Math.PI/48);
        front(x+w/2*Math.sin(a),z+d/2*Math.cos(a),angle,length,h-2,0,false);
      }
      continue;
    }
    for(const s of [-1,1]){
      front(x,z+s*d/2,s===1?0:Math.PI,w,h);
      if(wing.customFace!==s)front(x+s*w/2,z,s*Math.PI/2,d,h);
    }
  }
  if(!north)for(const {outer,holes,h,year,name} of [...runderBlocks,corner2026]){
    if(name==='West crescent' || name==='East crescent')continue;
    phase=year||0;
    for(const ring of [outer,...holes])for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      if(name==='West forecourt' && Math.min(z,v)<1369)continue;
      const length=Math.hypot(u-x,v-z);
      if(length<6)continue;
      front((x+u)/2,(z+v)/2,Math.atan2(v-z,x-u),length-1,h,0,ring===outer);
    }
  }
  phase=0;
  // The five rear buildings have independent façades, glazing and court floors.
  const blocks=north?[]:boulevardBuildings(tamms).filter(p=>!p.name.startsWith('ET'));
  if(!north){
    for(const block of blocks){
      const profile=boulevardProfile(block);
      for(const {x,z,angle,length,h,role,entry} of boulevardFronts(block)){
        const floors=Math.max(3,Math.round((h-10)/5));
        const inset=role==='court'?.48:Math.min(1.5,length*.15);
        const run=length-2*inset;
        const pitch=role==='court'?5.2:profile==='public'?6.6:profile==='west'?6:5.7;
        let count=Math.max(1,Math.round(run/pitch));
        if(entry && count%2===0)count++;
        for(let i=0;i<count;i++){
          const offset=run/count*(i-(count-1)/2);
          const door=!!entry && i===(count-1)/2;
          const type=['boulevard',floors,profile,role,door].join('/');
          instance(type,x+offset*Math.cos(angle),0,z-offset*Math.sin(angle),angle,
            run/count/6,h/(10+5*floors),1,()=>boulevardBay(floors,profile,role,door,true),
            floors,false,false,()=>boulevardBay(floors,profile,role,door,false));
        }
      }
    }
  }
  phase=0;
  const levels=[];
  for(const [key,{geometry,far,matrices,finished,secondary,phase}] of batches){
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.userData.bays=true;
    if(key.startsWith('0/boulevard/'))mesh.name='Boulevard south · façade bays';
    if(finished)mesh.name=secondary?'Southern courts and palace garden wings':'Square-facing arcades';
    mesh.computeBoundingSphere();
    group.add(mesh);
    const near=key.startsWith('0/boulevard/')?(key.includes('/court/')?95:175):245;
    levels.push({mesh,geometry,far,near,limit:key.startsWith('0/boulevard/')?4400:1800,finish:finished ? (secondary ? study.secondary : study.arcade) : null,phase});
  }
  const surfaces=blocks.length?boulevardSurfaces(group,material,blocks):[];
  const local=new THREE.Vector3();
  group.updateMatrixWorld();
  const inverse=group.matrixWorld.clone().invert();
  let textured=false;
  const update=camera=>{
    local.copy(camera.position).applyMatrix4(inverse);
    study?.update(local,textured);
    for(const mesh of surfaces)mesh.visible=local.y<4500 && mesh.geometry.boundingSphere.distanceToPoint(local)<4400;
    for(const {mesh,geometry,far,near,limit,finish,phase} of levels){
      const distance=mesh.boundingSphere.distanceToPoint(local);
      mesh.visible=distance<limit && (!phase || phase===activeYear);
      mesh.geometry=distance<near?geometry:far;
      if(finish)mesh.material=textured ? finish : material;
    }
  };
  update.group=group;
  if(study)update.setFinishes=(year,enabled)=>{
    activeYear=year;
    textured=enabled;
    study.setYear(year);
  };
  return update;
}
