// Approximate registration in local EPSG:25833 metres. See docs/alignment.md.
export const HALL={x:-1445,z:-235};
export const ARCH={x:-1635,z:3920};
export const ARCH_DISTANCE=Math.hypot(ARCH.x-HALL.x,ARCH.z-HALL.z);
export const AXIS_ANGLE=Math.atan2(ARCH.x-HALL.x,ARCH.z-HALL.z);
const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);
export function pointOnAxis(distance,offset=0){
  return {x:HALL.x+distance*sin+offset*cos,z:HALL.z+distance*cos-offset*sin};
}
// The 1941 forecourt runs between the arch and the station façades.
export const AXIS_LENGTH=ARCH_DISTANCE+119/2+800+180/2;
export const SOUTH=pointOnAxis(AXIS_LENGTH);
export const RUNDER_PLATZ={x:0,z:1530,r:105};

// Piecewise interpolation along the supplied north-right sketch.
// Its off-axis western plaza is separate from Runder Platz.
export function stationAt(pixel){
  if(pixel<294)return AXIS_LENGTH+(pixel-139)*(ARCH_DISTANCE-AXIS_LENGTH)/155;
  return ARCH_DISTANCE+(pixel-294)*(RUNDER_PLATZ.z-ARCH_DISTANCE)/381;
}

// Street centre line west of the gate, from the two OSM carriageways.
export const gate={x:-1082.15,z:301.3};
export const streetSlope=-.082;
export const streetZ=x=>gate.z+streetSlope*(x-gate.x);
export function crossingAt(offset){
  const p=pointOnAxis(0,offset);
  return (streetZ(p.x)-p.z)/(cos-streetSlope*sin);
}
