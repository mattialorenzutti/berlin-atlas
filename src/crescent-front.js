import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Finish the elevations in developed coordinates before mapping them to
// opposing sides of the plaza. Group by tone before passing them to the
// precinct mesh so small masonry courses and glazing share its draw call.
export function crescentFront(radius,pitch,centre,side,add){
  const batches=new Map();
  function bend(geometry,u,y,v,tone){
    const {position,normal}=geometry.attributes;
    for(let i=0;i<position.count;i++){
      const angle=(u+position.getX(i))/radius;
      const c=Math.cos(angle),s=Math.sin(angle);
      const r=radius-v-position.getZ(i);
      position.setXYZ(i,side*r*c,y+position.getY(i),side*r*s);
      const x=normal.getX(i),z=normal.getZ(i),ny=normal.getY(i);
      // Correct the tangential component for the developed surface's
      // changing radius, including reveals behind the arcade.
      const tangent=x*radius/r;
      const length=Math.hypot(tangent,ny,z);
      normal.setXYZ(i,side*(-tangent*s-z*c)/length,ny/length,side*(tangent*c-z*s)/length);
    }
    if(!batches.has(tone))batches.set(tone,[]);
    batches.get(tone).push(geometry.index?geometry.toNonIndexed():geometry);
  }
  function box(u,y,v,width,height,depth,tone=1){
    bend(new THREE.BoxGeometry(width,height,depth,Math.ceil(width/(pitch*.5))),u,y,v,tone);
  }
  function face(u,y,v,width,height,tone){
    bend(new THREE.PlaneGeometry(width,height,Math.ceil(width/(pitch*.5))),u,y,v,tone);
  }
  function glazing(u,y,v,width,height){
    // Fine bars stand forward of the larger mullion, with the upper rail
    // picking up the glazing subdivisions on the tall windows.
    face(u,y-height*.2,v,width,.055,.43);
    face(u,y+height*.31,v,width,.07,.68);
    for(const sign of [-1,1]){
      face(u+sign*width*.26,y+height*.055,v+.002,.045,height*.44,.51);
    }
  }
  function arcadeJoints(u,radius,spring,halfBay){
    // Dark joints separate the radial voussoirs and masonry courses.
    // The joints are surface relief and stay outside the clear arch.
    const inner=radius+.26,outer=radius+.51;
    for(let i=0;i<=8;i++){
      const angle=i*Math.PI/8,mid=(inner+outer)/2;
      const joint=new THREE.PlaneGeometry(outer-inner,.027).rotateZ(angle);
      bend(joint,u+mid*Math.cos(angle),spring+mid*Math.sin(angle),.023,.55);
    }
    const width=halfBay-radius-.08;
    for(const sign of [-1,1]){
      for(const y of [1.47,2.46,3.45,4.44]){
        face(u+sign*(halfBay-width/2),y,.022,width,.034,.64);
      }
    }
  }
  function flush(){
    for(const [tone,parts] of batches){
      const geometry=mergeGeometries(parts);
      add(geometry,0,0,centre,tone);
    }
  }
  return {bend,box,face,glazing,arcadeJoints,flush};
}
