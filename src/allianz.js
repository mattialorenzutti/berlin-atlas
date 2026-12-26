import * as THREE from 'three';
import {crescentMass,crescentWings} from './crescent-wings.js';
import {RUNDER_PLATZ} from './alignment.js';

// Develop the elevation along the east crescent. +u runs south, +v
// projects towards the fountain. All dimensions other than the plan
// registration are estimates, including the 8 m arcade of the early scheme.
export function buildAllianz({outer,holes,h,arcade},add){
  const {radius,span,pitch,segments,depth,pier,bays}=arcade;
  const centre=RUNDER_PLATZ.z,arcadeTop=8;
  const back=outer.map(([x,z],i)=>i>segments?[x,z]:
    [x*(1+depth/radius),centre+(z-centre)*(1+depth/radius)]);
  crescentMass({outer,holes,h},back,add);
  crescentWings({outer,holes,h},back,add,false);

  // Project the actual vertices, including each archivolt and its reveals.
  // Subdivide long ledges so they follow the arc instead of its chord.
  function bend(g,u,y,v,tone){
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const a=(u+p.getX(j))/radius,r=radius-v-p.getZ(j);
      p.setXYZ(j,r*Math.cos(a),y+p.getY(j),r*Math.sin(a));
    }
    g.computeVertexNormals();
    add(g,0,0,centre,tone);
  }
  function box(u,y,v,w,height,d,tone=1){
    bend(new THREE.BoxGeometry(w,height,d,Math.ceil(w/(pitch/2))),u,y,v,tone);
  }
  function opening(u,w,y,height,v){
    box(u,y,v+.075,w,height,.18,.12);
    for(const s of [-1,1]){
      box(u+s*(w/2+.12),y,v+.2,.24,height+.16,.44,1.12);
      box(u,y+s*(height/2+.08),v+.2,w+.68,.22,.55,1.15);
    }
    box(u,y,v+.19,.08,height,.1,.62);
    if(height>4)box(u,y+.54,v+.19,w,.12,.11,.73);
  }
  // The wider stone breaks flank the three balcony bays.
  for(const sign of [-1,1]){
    box(sign*1.75*pitch,4,-pier/2,.5*pitch,8,pier);
    box(sign*(span-pitch/4),4,-pier/2,pitch/2,8,pier);
    box(sign*(span-.25),4,-depth/2,.5,8,depth);
    box(sign*1.75*pitch,16,.16,1.1,16,.6,1.11);
    box(sign*1.75*pitch,8.35,1,.89,1.3,2.48,1.18);
  }
  for(const i of bays){
    const u=i*pitch,r=1.55,spring=5.18;
    const arch=new THREE.Shape();
    arch.moveTo(-pitch/2,0);
    arch.lineTo(-r,0);
    arch.absarc(0,spring,r,Math.PI,0,true);
    arch.lineTo(r,0);
    arch.lineTo(pitch/2,0);
    arch.lineTo(pitch/2,arcadeTop);
    arch.lineTo(-pitch/2,arcadeTop);
    arch.closePath();
    bend(new THREE.ExtrudeGeometry(arch,{depth:pier,curveSegments:9,bevelEnabled:false}),u,0,-pier,1.04);
    bend(new THREE.TorusGeometry(r+.07,.09,5,18,Math.PI),u,spring,.03,1.18);
    for(const s of [-1,1]){
      const x=u+s*(pitch/2+r)/2;
      box(x,.45,-pier/2,.72,.9,pier+.19,.84);
      box(x,spring,-pier/2,.69,.28,pier+.16,1.18);
    }
    opening(u,2.6,3.2,5.7,-depth);
    opening(u,2.32,13.92,8.1,0);
    if(Math.abs(i)>1)opening(u,1.76,20.32,2.58,0);
    else box(u,18.46,.29,3.26,.44,.83,1.25);
  }
  for(let i=-24;i<=24;i++){
    box(i*2,24.64,.18,.92,1.58,.48,1.16);
    box(i*2,29.15,.14,.74,2.1,.42,1.09);
  }
  for(const [y,height,d,t] of [[7.56,.41,.32,1.05],[8.37,.63,.78,1.19],
    [9.05,.23,.34,1.08],[22.9,.32,.42,1.12],[25.67,.43,.69,1.08],
    [26.32,.84,1.09,1.22],[27.12,.38,.65,1.09],[30.54,.48,.51,1.14]]){
    box(0,y,d/2-.04,span*2,height,d,t);
  }
  // Projecting central loggia and its stone balustrade.
  box(0,8.57,1,4*pitch,.87,2.46,1.15);
  box(0,10.08,2.1,4*pitch,.23,.42,1.17);
  for(let i=-12;i<=12;i++)box(i*.7,9.52,2.1,.25,1.1,.28,1.06);
  for(const s of [-1,1])box(s*2*pitch,9.55,1.16,.32,1.21,2.08,1.12);
  box(0,30,.23,4*pitch,3.6,.63);
  box(0,31.77,.37,4*pitch+.65,.46,1.08,1.19);
}
