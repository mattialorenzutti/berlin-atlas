// Local coordinates at the southern waterline. Negative z points to the station.
// Registration and sources are in docs/alignment.md.
import {HALL,AXIS_ORIGIN} from './alignment.js';
export const northShift={x:HALL.x-AXIS_ORIGIN.x,z:HALL.z-AXIS_ORIGIN.z};
export const basin={x:-1385+northShift.x,z:-636+northShift.z,angle:.51,width:400,length:1200};
const c=Math.cos(basin.angle),s=Math.sin(basin.angle);
export function northPoint(x,z){
  return {x:basin.x+c*x+s*z,z:basin.z-s*x+c*z};
}
export const northStation={x:0,z:-1351,w:380,d:82,h:39};
// The 1941 programme constrains the banks, not every individual parcel.
// Keep the established 400 x 1200 frame. The central eastern compound is
// set back from the edge, unlike the continuous western frontage.
export const headTowers=[-130,130].map(x=>({x,z:-1226,w:34,d:46,h:180}));
export const police={name:'Polizeipräsidium',x:-351,z:-185,w:158,d:320,h:29,bays:3};
export const townHall={name:'Rathaus',x:-351,z:-610,w:158,d:450,h:37,bays:4};
export const navy={name:'OKM',x:366,z:-590,w:148,d:320,h:34,bays:2};
export const northBlocks=[
  police,townHall,{name:'West · northern courts',x:-351,z:-1020,w:158,d:280,h:30,bays:3},
  {name:'East · southern court',x:392,z:-165,w:90,d:174,h:22,bays:1},
  navy,{name:'East · northern court',x:390,z:-1022,w:94,d:196,h:22,bays:1}
];
export const northWings=[];
for(const lot of northBlocks){
  const {x,z,w,d,h,bays}=lot;
  for(const side of [-1,1]){
    const waterfront=side===-Math.sign(x);
    northWings.push({x:x+side*(w-26)/2,z,w:26,d,h,customFace:waterfront?side:0});
  }
  for(let i=0;i<=bays;i++){
    northWings.push({x,z:z+(i/bays-.5)*(d-24),w:w-52,d:24,h:h-3});
  }
}
// 1938 straight cut. Cross sections run from each portal to the modern
// channel, as [world X, north bank Z, south bank Z] in metres. Illustrative
// contours, constrained by the palace garden and Reichstag extension.
export const reaches=[
  [[-1075,-66.5,-17.5],[-1064,-120,4],[-1045,-150,21],[-1012,-167,30],
   [-973,-164,27],[-936,-139,15],[-902,-84,3],[-880,-54,-1]],
  [[-1905,-135.5,-86.5],[-1920,-223,-87],[-1945,-282,-88],[-1983,-312,-90],
   [-2022,-308,-92],[-2050,-260,-94],[-2062,-213,-94],[-2078,-136,-37],[-2110,-77,-21]]
];
export const banks=sections=>[1,2].map(k=>sections.map(row=>[row[0],row[k]]));
export function waterOutline(sections){
  const [north,south]=banks(sections);
  return north.concat(south.reverse());
}
const centre=([x,n,s])=>[x,(n+s)/2];
const [east,west]=reaches;
export const river=[centre(east.at(-1)),centre(east[0]),centre(west[0]),centre(west.at(-1))];
export const district={left:-464,right:464,front:36,back:-1610};
// Replace the modern bend between the two daylight sections. Follow its
// curved banks with small local segments rather than clearing the whole area.
export const oldBend=[[-1050,-44],[-1120,-101],[-1154,-166],[-1164,-245],
  [-1199,-329],[-1316,-425],[-1438,-462],[-1557,-439],[-1634,-390],
  [-1693,-309],[-1759,-220],[-1826,-171],[-1929,-121]];
export function mayNorthConflict(x,z,w,d){
  return !(z-d/2>50 || z+d/2< -2300+northShift.z || x+w/2< -2820 || x-w/2> -800);
}
export function northConflict(x,z,w,d){
  if(!mayNorthConflict(x,z,w,d))return false;
  const dx=x-basin.x,dz=z-basin.z,u=c*dx-s*dz,v=s*dx+c*dz;
  const a=(c*w+s*d)/2,b=(s*w+c*d)/2;
  if(u+a>=district.left && u-a<=district.right && v+b>=district.back && v-b<=district.front)return true;
  if(u+a>=-910 && u-a<=district.left && v+b>=-1170 && v-b<=-32)return true;
  // Quays joining the southern end to the rear of the hall.
  if(x+w/2>=-1650+northShift.x && x-w/2<=-1200+northShift.x && z+d/2>=-760+northShift.z && z-d/2<=-390+northShift.z)return true;
  // Clip each bank segment to the building's X range before testing Z.
  // Do not remove modern blocks on the dry side of a tapered quay.
  const half=w/2+5,depth=d/2+5;
  for(const reach of reaches)for(let i=1;i<reach.length;i++){
    const [x0,n0,s0]=reach[i-1],[x1,n1,s1]=reach[i];
    const lo=Math.max(x-half,Math.min(x0,x1)),hi=Math.min(x+half,Math.max(x0,x1));
    if(lo>hi)continue;
    const a=(lo-x0)/(x1-x0),b=(hi-x0)/(x1-x0);
    if(z+depth>=n0+Math.min(a*(n1-n0),b*(n1-n0)) &&
       z-depth<=s0+Math.max(a*(s1-s0),b*(s1-s0)))return true;
  }
  return false;
}
