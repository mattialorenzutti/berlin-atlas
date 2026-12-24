import {eastLinks} from './square.js';
import {northConflict} from './north-plan.js';
import {wings,courts,circle,sidewalks} from './precincts.js';
import {HALL,AXIS_ANGLE,AXIS_LENGTH,ARCH_DISTANCE,RUNDER_PLATZ} from './alignment.js';
export * from './alignment.js';
const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);
const strips=new Map();
for(const footprint of [...wings,...courts,...sidewalks,...eastLinks,
  {x:0,z:0,w:315,d:315},{x:0,z:ARCH_DISTANCE,w:170,d:119},
  {x:0,z:AXIS_LENGTH,w:800,d:180}]){
  const {z,d}=footprint;
  for(let i=Math.floor((z-d/2)/100);i<=Math.floor((z+d/2)/100);i++){
    if(!strips.has(i))strips.set(i,[]);
    strips.get(i).push(footprint);
  }
}
export function conflicts(x,z,w,d){
  if(northConflict(x,z,w,d))return true;
  const dx=x-HALL.x,dz=z-HALL.z;
  const along=dx*sin+dz*cos,across=dx*cos-dz*sin;
  const a=(Math.abs(sin)*w+cos*d)/2,b=(cos*w+Math.abs(sin)*d)/2;
  if(along+a < -158 || along-a>AXIS_LENGTH+90 || Math.abs(across)>1250+b)return false;
  if(along+a>=0 && Math.abs(across)<=60+b)return true;
  if(Math.hypot(Math.max(0,Math.abs(across)-b),Math.max(0,Math.abs(along-RUNDER_PLATZ.z)-a))<=RUNDER_PLATZ.r)return true;
  if(Math.hypot(Math.max(0,Math.abs(across-circle.x)-b),Math.max(0,Math.abs(along-circle.z)-a))<=circle.r)return true;
  for(let i=Math.floor((along-a)/100);i<=Math.floor((along+a)/100);i++){
    const strip=strips.get(i);
    if(strip)for(const f of strip){
      if(Math.abs(across-f.x)<=f.w/2+b && Math.abs(along-f.z)<=f.d/2+a)return true;
    }
  }
  return false;
}
