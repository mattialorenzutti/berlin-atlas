import * as T from 'three';
import {stationFront as front} from './sued-plan.js';
import {stationTurn,stationStop,exit} from './prachtallee-plan.js';
import {trophies} from './south-trophies.js';
import {glows} from './forecourt.js';
import {visitors} from './visitors.js';

// DHM footprint inside the atlas's 316 m slab. Spacing and finishes are
// illustrative. See docs/piazzale-sud-11.md for the differing survey extents.
export const sites=[],beds=[],squareTrees=[],benches=[],lightSites=[];
const sides=[-1,1];
for(const s of sides){
  for(let i=0;i<12;i++)sites.push([s*54,front-672+i*52]);
  for(let i=0;i<6;i++){
    const z=front-620+i*104;
    for(const [x,w] of [[61,26],[112,18]]){
      beds.push({x:s*x,z,w,d:82});
      for(const dx of [-1,1])for(const dz of [-30,-10,10,30])
        squareTrees.push([s*(x+dx*(w/2-4)),z+dz]);
      for(const dz of [-25,0,25])benches.push([s*(x-w/2-1),z+dz]);
    }
  }
  for(let i=0;i<17;i++)lightSites.push([s*37,front-680+i*39]);
}

export function squareBarriers(modern,green){
  const rects=modern?benches.map(([x,z])=>({x,z,w:1,d:4})):
    sites.map(([x,z])=>({x,z,w:5.8,d:8.2}));
  if(modern && green)for(const [x,z] of squareTrees)rects.push({x,z,w:.68,d:.68});
  return rects;
}

function batch(parent,name,parts){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length);
  const m=new T.Matrix4(),color=new T.Color();
  parts.forEach(([x,y,z,w,h,d,c],i)=>{
    mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name=name;
  parent.add(mesh);
  return mesh;
}

export function squareFurniture(historic,modern){
  const old=[],now=[],bulbs=[],people=[];
  const shared=[
    [-163,.25,front-400,10,.5,800,0xb9ae9a],
    [163.5,.25,front-400,11,.5,800,0xb9ae9a],
    [175.5,.21,front-400,13,.42,800,0x686669],
    [192.5,.25,front-400,21,.5,800,0xb9ae9a]
  ];
  const line=(arr,x,z,w,d,c,y=.522)=>arr.push([x,y,z,w,.017,d,c]);
  const border=0x938775,stone=0xcbbfa9,bronze=0x564f46;
  for(const s of sides){
    for(const arr of [old,now]){
      for(const x of [149.5,147,131,39,36,11,12.4]){
        const length=x>92?786:front-12-(front-711);
        line(arr,x*s,front-12-length/2,x===149.5?1:.42,length,border);
      }
      for(let i=0;i<13;i++){
        const z=front-698+i*52;
        line(arr,93*s,z,109,.54,border,.534);
        line(arr,93*s,z+1.4,109,.21,border,.534);
      }
    }
    // The long strips stop at the apron, clear of its raised paving.
    line(old,54*s,front-386,15,625,stone,.543);
    for(const x of [46,62])line(old,x*s,front-386,.65,625,bronze,.55);
    for(let i=0;i<13;i++)line(old,0,front-698+i*52,78,.42,border,.532);
    for(let i=0;i<6;i++){
      const z=front-620+i*104;
      line(now,s*86,z,12,82,0xb6aa94);
      for(const x of [80,92])line(now,s*x,z,.3,82,bronze,.545);
    }
    for(const z of [exit+37,exit+245,stationStop-18,stationStop+18]){
      for(let i=-4;i<=4;i++)line(now,s*23.5,z+i*.89,6.82,.46,0xeee8d5,.575);
      for(const x of [19,28])line(now,s*x,z,.5,7.6,0xd4a64d,.564);
    }
    // Pedestrian refuge and tactile route from the station stop.
    const fromStop=stationStop+18;
    line(now,s*33,(fromStop+front-14)/2,.42,front-14-fromStop,0xb59862,.556);
    line(now,s*18,front-14,30.4,.42,0xb59862,.568);
    line(now,s*30.6,fromStop,5,.42,0xb59862,.556);
    for(let j=0;j<6;j++){
      const z=front-568+104*j;
      for(let k=-2;k<=2;k++)line(now,s*42,z+k*1.4,1.5,.26,stone,.55);
    }
    for(const z of [front-45,front-28,front-14])
      line(now,s*74,z,148,.76,border,.548);
    for(let i=0;i<20;i++){
      const z=front-20-(i%5)*5.3;
      people.push({x:s*(4+((i*17)%39)),base:.54,z:z+Math.sin(i)*3,angle:i*1.87,pose:i%4?'stand':'phone'});
    }
  }
  for(const {x,z,w,d} of beds){
    now.push([x,.574,z,w,.14,d,0xb8ae98],[x,.627,z,w-.58,.105,d-.58,w>20?0x809453:0x648054]);
    for(const edge of sides)now.push([x+edge*(w/2-1.2),.83,z,1.58,.38,d-2.5,0x526c43]);
  }
  for(const [x,z] of benches){
    for(const dz of [-1.42,1.42])now.push([x,.75,z+dz,.71,.47,.18,bronze]);
    for(let i=-2;i<=2;i++)now.push([x+i*.15,1,z,.13,.095,4,0xa37049]);
    now.push([x+Math.sign(x)*.35,1.28,z,.1,.45,4,0x946745]);
  }
  for(const [x,z] of lightSites){
    now.push([x,3.53,z,.19,6,.19,0x414643],[x,6.48,z,.45,.24,2.1,0x414643]);
    bulbs.push([x,6.34,z,.42,.08,1.98,0xffebbf]);
  }
  // Transverse arrival court in Sep. 368.3 and the February plan.
  // Preserve the bus loop and the two axial rows. Frame both side fields
  // with paired inlays and carry the approach across the service street.
  for(const s of sides){
    for(const inset of [0,3.6]){
      const left=41+inset,right=166-inset;
      const a=front-176+inset,b=front-50-inset;
      const tint=inset?border:0x776e61,width=inset?.48:1.12;
      for(const x of [left,right])line(shared,s*x,(a+b)/2,width,b-a+width,tint,.57);
      for(const z of [a,b])line(shared,s*(left+right)/2,z,right-left-width,width,tint,.57);
    }
    // A clear transverse walk south of the loop connects the side streets.
    for(const dz of [-2.4,2.4])line(shared,s*84,front-39+dz,168,.35,stone,.562);
  }
  for(const z of [front-39,front-184,front-514.5]){
    for(let k=-4;k<=4;k++)line(now,175.5,z+k*.86,12.95,.42,0xf1ebdd,.45);
    for(const x of [166.8,184.2])line(now,x,z,1.15,8.2,0xd4b06e,.554);
    line(now,194,z,18,.45,0xb69863,.552);
  }
  for(let i=0;i<16;i++){
    const z=front-775+i*50;
    line(shared,-163,z,10,.48,border);
    line(shared,192.5,z,21,.48,border);
    for(const x of [168.8,182.2])line(shared,x,z,.4,50,stone);
    for(let k=0;k<5;k++)line(now,175.5,z-22+k*10,.16,3,0xeee8d5,.434);
  }
  batch(historic.parent,'Station perimeter · side walks and service road',shared);
  batch(historic,'1942 · forecourt stone bands',old);
  trophies(historic,sites);
  batch(modern,'2026 · arrival gardens and crossings',now);
  const glass=batch(modern,'2026 · station walk lights',bulbs);
  glass.material.sunlit=new T.MeshStandardMaterial({emissive:0xffdaa2});
  const lamps=glows(modern,lightSites.map(([x,z])=>[x,z,6.3,20,.57]),.55,false);
  const signals=glows(modern,[-1,1].flatMap(s=>[front-22,front-48,stationStop+18,stationStop-18]
    .map(z=>[s*(z>stationTurn?11:28),z,0,16,.42])),.55,false);
  const crowd=visitors(modern,people,true,{byPerson:new Map()},true);
  const eye=new T.Vector3();
  return (light,camera)=>{
    signals.setLight(light==='night',light==='late');
    lamps.setLight(light==='night',light==='late');
    glass.material.sunlit.emissiveIntensity=light==='night'?2:light==='late'?.5:0;
    crowd(modern.worldToLocal(eye.copy(camera.position)));
  };
}
