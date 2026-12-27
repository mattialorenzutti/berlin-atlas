import {ARCH_DISTANCE,AXIS_LENGTH} from './alignment.js';

const front=AXIS_LENGTH-90;
// Registration of the north-up February 1942 study crop in avenue metres.
export function districtPoint(px,py){
  return {x:(px-369)*2.8,z:ARCH_DISTANCE+(py-88)*(front-ARCH_DISTANCE)/289};
}

export function districtRect(left,top,right,bottom){
  const a=districtPoint(left,top),b=districtPoint(right,bottom);
  return {x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:b.x-a.x,d:b.z-a.z};
}

function pad(minX,minZ,maxX,maxZ){
  return {x:(minX+maxX)/2,z:(minZ+maxZ)/2,w:maxX-minX,d:maxZ-minZ};
}
const x=p=>districtPoint(p,88).x,z=p=>districtPoint(369,p).z;
// Follow the plan's outer streets and the step in front of the railway.
// Keep the 316 m square slab and its existing side strips separate.
export const districtPads=[
  pad(x(166),front-800,-168,z(156)),
  pad(x(5),z(156),-168,z(165)),
  pad(x(72),z(165),-168,z(195)),
  pad(x(58),z(195),-168,z(222)),
  pad(x(5),z(222),-168,z(253)),
  pad(x(5),z(253),-168,z(311)),
  pad(x(5),z(311),x(268),z(319)),
  pad(x(120),z(319),x(268),z(400)),
  pad(x(268),z(311),-168,front),
  pad(x(268),front,x(277),z(400)),
  pad(203,front-800,x(604),z(144)),
  pad(203,z(144),x(595),front),
  pad(x(450),front,x(595),z(404))
];
