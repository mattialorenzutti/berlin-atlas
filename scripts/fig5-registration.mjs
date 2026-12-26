// Coordinates in the embedded 498 × 1299 raster, origin at top left.
// The printed 1:4000 refers to the historical sheet, not the journal page.
import {AXIS_ORIGIN,HALL_Z,AXIS_ANGLE,RUNDER_PLATZ,crossingAt} from '../src/alignment.js';
import {places} from '../src/landmarks.js';
import {palaceFront,palaceBlocks} from '../src/palace.js';
import {square} from '../src/square.js';

const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
export function local([x,z]){
  const dx=x-AXIS_ORIGIN.x,dz=z-AXIS_ORIGIN.z;
  return [dx*c-dz*s,dx*s+dz*c];
}
export const markers={
  hall:{px:[242,417],m:[0,HALL_Z],name:'Große Halle'},
  reich:{px:[276,458],m:local([places.reichstag.x,places.reichstag.z]),name:'Reichstag'},
  round:{px:[242,619.5],m:[RUNDER_PLATZ.x,RUNDER_PLATZ.z],name:'Runder Platz'},
  crossing:{px:[242,495],m:[0,crossingAt(0)],name:'Incrocio est–ovest'}
};

// Uniform scale and rotation only. Return both directions for the SVG
// overlay and for independent measurements on the source.
export function register(key){
  const {px:[u,v],m:[x,z]}=markers[key];
  const {px:[u1,v1],m:[x1,z1]}=markers.round;
  const du=u1-u,dv=v1-v,dx=x1-x,dz=z1-z;
  const a=(du*dx+dv*dz)/(du*du+dv*dv);
  const b=(du*dz-dv*dx)/(du*du+dv*dv);
  const k=a*a+b*b;
  const metres=([i,j])=>[x+a*(i-u)-b*(j-v),z+b*(i-u)+a*(j-v)];
  const pixels=([i,j])=>[u+((i-x)*a+(j-z)*b)/k,v+((j-z)*a-(i-x)*b)/k];
  const error=({px,m})=>Math.hypot(...metres(px).map((n,i)=>n-m[i]));
  const rear=Math.min(...palaceBlocks.map(r=>r.x-r.w/2));
  const offsets={
    front:metres([213,458])[0]-palaceFront,
    rear:metres([198,458])[0]-rear,
    south:metres([242,478])[1]-(square.z+square.d/2)
  };
  const check=key==='hall'?markers.reich:markers.hall;
  return {metres,pixels,scale:Math.sqrt(k),matrix:[a/k,-b/k,b/k,a/k,...pixels([0,0])],
    offsets,check:check.name,residual:error(check),crossing:error(markers.crossing)};
}
