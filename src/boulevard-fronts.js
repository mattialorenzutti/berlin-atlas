import {boulevardBlocks,bx,bz} from './boulevard-plan.js';
import {openingFronts} from './boulevard-openings.js';
import {eastPavilions,rimplFront} from './boulevard-squares.js';
import {parcelConflict} from './runder-plan.js';

// Views from the canal, transverse openings, two squares and arch approach.
// Fronts with an existing study keep priority over the generic relief.
const focalPoints=new Map([
  ['W01',[0,bz(184)]],['E01',[0,bz(205)]],
  ['E03',[bx(387),bz(435)]],['E05',[0,bz(435)]],
  ['E06',[0,bz(516)]],['E07',[bx(385),bz(612)]],
  ['W09',[bx(205),bz(883)]],['W11',[bx(205),bz(883)]],
  ['E10',[bx(375),bz(880)]],['E11',[bx(431),bz(880)]],
  ['E12',[bx(475),bz(880)]],['E14',[bx(431),bz(882)]],
  ['E15',[bx(462),bz(883)]],['W13',[0,bz(990)]],['E16',[0,bz(990)]],
  ['ET4',[bx(401),bz(683)]],['ET5',[bx(458),bz(739)]],
]);

export function boulevardFronts(block){
  const {outer,holes,name,h}=block;
  const focus=focalPoints.get(name) ?? [0,(block.bounds[2]+block.bounds[3])/2];
  const faces=[];
  let hasStudy=false;
  for(const [ringIndex,ring] of [outer,...holes].entries()){
    for(const [index,[x,z]] of ring.entries()){
      const [u,v]=ring[(index+1)%ring.length];
      const length=Math.hypot(u-x,v-z);
      if(length<3.8)continue;
      const angle=Math.atan2(v-z,x-u);
      const gate=ringIndex===0 && eastPavilions.find(g=>g.name===name && g.edge===index);
      if(gate){
        const a=name==='W10'?z:bz(gate.end),b=name==='W10'?bz(gate.start):v;
        faces.push({x,z:(a+b)/2,angle,length:b-a,h,role:'street',toward:1,across:-x});
        continue;
      }
      const opening=ringIndex===0 && openingFronts.find(front=>front.name===name && front.edge===index);
      if(opening){
        hasStudy=true;
        const {z:centre,width}=opening;
        for(const [a,b] of [[Math.min(z,v),centre-width/2],[centre+width/2,Math.max(z,v)]]){
          if(b-a>3.8)faces.push({x,z:(a+b)/2,angle,length:b-a,h,role:'street'});
        }
        continue;
      }
      if(ringIndex===0 && rimplFront(name,index)){
        hasStudy=true;
        continue;
      }
      const cx=(x+u)/2,cz=(z+v)/2;
      const across=(focus[0]-cx)*Math.sin(angle)+(focus[1]-cz)*Math.cos(angle);
      const toward=across/Math.max(1,Math.hypot(focus[0]-cx,focus[1]-cz));
      const role=ringIndex>0?'court':toward>.48?'street':'return';
      faces.push({x:cx,z:cz,angle,length,h,role,across,toward});
    }
  }
  // One closed entrance on the principal face with room for a landing.
  // Short returns and narrow light wells receive windows only.
  if(!hasStudy){
    const eligible=faces.filter(f=>{
      if(f.role!=='street' || f.length<14 || f.across<=5)return false;
      const nx=Math.sin(f.angle),nz=Math.cos(f.angle);
      return !parcelConflict(boulevardBlocks,f.x+nx*3,f.z+nz*3,1.7,1.7,true,false);
    });
    const score=f=>f.toward*Math.min(f.length,50);
    const main=eligible.sort((a,b)=>score(b)-score(a))[0];
    if(main)main.entry=true;
  }
  return faces;
}

export function boulevardProfile(block){
  if(focalPoints.has(block.name) || openingFronts.some(front=>front.name===block.name) || block.name==='W10')return 'public';
  if(block.name.startsWith('W'))return 'west';
  return 'east';
}

export function boulevardBuildings(tamms){
  return tamms?boulevardBlocks.filter(block=>block.name!=='E11'):boulevardBlocks;
}
