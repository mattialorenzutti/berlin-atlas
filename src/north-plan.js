// Local coordinates at the southern waterline. Negative z points to the station.
// Registration and sources are in docs/alignment.md.
export const basin={x:-1385,z:-636,angle:.51,width:400,length:1200};
const c=Math.cos(basin.angle),s=Math.sin(basin.angle);
export function northPoint(x,z){
  return {x:basin.x+c*x+s*z,z:basin.z-s*x+c*z};
}
export const northStation={x:0,z:-1351,w:608,d:82,h:38};
export const northBlocks=[
  {name:'Naval administration',x:-351,z:-185,w:158,d:320,h:29,bays:3},
  {name:'Rathaus',x:-351,z:-610,w:158,d:450,h:37,bays:4},
  {name:'Police headquarters',x:-351,z:-1020,w:158,d:280,h:30,bays:3},
  {name:'Academy south',x:345,z:-180,w:146,d:290,h:28,bays:3},
  {name:'Academy central court',x:351,z:-590,w:158,d:454,h:34,bays:3},
  {name:'Academy north',x:345,z:-1016,w:146,d:312,h:28,bays:3}
];
export const northWings=[northStation];
for(const {x,z,w,d,h,bays} of northBlocks){
  for(const side of [-1,1])northWings.push({x:x+side*(w-26)/2,z,w:26,d,h});
  for(let i=0;i<=bays;i++){
    northWings.push({x,z:z+(i/bays-.5)*(d-24),w:w-52,d:24,h:h-3});
  }
}
// Section beneath the forecourt is shown with a dashed surface trace.
export const river=[[-996,-27],[-1075,-54],[-1330,-55],[-1610,-58],[-1840,-91],[-1929,-121]];
export const district={left:-464,right:464,front:36,back:-1610};
// Replace the modern bend between the two daylight sections. Follow its
// curved banks with small local segments rather than clearing the whole area.
export const oldBend=[[-1050,-44],[-1120,-101],[-1154,-166],[-1164,-245],
  [-1199,-329],[-1316,-425],[-1438,-462],[-1557,-439],[-1634,-390],
  [-1693,-309],[-1759,-220],[-1826,-171],[-1929,-121]];
export function northConflict(x,z,w,d){
  if(z-d/2>30 || z+d/2< -2300 || x+w/2< -2700 || x-w/2> -800)return false;
  const dx=x-basin.x,dz=z-basin.z,u=c*dx-s*dz,v=s*dx+c*dz;
  const a=(c*w+s*d)/2,b=(s*w+c*d)/2;
  if(u+a>=district.left && u-a<=district.right && v+b>=district.back && v-b<=district.front)return true;
  // Quays joining the southern end to the rear of the hall.
  if(x+w/2>=-1650 && x-w/2<=-1200 && z+d/2>=-760 && z-d/2<=-390)return true;
  for(const i of [0,river.length-2]){
    const [east,ez]=river[i],[west,wz]=river[i+1];
    if(x+w/2>=west && x-w/2<=east && z+d/2>=wz-28 && z-d/2<=ez+28)return true;
  }
  return false;
}
