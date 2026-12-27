import {districtElevations} from './south-district-elevations.js';
import {districtRealm,districtBarriers} from './south-district-realm.js';
import {signalBarriers} from './avenue-signals.js';
import {turns} from './avenue-turns.js';
import {marginFloor} from './south-square-plan.js';
import {squareFurniture,squareTrees,lightSites,squareBarriers} from './south-square.js';
import {linearPark} from './prachtallee.js';
import {openLength,rampCentre,rampHalf,avenueTrees,stops,turn,exit} from './prachtallee-plan.js';
import * as T from 'three';
import {ARCH_DISTANCE as arch,AXIS_LENGTH} from './alignment.js';
import {eastAxes,circle,bx,bz} from './boulevard-plan.js';
import {sideStreets} from './boulevard-public-realm.js';
import {glows} from './forecourt.js';

// Interpretive fit-out. Both lines stop at the open transverse axes.
const sides=[-1,1];
export const lamps=[],seats=[],groves=[];
const openings=[...eastAxes,circle.z];
for(const side of sides){
  for(let station=1945;station<arch-166;station+=42){
    const z=[0,-13,13,-18,18].map(delta=>station+delta).find(at=>
      !sideStreets.some(r=>Math.sign(r.x)===side && at>=r.z-r.d/2-10 && at<=r.z+r.d/2+4));
    if(z===undefined)continue;
    if(openings.some(axis=>Math.abs(z-axis)<34))continue;
    lamps.push([side*65,z]);
    if(z<arch-225){
      groves.push([side*82,z]);
      seats.push([side*80,z+7]);
    }
  }
  for(const v of [-119,-83,83,119])for(const u of [42,82])lamps.push([side*u,arch+v]);
  for(let z=arch+164;z<AXIS_LENGTH-110;z+=47){
    lamps.push([side*132,z]);
    groves.push([side*144,z]);
    seats.push([side*141,z+7]);
  }
  for(const [axis,half] of [[eastAxes[0],39],[eastAxes[1],46],[eastAxes[2],49]]){
    for(const u of [117,191,263,316,390]){
      lamps.push([u,axis+side*half]);
      groves.push([u+11,axis+side*half]);
      seats.push([u+17,axis+side*half]);
    }
  }
  for(const sign of sides){
    lamps.push([circle.x+side*53,circle.z+sign*53]);
    for(const x of [bx(392),bx(484)]){
      lamps.push([x,bz(893)+sign*51]);
      seats.push([x,bz(893)+sign*40]);
      groves.push([x,bz(893)+sign*32]);
    }
  }
}
export function archGround(x,z){
  if(Math.abs(x)<=92 && Math.abs(z-arch)<=148)return .59;
  if(Math.abs(x)<=158 && z>=arch+59.5 && z<=AXIS_LENGTH-90)return .5;
  return marginFloor(x,z);
}

export function streetBarriers(modern,trees){
  const rects=lamps.map(([x,z])=>({x,z,w:.72,d:.72}));
  if(modern){
    rects.push(...signalBarriers);
    for(const {side,z,d} of turns)for(const x of [19.75,27.55,33.38])
      rects.push({x:side*x,z:z+side*(x===19.75?-5:-d/2-1),w:.32,d:.32});
    for(const [x,z] of seats)rects.push({x,z,w:1,d:3.6});
    for(const sign of sides){
      for(const z of [turn+openLength/2,exit-openLength/2])rects.push({x:sign*rampCentre,z,w:2*rampHalf+.8,d:openLength});
      for(const z of stops)rects.push({x:sign*28.82,z,w:.52,d:12},
        {x:sign*28.7,z,w:.55,d:7},{x:sign*28.24,z:z-8*sign,w:.32,d:.65});
      for(let z=1790;z<turn;z+=38)if(!openings.some(v=>Math.abs(z-v)<17))
        rects.push({x:sign*8.2,z,w:.16,d:.16});
    }
    if(trees)for(const [x,z] of [...groves,...avenueTrees])rects.push({x,z,w:.6,d:.6});
  }
  rects.push(...districtBarriers(modern,trees));
  rects.push(...squareBarriers(modern,trees));
  if(modern)for(const [x,z] of lightSites)rects.push({x,z,w:.2,d:.2});
  return rects;
}

export function archApron({box}){
  box(0,.52,arch,184,.14,296,.63);
  for(const side of sides){
    for(const u of [11,12.4,41,86]){
      box(side*u,.595,arch,u===12.4?.36:1,.024,296,.34);
    }
    for(const offset of [71,73,134,139]){
      box(0,.61,arch+side*offset,172,.022,offset===134?2.2:.75,.38);
    }
    for(const u of [26,62]){
      for(const v of [85,104,123]){
        box(u*side,.602,arch-v,u===26?22:35,.02,16,.51);
        box(u*side,.602,arch+v,u===26?22:35,.02,16,.51);
      }
    }
  }
}

// Reuse one instanced geometry per element, including the slats of every bench.
function instances(root,geometry,colour,list){
  const mat=new T.MeshBasicMaterial({color:colour});
  const mesh=new T.InstancedMesh(geometry,mat,list.length);
  const m=new T.Matrix4();
  list.forEach(([x,y,z,sx=1,sy=1,sz=1],i)=>mesh.setMatrixAt(i,m.makeScale(sx,sy,sz).setPosition(x,y,z)));
  root.add(mesh);
  return mesh;
}
export function boulevardStreet(parent){
  const group=new T.Group(),historic=new T.Group(),modern=new T.Group(),green=new T.Group();
  group.name='Boulevard · public space';
  parent.add(group);group.add(historic,modern);modern.add(green);
  const ground=(x,z)=>archGround(x,z)??.46;
  const at=(list,y)=>list.map(([x,z])=>[x,ground(x,z)+y,z]);
  const steel=0x383b39;
  instances(group,new T.CylinderGeometry(.13,.23,8.6,8),steel,at(lamps,4.3));
  instances(group,new T.CylinderGeometry(.29,.43,.94,8),steel,at(lamps,.47));
  const glass=[];
  instances(historic,new T.CylinderGeometry(.61,.37,.4,8),steel,at(lamps,8.5));
  instances(historic,new T.CylinderGeometry(.1,.77,.45,8),steel,at(lamps,10.06));
  glass.push(instances(historic,new T.CylinderGeometry(.53,.39,1.22,8),0xffedd1,at(lamps,9.26)));
  instances(modern,new T.BoxGeometry(2.7,.23,.43),steel,at(lamps,8.6));
  glass.push(instances(modern,new T.BoxGeometry(2.42,.15,.34),0xf7edd9,at(lamps,8.41)));
  const day=glass.map(o=>o.material);
  const night=new T.MeshBasicMaterial({color:0xffe4bf});
  night.sunlit=new T.MeshStandardMaterial({color:0xffdb9b,emissive:0xffcc84,emissiveIntensity:3});
  // Recessed markers remain level with the pedestrian path.
  const studs=[];
  for(const sign of sides)for(let i=-10;i<=10;i++)studs.push([sign*11,arch+i*12]);
  const marker=instances(group,new T.BoxGeometry(.42,.03,1.35),0x695d48,at(studs,.029));
  const unlit=marker.material;
  const wallPools=glows(group,sides.flatMap(sign=>[-48,-24,0,24,48].map(v=>[sign*39,arch+v,0,16,.4])),.59,false);
  wallPools.traverse(o=>{if(o.isMesh)o.raycast=()=>{}});
  const halos=glows(group,lamps.map(([x,z])=>[x,z,9.15,22,.53]),.61,false);
  halos.traverse(o=>{if(o.isMesh)o.raycast=()=>{}});
  instances(modern,new T.BoxGeometry(.95,.42,3.5),0x897a63,at(seats,.21));
  instances(modern,new T.BoxGeometry(.16,.12,3.65),0xad7042,
    at(seats,.48).flatMap(([x,y,z])=>[-2,-1,0,1,2].map(i=>[x+.19*i,y,z])));
  instances(green,new T.BoxGeometry(2.6,.07,2.6),0x454b41,at(groves,.04));
  const squareUpdate=squareFurniture(historic,modern);
  const updateRealm=districtRealm(group);
  let park,updateElevations;
  return (active,civic,light,trees,camera,seconds=0)=>{
    group.visible=active;historic.visible=!civic;modern.visible=civic;green.visible=trees;
    const dark=light==='night',late=light==='late';
    glass.forEach((m,i)=>m.material=dark||late?night:day[i]);
    marker.material=dark||late?night:unlit;
    wallPools.setLight(dark,late);
    halos.setLight(dark,late);
    if(!active || !camera)return false;
    updateRealm(civic,light,trees,camera);
    // Avoid constructing the close architectural batches on first load
    // at the Great Hall. The axis is almost parallel to world Z.
    if(!updateElevations && camera.position.z>1800)updateElevations=districtElevations(group);
    updateElevations?.(civic,light,camera);
    if(!civic)return false;
    squareUpdate(light,camera);
    park??=linearPark(modern,[...groves,...squareTrees]);
    return park(seconds,light,trees,camera);
  };
}
