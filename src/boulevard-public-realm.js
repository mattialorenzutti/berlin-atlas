import * as T from 'three';
import {bx,bz,circle,eastAxes} from './boulevard-plan.js';
import {standingStudy} from './arch-sculpture.js';

// Cross streets fitted to the gaps between the February footprints. Widths
// and thresholds are design choices. The final metres are pedestrian aprons.
export const sideStreets=[
  [232,256,12],[201,340,9],[202,386,10],[202,484,18],[190,672,19],
  [165,796.5,9],[159,975,9],[367,256,12],[416,339,9],[409,674,11],
  [512,797,8],[373,979,8]
].map(([edge,v,d])=>{
  const outer=bx(edge),start=Math.sign(outer)*60;
  return {x:(outer+start)/2,z:bz(v),d,w:Math.abs(outer-start)};
});
export const squareBases=[];
for(const s of [-1,1]){
  squareBases.push({x:circle.x,z:circle.z+s*10,w:24,d:9});
  for(const t of [-1,1]){
    squareBases.push({x:circle.x+t*21,z:circle.z+s*10,w:5,d:5});
  }
}

export const beds=[];
function lawn(x,z,w,d){
  beds.push({x,z,w,d});
}
// Two flanking parterres per opening. Keep the central walking strip clear.
for(const z of eastAxes)for(const s of [-1,1]){
  lawn(bx(375.5),z+s*17,70,11);
  lawn(bx(439.5),z+s*22,80,10);
}
for(const x of [bx(429),bx(450)]){
  for(const [z,d] of [[474,90],[564,115],[739,67],[779,49]])lawn(x,bz(z),35,d);
}
for(const x of [bx(417),bx(457)]){
  for(const v of [878,889])lawn(x,bz(v),80,12);
}
lawn(bx(437),bz(906),192,11);

export function drawPublicRealm({box,add,metal,garden,tamms,sculpture=metal}){
  // Shallow granite thresholds join the existing axial ribbon, preserving
  // the unobstructed centre. Do not continue the curbs across the plazas.
  const min=bz(228),max=bz(940);
  const crossings=[...eastAxes,circle.z];
  const joints=[...crossings.map(z=>({z,d:28})),...sideStreets.map(({z,d})=>({z,d}))]
    .sort((a,b)=>a.z-b.z);
  let from=min;
  for(const gap of [...joints,{z:max,d:0}]){
    const end=gap.z-gap.d/2;
    if(end>from){
      for(const side of [-1,1]){
        for(const [u,w,tone] of [[2.1,.68,.67],[46,1.2,.55],[58,1.1,.35],[68,1.1,.39],[88,1.4,.41]]){
          box(u*side,u<60?.417:.477,(end+from)/2,w,.028,end-from,tone);
        }
      }
    }
    from=Math.max(from,gap.z+gap.d/2);
  }
  for(const {x,z,w,d} of sideStreets){
    box(x,.445,z,w,.055,d,.31);
    for(const side of [-1,1])box(x,.482,z+side*(d/2-.48),w,.045,.93,.76);
  }
  for(const z of crossings){
    box(0,.446,z,184,.058,27.9,.49);
    for(const s of [-1,1]){
      box(0,.486,z+s*12.9,184,.024,1.25,.82);
      box(0,.486,z+s*10.6,184,.024,.9,.32);
    }
    for(let i=-11;i<=11;i++)box(i*7.8,.48,z,6.9,.024,17.6,.59);
  }

  // The centre in Sep. 431 is indistinct. Frame an open view through a
  // four-pier canopy and place freestanding figures outside the crossing.
  const {x,z}=circle;
  for(const s of [-1,1]){
    const v=z+10*s;
    for(let i=0;i<4;i++)box(x,.66+i*.36,v,24-i*1.22,.37,9-i*1.18,.8+i*.08);
    for(const t of [-1,1]){
      const u=x+t*8;
      box(u,2.67,v,4.1,1.6,4.1,.76);
      box(u,3.64,v,3.65,.4,3.65,1.1);
      box(u,12,v,2.9,16.5,2.9,1.05);
      box(u,20.5,v,3.8,1,3.8,.91);
      box(u,21.18,v,4.45,.5,4.45,1.17);
      const px=x+t*21;
      box(px,1,v,5,1.08,5,.74);
      box(px,2.8,v,3.75,2.6,3.75,1.05);
      box(px,4.23,v,4.27,.43,4.27,1.18);
      standingStudy(sculpture,[px,4.45,v],5.6,t*Math.PI/2,(s+1)+(t+1)/2);
    }
  }
  box(x,22.42,z,21,2,25,.93);
  box(x,23.79,z,22.6,.84,26.6,1.17);
  metal(new T.BoxGeometry(20,.56,24),x,24.43,z,.72);
  for(const s of [-1,1])for(let j=-4;j<=4;j++)
    metal(new T.BoxGeometry(.24,.94,.56),x+s*10.54,22.34,z+j*2.5,.75);
  for(const {x,z,w,d} of beds){
    if(tamms && z>bz(870))continue;
    box(x,.517,z,w+1.6,.12,d+1.6,.92);
    garden(new T.BoxGeometry(w,.13,d),x,.59,z,.96);
    for(const s of [-1,1]){
      garden(new T.BoxGeometry(w,.48,.82),x,.81,z+s*(d-.84)/2,.63);
      for(const t of [-1,1]){
        garden(new T.CylinderGeometry(.92,1.14,1.82,10),x+s*(w/2-2),1.5,z+t*(d/2-2),.68);
      }
    }
  }
}
