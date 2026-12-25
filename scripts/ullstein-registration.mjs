// Pixel coordinates refer to the supplied 1404 × 1178 screenshot, including
// the page margins. Map points are expressed in the Great Hall frame.
import {local} from './fig5-registration.mjs';
import {gate,crossingAt,RUNDER_PLATZ} from '../src/alignment.js';

export const controls=[
  {name:'Großer Stern',px:[107,234.5],m:local([-2958.7,454.6])},
  {name:'Porta di Brandeburgo',px:[850,131],m:local([gate.x,gate.z])},
  {name:'Leipziger Platz',px:[882,422],m:local([-1049.5,1040.6])}
];
export const checks=[
  {name:'Konzerthaus',px:[1239,236],m:local([-128.5,621.9])},
  {name:'Incrocio',px:[697,150],m:[0,crossingAt(0)]},
  {name:'Runder Platz',px:[697,540],m:[0,RUNDER_PLATZ.z]},
  {name:'Mehringplatz',px:[1265,890],m:local([-170.8,2246.8])}
];

// Least squares fit of a single similarity. No local rubber sheeting.
export function fit(points=controls){
  const mean=(key,k)=>points.reduce((t,p)=>t+p[key][k],0)/points.length;
  const u=mean('px',0),v=mean('px',1),x=mean('m',0),z=mean('m',1);
  let dot=0,cross=0,norm=0;
  for(const {px:[i,j],m:[X,Z]} of points){
    dot+=(i-u)*(X-x)+(j-v)*(Z-z);
    cross+=(i-u)*(Z-z)-(j-v)*(X-x);
    norm+=(i-u)**2+(j-v)**2;
  }
  if(!norm)throw Error('Distinct control points required');
  const a=dot/norm,b=cross/norm,k=a*a+b*b;
  const metres=([i,j])=>[x+a*(i-u)-b*(j-v),z+b*(i-u)+a*(j-v)];
  const pixels=([X,Z])=>[u+(a*(X-x)+b*(Z-z))/k,v+(a*(Z-z)-b*(X-x))/k];
  const residual=({px,m})=>Math.hypot(...metres(px).map((val,i)=>val-m[i]));
  return {scale:Math.sqrt(k),metres,pixels,residual,matrix:[a/k,-b/k,b/k,a/k,...pixels([0,0])]};
}
