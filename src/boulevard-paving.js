import * as THREE from 'three';
import {bx,bz} from './boulevard-plan.js';

// February 1942 sheet, shared by both years. Interpret the hatch, beds and
// outlines as flush inlays. The plan alone gives no reliable step heights.
const level=.46;
export const boulevardPads=[];
const panels=[];
function pad(left,right,top,bottom,shade=.59){
  const north=bz(top),south=bz(bottom);
  boulevardPads.push({x:(left+right)/2,z:(north+south)/2,w:right-left,d:south-north});
  return panel([[left,north],[right,north],[right,south],[left,south]],shade);
}
function panel(points,shade,parent){
  const face={points,shade,holes:[]};
  panels.push(face);
  if(parent)parent.holes.push(points);
  return face;
}
// Inset the next colour into the preceding face instead of stacking planes.
function frame(parent,l,r,n,s,shade=.43,cut=1){
  const inset=(margin,tone,outer)=>{
    const a=l+margin,b=r-margin,c=n+margin,d=s-margin;
    return panel([[a+cut,c],[b-cut,c],[b,c+cut],[b,d-cut],
      [b-cut,d],[a+cut,d],[a,d-cut],[a,c+cut]].map(([x,y])=>[bx(x),bz(y)]),tone,outer);
  };
  return inset(1.4,shade,inset(.6,.81,inset(0,.36,parent)));
}
function octagon(parent,x,y,r,shade){
  const t=r*(Math.SQRT2-1);
  return panel([[-t,-r],[t,-r],[r,-t],[r,t],[t,r],[-t,r],[-r,t],[-r,-t]]
    .map(([u,v])=>[bx(x+u),bz(y+v)]),shade,parent);
}

// The three eastern openings have a sequence of transverse panels, with
// smaller centres aligned on the longitudinal walk behind the fronts.
for(const [n,s] of [[418,452],[497,536],[592,632]]){
  const plaza=pad(92,bx(464),n,s);
  const mid=(n+s)/2;
  frame(plaza,345,358,n+5,s-5);
  frame(plaza,361,390,n+7,s-7,.68);
  frame(plaza,393,416,n+5,s-5);
  const bed=frame(plaza,422,457,n+5,s-5,.51,2);
  octagon(octagon(bed,439.5,mid,6,.8),439.5,mid,4,.33);
}
for(const [n,s] of [[452,497],[536,592],[632,655]]){
  const walk=pad(bx(420),bx(460),n,s);
  const garden=frame(walk,424,455,n+3,s-3,.49,2);
  if(n===536)frame(garden,435,444,547,582,.68,1);
}

// The long enclosure has a transverse court and two small southern beds.
pad(bx(411),bx(418),655,711);
pad(bx(456),bx(466),655,711);
const garden=pad(bx(411),bx(466),711,795);
const court=frame(garden,413,464,716,761,.66,2);
frame(court,416,460,727,750,.51,4);
for(const x of [418,458])for(const y of [719,753]){
  octagon(court,x,y+1.5,1.4,.39);
}
frame(garden,415,436,767,791,.48,2);
frame(garden,440,461,767,791,.48,2);

// The two ends of the cross avenue stop at the existing boulevard walks.
function lane(l,r,n,s){
  const road=pad(l,r,n,s,.42);
  for(const y of [n+1,s-2]){
    panel([[l+1,bz(y)],[r-1,bz(y)],[r-1,bz(y+1)],[l+1,bz(y+1)]],.76,road);
  }
}
lane(bx(110),bx(176),877,894);
lane(bx(234),-92,877,894);
let west=pad(bx(176),bx(234),854,912,.56);
for(const [r,tone] of [[28,.74],[26,.46],[23,.79],[22,.54],[16,.37],[15,.75],[9,.55],[4,.36],[3,.8]]){
  west=octagon(west,205,883,r,tone);
}
lane(92,bx(388),878,892);
lane(bx(489),bx(522),878,892);
const east=pad(bx(388),bx(489),872,915,.61);
frame(east,401,433,874,893,.49);
frame(east,441,473,874,893,.49);
frame(east,401,473,902,910,.54);

// Neutral ground between the traced fronts. Stop short of the oblique canal.
export const boulevardAprons=[
  // Continue both terminal sites through the lateral spaces at the arch.
  [bx(166),-92,975,1023],[92,bx(487),976,1023],
  [bx(212),-92,260,382],[bx(202),-92,382,670],
  [bx(190),-92,670,743],[bx(168),-92,743,798],[bx(153),-92,798,975],
  [92,bx(411),282,337],[92,bx(447),337,388],
  [92,bx(507),388,687],[92,bx(511),687,795],[92,bx(512),795,976]
].map(([l,r,n,s])=>({x:(l+r)/2,z:(bz(n)+bz(s))/2,w:r-l,d:bz(s)-bz(n)}));
export function boulevardFloor(x,z){
  const contains=p=>Math.abs(x-p.x)<=p.w/2+1e-6 && Math.abs(z-p.z)<=p.d/2+1e-6;
  if(boulevardPads.some(contains))return level;
  return boulevardAprons.some(contains)?.31:null;
}

export function buildBoulevardPaving({add,box}){
  for(const {x,z,w,d} of boulevardAprons)box(x,.155,z,w,.31,d,.39);
  const path=points=>points.map(([x,z])=>new THREE.Vector2(x,-z));
  for(const {points,holes,shade} of panels){
    const shape=new THREE.Shape(path(points));
    for(const hole of holes)shape.holes.push(new THREE.Path(path(hole)));
    add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),0,level,0,shade);
  }
}
