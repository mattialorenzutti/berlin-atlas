import {districtPads} from './south-district-pads.js';
import {stationMargins} from './south-square-plan.js';
import {stationFront,stationSite} from './sued-plan.js';
import {sideStreets} from './boulevard-public-realm.js';
import {riverMargins} from './river-gardens.js';
import {boulevardConflict} from './boulevard-plan.js';
import {boulevardAprons,boulevardPads} from './boulevard-paving.js';
import {runderConflict} from './runder-plan.js';
import {surfaces} from './tiergarten-plan.js';
import {hallOutlines,forecourt,eastLinks,eastPassage} from './square.js';
import {mayNorthConflict,northConflict} from './north-plan.js';
import {wings,courts,circle,sidewalks} from './precincts.js';
import {HALL_Z,AXIS_ORIGIN,AXIS_ANGLE,AXIS_LENGTH,ARCH_DISTANCE,RUNDER_PLATZ,crossingAt} from './alignment.js';
export * from './alignment.js';
const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);
const strips=new Map();
// Small segments bound the oblique lanes and paths without removing trees
// from the entire rectangle between their endpoints.
const links=[
  {x:276,z:184,w:94,d:22}, // northern forecourt and passage to Wallot
  {x:-370.5,z:1384,w:149,d:372}, // garden court
  {x:-497,z:460,w:274,d:34}, // west return
  {x:240,z:1035,w:180,d:110} // southeast park margin
];
for(const {kind,points} of surfaces){
  if(kind!=='street' && kind!=='path')continue;
  for(let i=0;i<points.length/2-1;i++){
    const a=points[i],b=points[i+1],c=points.at(-1-i),d=points.at(-2-i);
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/10);
    for(let j=0;j<n;j++){
      const mid=(j+.5)/n;
      const centre=k=>((a[k]+c[k])*(1-mid)+(b[k]+d[k])*mid)/2;
      const extent=k=>Math.max(Math.abs(a[k]-c[k]),Math.abs(b[k]-d[k]))+Math.abs(b[k]-a[k])/n+3;
      links.push({x:centre(0),z:centre(1),w:extent(0),d:extent(1)});
    }
  }
}
for(const footprint of [...riverMargins,forecourt,...links,...sideStreets,...boulevardPads,...boulevardAprons,...wings,...courts,...sidewalks,...eastLinks,...eastPassage,
  // Basin portico and gallery landings, including their stair flights.
  {x:0,z:HALL_Z-183,w:130,d:54},
  ...[-1,1].flatMap(sign=>[
    {x:193*sign,z:HALL_Z+130,w:76,d:56},{x:237.5*sign,z:HALL_Z,w:13,d:136}
  ]),
  ...hallOutlines,{x:0,z:ARCH_DISTANCE,w:170,d:119},
  ...districtPads,...stationMargins,...stationSite]){
  const {z,d}=footprint;
  for(let i=Math.floor((z-d/2)/100);i<=Math.floor((z+d/2)/100);i++){
    if(!strips.has(i))strips.set(i,[]);
    strips.get(i).push(footprint);
  }
}
// Only applied to LoD2 records that would be removed in the 1942 plan.
// Use the same projected centre for the streaming and overview batches.
export function potsdamerRecord(x,z){
  const dx=x-AXIS_ORIGIN.x,dz=z-AXIS_ORIGIN.z;
  const u=dx*cos-dz*sin,v=dx*sin+dz*cos;
  return u<345 && ((v>980 && v<1290 && u>43) || (v>=1290 && v<1465 && u>105));
}

function withinAxisDistrict(along,across,a,b){
  return !(along+a < HALL_Z-210 || along-a>stationFront+634 || Math.abs(across)>1250+b);
}

// Projection is linear, so the projection of a containing box also contains
// every projected building footprint within it.
export function mayConflict(x,z,w,d){
  if(mayNorthConflict(x,z,w,d))return true;
  const dx=x-AXIS_ORIGIN.x,dz=z-AXIS_ORIGIN.z;
  return withinAxisDistrict(dx*sin+dz*cos,dx*cos-dz*sin,
    (Math.abs(sin)*w+cos*d)/2,(cos*w+Math.abs(sin)*d)/2);
}

export function conflicts(x,z,w,d){
  if(northConflict(x,z,w,d))return true;
  const dx=x-AXIS_ORIGIN.x,dz=z-AXIS_ORIGIN.z;
  const along=dx*sin+dz*cos,across=dx*cos-dz*sin;
  const a=(Math.abs(sin)*w+cos*d)/2,b=(cos*w+Math.abs(sin)*d)/2;
  if(!withinAxisDistrict(along,across,a,b))return false;
  if(along+a>=0 && along-a<=stationFront && Math.abs(across)<=60+b)return true;
  if(runderConflict(across,along,b,a)||boulevardConflict(across,along,b,a))return true;
  if(along+a>=477 && along-a<=490 && across+b>=-360 && across-b<=308)return true;
  if(along+a>=493 && along-a<=640 && across+b>=-360 && across-b<=304){
    const offset=Math.abs(along-crossingAt(across));
    if(Math.abs(offset-20)<=4+a+.13*b)return true;
  }
  if(along+a>=490 && along-a<=524 && Math.abs(across)<=252+b)return true;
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
