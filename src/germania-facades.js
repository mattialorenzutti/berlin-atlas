import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {elevations} from './elevations.js';
import {runderBlocks,corner2026} from './runder-plan.js';
import {wings} from './precincts.js';
import {HALL,AXIS_LENGTH,AXIS_ANGLE} from './scenario.js';

// Repeat a relief bay in its own local frame. +Z faces the street.
// The darker rear plane is behind the stone reveals, just above the massing.
function moduleGeometry(build,study=false){
  const parts=[];
  function add(g,x,y,z,tone,finish=0){
    const geo=g.index?g.toNonIndexed():g;
    const n=geo.attributes.normal,c=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++){
      const light=.51+.38*n.getY(i)+.16*n.getZ(i)-.18*n.getX(i);
      c.fill(tone*light,i*3,i*3+3);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(c,3));
    geo.setAttribute('pane',new THREE.BufferAttribute(new Uint8Array(n.count).fill(finish===1?1:0),1));
    if(study)geo.setAttribute('finishId',new THREE.BufferAttribute(new Float32Array(n.count).fill(finish),1));
    parts.push(geo.translate(x,y,z));
  }
  const box=(x,y,z,w,h,d,t=1,finish)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,t,finish);
  build(box,add);
  return mergeGeometries(parts);
}

// A six-metre bay. The ground arcade is cut through the outer skin.
function bay(floors,portal,study){
  return moduleGeometry((box,add)=>{
    const h=10+floors*5;
    box(0,h/2,.13,6,h,.2,.11,1);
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

// At district scale keep the window rhythm without rendering individual jambs.
function distantBay(floors){
  return moduleGeometry((box,add)=>{
    add(new THREE.PlaneGeometry(3.7,6.7),0,3.45,.28,.17,1);
    for(let i=0;i<floors;i++)add(new THREE.PlaneGeometry(2.32,3.6),0,12.7+5*i,.28,.22,1);
  });
}

export function addGermaniaFacades(project,material,north=null){
  const group=new THREE.Group();
  const origin=north?.origin ?? HALL;
  group.position.set(origin.x,0,origin.z);
  group.rotation.y=north?.origin.angle ?? AXIS_ANGLE;
  project.add(group);
  const study=north ? null : elevations(group);
  let phase=0,activeYear=1942;
  const batches=new Map(),geometries=new Map();
  function instance(type,x,y,z,angle,sx,sy,sz,create,floors,arcade){
    if(!geometries.has(type))geometries.set(type,create());
    if(!geometries.has(floors))geometries.set(floors,distantBay(floors));
    const key=[phase,type,Math.floor(x/240),Math.floor(z/240)].join('/');
    if(!batches.has(key))batches.set(key,{phase,arcade,geometry:geometries.get(type),far:geometries.get(floors),matrices:[]});
    const matrix=new THREE.Matrix4().makeRotationY(angle);
    matrix.scale(new THREE.Vector3(sx,sy,sz)).setPosition(x,y,z);
    batches.get(key).matrices.push(matrix);
  }
  function front(x,z,angle,length,height,base=0,entry=true){
    const floors=Math.max(2,Math.round((height-10)/5));
    let count=Math.max(1,Math.round(length/6));
    if(count%2===0)count++;
    const step=length/count;
    const arcade=!!study && angle===Math.PI && Math.abs(z-405)<.01 && Math.abs(x)<360;
    for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*step;
      const portal=entry && count>=9 && Math.abs(u)<1.51*step;
      instance('bay'+floors+portal+arcade,x+u*Math.cos(angle),base,z-u*Math.sin(angle),
        angle,step/6,height/(10+5*floors),1,()=>bay(floors,portal,arcade),floors,arcade);
    }
  }
  for(const {x,z,w,d,h,round} of north?.wings ?? wings){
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
      front(x+s*w/2,z,s*Math.PI/2,d,h);
    }
  }
  if(!north)for(const {outer,holes,h,year} of [...runderBlocks,corner2026]){
    phase=year||0;
    for(const ring of [outer,...holes])for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const length=Math.hypot(u-x,v-z);
      if(length<6)continue;
      front((x+u)/2,(z+v)/2,Math.atan2(v-z,x-u),length-1,h,0,ring===outer);
    }
  }
  phase=0;
  if(!north)for(const s of [-1,1]){
    front(0,AXIS_LENGTH+s*90,s===1?0:Math.PI,800,36);
    front(s*400,AXIS_LENGTH,s*Math.PI/2,180,36);
  }
  const levels=[];
  for(const {geometry,far,matrices,arcade,phase} of batches.values()){
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.userData.bays=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    levels.push({mesh,geometry,far,arcade,phase});
  }
  const local=new THREE.Vector3();
  group.updateMatrixWorld();
  const inverse=group.matrixWorld.clone().invert();
  let textured=false;
  const update=camera=>{
    local.copy(camera.position).applyMatrix4(inverse);
    study?.update(local,textured);
    for(const {mesh,geometry,far,arcade,phase} of levels){
      const distance=mesh.boundingSphere.distanceToPoint(local);
      mesh.visible=distance<1800 && (!phase || phase===activeYear);
      mesh.geometry=distance<245?geometry:far;
      if(arcade)mesh.material=textured && mesh.geometry===geometry ? study.arcade : material;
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
