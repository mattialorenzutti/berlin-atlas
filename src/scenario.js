// Coordinates are local EPSG:25833 metres; approximate digitization, NOT a surveyed historical model.
export const HALL={x:-1370,z:-198};
export const SOUTH={x:-1884,z:4831};
export const ARCH={x:-1761,z:3599};
export const AXIS_LENGTH=Math.hypot(SOUTH.x-HALL.x,SOUTH.z-HALL.z);
export const AXIS_ANGLE=Math.atan2(SOUTH.x-HALL.x,SOUTH.z-HALL.z);
export function pointOnAxis(distance,offset=0){const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);return{x:HALL.x+distance*sin+offset*cos,z:HALL.z+distance*cos-offset*sin};}
export function conflicts(x,z,w,d){const s=Math.sin(AXIS_ANGLE),c=Math.cos(AXIS_ANGLE),dx=x-HALL.x,dz=z-HALL.z;
 const along=dx*s+dz*c, across=dx*c-dz*s, a=Math.abs(s)*w/2+Math.abs(c)*d/2, b=Math.abs(c)*w/2+Math.abs(s)*d/2;
 if(along+a>=-158 && along-a<=AXIS_LENGTH+150 && Math.abs(across)<=60+b)return true;
 // Monument precincts: deliberately approximate rectangles.
 return [[0,158,158],[3820,85,60],[AXIS_LENGTH,400,90]].some(([p,halfW,halfD])=>Math.abs(along-p)<=halfD+a && Math.abs(across)<=halfW+b);
}
