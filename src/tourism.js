import * as THREE from 'three';
import {crescentMass,crescentWings} from './crescent-wings.js';
import {RUNDER_PLATZ} from './alignment.js';

// The plate crops the ends of the concave front. Estimate 21 full bays
// between the two plain returns using the photographed model.
const radius=RUNDER_PLATZ.r+5,span=radius*26*Math.PI/180;
const pitch=span*2/23,depth=5,opening=1.59;
export const tourismSegments=46;
export function tourismPassage(x,z,w,d){
  const distance=Math.hypot(x,z-RUNDER_PLATZ.z);
  const u=radius*Math.atan2(z-RUNDER_PLATZ.z,-x);
  const margin=Math.hypot(w,d);
  if(distance+margin>=radius+depth-.35 || Math.abs(u)+margin>=pitch*10.5)return false;
  return distance-margin>radius+1.32 || Math.abs(u-pitch*Math.round(u/pitch))+margin<opening-.13;
}

export function buildTourism({outer,holes,h},add){
  const centre=RUNDER_PLATZ.z;
  const back=outer.map(([x,z])=>{
    if(Math.abs(Math.hypot(x,z-centre)-radius)>.01)return [x,z];
    return [x*(1+depth/radius),centre+(z-centre)*(1+depth/radius)];
  });
  crescentMass({outer,holes,h},back,add);
  crescentWings({outer,holes,h},back,add,true);
  // +u points north. Rotate the local surface normals with the arc.
  function bend(g,u,y,v,tone){
    const {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){
      const a=(u+p.getX(i))/radius,c=Math.cos(a),s=Math.sin(a),r=radius-v-p.getZ(i);
      p.setXYZ(i,-r*c,p.getY(i)+y,-r*s);
      const x=n.getX(i),z=n.getZ(i);
      n.setXYZ(i,x*s+z*c,n.getY(i),-x*c+z*s);
    }
    add(g,0,0,centre,tone);
  }
  const box=(u,y,v,w,b,d,t=1)=>bend(new THREE.BoxGeometry(w,b,d,Math.ceil(w/(pitch*.5))),u,y,v,t);
  function window(u,y,w,b,v=0){
    box(u,y,v+.07,w,b,.18,.105);
    for(const s of [-1,1]){
      box(u+s*(w/2+.08),y,v+.19,.16,b+.28,.38,1.15);
      box(u,y+s*(b/2+.09),v+.21,w+.54,.2,.48,1.18);
    }
    box(u,y,v+.2,.07,b,.13,.55);
  }
  const arch=new THREE.Shape();
  arch.moveTo(-pitch/2,0);
  arch.lineTo(-opening,0);
  arch.absarc(0,5.05,opening,Math.PI,0,true);
  arch.lineTo(opening,0);
  arch.lineTo(pitch/2,0);
  arch.lineTo(pitch/2,8);
  arch.lineTo(-pitch/2,8);
  arch.closePath();
  for(let i=-10;i<=10;i++){
    const u=i*pitch;
    bend(new THREE.ExtrudeGeometry(arch,{depth:1.24,bevelEnabled:false,curveSegments:8}),u,0,-1.24,1.05);
    bend(new THREE.TorusGeometry(opening+.14,.17,5,18,Math.PI),u,5.05,.02,1.13);
    for(const sign of [-1,1]){
      const x=u+sign*(pitch/2+opening)/2;
      box(x,.72,-.6,.6,1.44,1.52,.87);
      box(x,5,-.6,.66,.35,1.61,1.15);
    }
    window(u,3.18,2.6,5.6,-depth);
    window(u,14,2.35,7.66);
    window(u,21.24,1.87,2.42);
    box(u,18.15,.36,3.12,.24,.83,1.13);
  }
  for(const s of [-1,1])box(s*11*pitch,4,-depth/2,pitch,8,depth);
  for(let i=-22;i<=22;i++)window(i*pitch/2,25.73,1.31,1.85);
  for(const [y,b,d] of [[7.55,.46,.38],[8.48,.84,.88],[9.11,.24,.57],[23.9,.46,.61],
    [27.42,.42,.72],[28.15,.56,1.05],[28.61,.26,1.35],[31.65,.56,.38]]){
    box(0,y,d/2-.03,span*2,b,d,1.15);
  }
  // The plan shows a semicircular auditorium at the centre of the rear wing.
  for(const [y,r,b,t] of [[32.65,17,1.3,1],[33.45,17.45,.32,1.18],[33.89,15,.6,.76]]){
    add(new THREE.CylinderGeometry(r,r,b,64),-143,y,centre,t);
  }
  // Standing seams and a low perimeter flashing on the auditorium roof.
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    add(new THREE.BoxGeometry(.085,.11,13.5).rotateY(a),
      -143+7.7*Math.sin(a),34.22,centre+7.7*Math.cos(a),.58);
  }
  add(new THREE.CylinderGeometry(1.12,1.32,.16,32),-143,34.25,centre,.64);
  add(new THREE.TorusGeometry(14.8,.12,6,64).rotateX(Math.PI/2),-143,34.2,centre,.57);
}
