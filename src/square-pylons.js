import * as THREE from 'three';
import {carvedFrieze,archivolt} from './pylon-carving.js';
import {pylonStatue} from './pylon-sculpture.js';

// Late design, Sommer §4.2, figures 78–81 and 87–90. Local units in metres.
// A positive setback goes into either building. Keep the avenue clear at grade.
export function entrancePylon({box,add,addMetal},side,entrance){
  const axis=440;
  const x=setback=>side*(entrance+setback);
  const slab=(offset,y,setback,w,h,d,tone=1)=>box(x(setback),y,axis+offset,d,h,w,tone);
  function statue(kind,sign,u,y,v){
    pylonStatue(kind,sign*side,(geometry,color)=>{
      geometry.rotateY(-side*Math.PI/2);
      if(addMetal)addMetal(geometry.translate(x(v),y,axis+u),color);
      else add(geometry,x(v),y,axis+u,.26);
    });
  }
  const relief=(shape,u,y,back,d,tone)=>{
    const g=new THREE.ExtrudeGeometry(shape,{depth:d,curveSegments:12,bevelEnabled:false});
    add(g.rotateY(-side*Math.PI/2),x(back),y,axis+u,tone);
  };
  // The high wall is continuous behind the blind arches. Keep a lightwell
  // open to the sky between the arrival rooms and the long office wing.
  const band=(y,h,out,tone)=>{
    const front=10-out,back=42+out;
    slab(0,y,(front+23)/2,74+2*out,h,23-front,tone);
    slab(0,y,(35+back)/2,74+2*out,h,back-35,tone);
    for(const s of [-1,1])slab(s*(27+out/2),y,29,20+out,h,12,tone);
  };
  band(25,50,0,1);
  band(50.5,1,1.1,1.12);
  band(51.4,.8,.3,.9);
  band(50.08,.18,1.12,1.17);
  slab(0,.65,29,34,1.3,12,.56);
  for(const s of [-1,1]){
    // Projecting corner masses and the paired giant pilasters framing the portal.
    slab(s*30.5,20,5,13,40,10);
    for(const y of [1.05,1.99,2.93,3.87,4.81]){
      slab(s*30.5,y,.01,13,.86,.68,.92);
    }
    slab(s*30.5,5.3,-.04,13,.32,.9,1.14);
    for(const u of [25.3,35.65]){
      slab(s*u,20,.3,2.4,36,1.5,1.12);
      slab(s*u,2.25,.4,2.8,2.3,1.8,1.07);
      slab(s*u,37.3,.12,3,1.8,2.3,1.17);
    }
    // Side elevations facing the plaza and the avenue. Rusticated base
    // beneath the two main floors, narrow paired pilasters and attic.
    const end=(u,y,d,w,h,depth,tone)=>slab(s*(37+d),y,u,depth,h,w,tone);
    for(let i=0;i<5;i++)end(21,.96+i*.94,.15,42,.88,.42,.92);
    for(const y of [5.3,13.6,24.4,35.8])end(21,y,.42,42.7,.64,1.1,1.14);
    for(let i=-2;i<=2;i++){
      const u=21+i*7.4;
      for(const y of [9.2,18.9,29.6]){
        const h=y<10?5.5:7;
        end(u,y,.12,3.55,h,.4,.24);
        end(u,y,.38,.17,h,.2,.72);
        for(const sign of [-1,1])end(u+sign*1.88,y,.24,.31,h,.71,.92);
        end(u,y+1,.38,3.56,.17,.2,.72);
        end(u,y+h/2+.15,.29,4.07,.3,.79,1.12);
        end(u,y-h/2-.21,.43,4.4,.42,1,1.09);
      }
    }
    for(let i=0;i<6;i++){
      const u=2.5+i*7.4;
      for(const dx of [-.68,.68])end(u+dx,24.6,.66,.97,21.6,1.65,1.1);
      end(u,35.25,.86,3.15,.86,1.8,1.23);
    }
  }
  // Low stair and deeply recessed portico. Four paired uprights, with a
  // clear central doorway. The upper alcoves are independent of this rhythm.
  for(let i=0;i<10;i++){
    const riser=i*.4,top=.5+(i+1)*.18;
    slab(0,(.5+top)/2,(10+riser)/2,48,top-.5,10-riser,1.08);
    slab(0,top-.035,riser+.12,48,.07,.38,1.17);
  }
  for(const u of [-15,0,15]){
    slab(u,8.3,9.62,7,11.8,.82,.14);
    for(const du of [-3.7,3.7])slab(u+du,8.2,9.1,.54,12,1.6,1.08);
    slab(u,14.18,9,8.5,.58,1.88,1.13);
    slab(u,8.25,9.14,.22,11.85,.35,.57);
    slab(u,11.8,9.14,7,.22,.35,.57);
    // Closed double leaves below the transom. Larger panels remain legible
    // after the individual rails and the threshold disappear at a distance.
    for(const sign of [-1,1]){
      for(const [y,h] of [[4.55,2.1],[8.32,4.9]]){
        slab(u+sign*1.75,y,9.15,2.61,h,.17,.5);
        slab(u+sign*1.75,y,9.05,2.29,h-.32,.18,.24);
      }
    }
    slab(u,2.63,9.08,7.14,.16,.79,1.09);
  }
  for(const u of [-22.5,-7.5,7.5,22.5]){
    for(const off of [-1,1])slab(u+off,8.6,4.5,1.44,12.6,2.9,1.12);
    for(const y of [2.65,14.63])slab(u,y,4.5,4.18,.76,3.74,1.18);
    for(const y of [3.14,14.16])slab(u,y,4.5,3.92,.19,3.44,1.21);
    for(const off of [-1,1])for(const d of [-.62,.62]){
      slab(u+off+d,8.65,3.035,.135,10.82,.21,1.2);
    }
  }
  slab(0,16.6,6,48,3.4,8);
  for(const y of [15.35,18.29])slab(0,y,5.75,49,.65,9,1.17);
  add(carvedFrieze().rotateY(-side*Math.PI/2),x(2.002),16.83,axis,1.25);
  for(const y of [15.84,17.8])slab(0,y,1.89,46,.17,.51,1.14);
  for(let i=-8;i<8;i++){
    slab((i+.5)*3,16.83,1.88,.26,1.88,.48,1.1);
    for(const y of [16,17.65])slab((i+.5)*3,y,1.84,.49,.21,.59,1.2);
  }
  // Three round-headed recesses. Extruded spandrels give real returns
  // instead of dark rectangles painted over the stone.
  for(const u of [-15,0,15]){
    const r=u===0?6:3.6,h=u===0?11.4:10.3;
    const half=u===0?8:7;
    const shape=new THREE.Shape();
    shape.moveTo(-half,0);
    shape.lineTo(-r,0);
    shape.lineTo(-r,h);
    shape.absarc(0,h,r,Math.PI,0,true);
    shape.lineTo(r,0);
    shape.lineTo(half,0);
    shape.lineTo(half,20);
    shape.lineTo(-half,20);
    shape.closePath();
    relief(shape,u,18.5,10,5,1.02);
    slab(u,27.9,9.94,half*2,18.9,.16,.24);
    archivolt(r,(g,t)=>add(g.rotateY(-side*Math.PI/2),x(5.02),18.5+h,axis+u,t));
    for(const sign of [-1,1]){
      slab(u+sign*(r+.32),18.5+h/2,4.76,.64,h,.6,1.17);
      slab(u+sign*(r+.3),18.5+h,4.7,1.24,.54,1,1.22);
    }
  }
  for(const u of [-23,-8,8,23]){
    slab(u,28.3,4.18,2.14,19.6,2.84,1.12);
    for(const y of [19,37.8])slab(u,y,4.18,2.84,1,3.24,1.19);
    for(const y of [19.74,37.02])slab(u,y,4.18,2.55,.41,3.07,1.15);
    for(let i=-2;i<=2;i++)slab(u+i*.434,28.36,2.76,.098,16.81,.21,1.21);
  }
  // A framed door within the central blind arch leads onto the balcony.
  slab(0,24.6,9.76,7.2,10,.32,.09);
  for(const u of [-3.9,3.9])slab(u,24.6,9.51,.62,10.2,.82,1.08);
  slab(0,30,9.4,9,.67,1.1,1.14);
  for(const u of [-1.8,0,1.8])slab(u,24.6,9.5,.14,10,.32,.5);
  for(const y of [23,26.5])slab(0,y,9.5,7.2,.15,.32,.5);
  // Shallow balcony, blind balustrade and the two allegorical figure studies.
  slab(0,19.05,4,14.9,1.05,11,1.18);
  slab(0,20.38,-1,14.65,1.6,.8);
  slab(0,21.25,-1,15,.25,1.2,1.18);
  for(let i=-4;i<=4;i++){
    slab(i*1.49,20.4,-1.41,1.19,1,.13,.81);
    slab(i*1.49,20.4,-1.48,.77,.62,.12,.92);
  }
  for(const sign of [-1,1]){
    slab(sign*7,20.38,2.6,.78,1.6,7.2);
    const u=sign*15;
    slab(u,19.13,4.2,5,1.2,5,1.17);
    statue('figure',sign,u,19.73,4.25);
  }
  // Attic screen with doubled piers over continuous masonry. Retain the
  // established roofline and crown both end returns with seated lions.
  slab(0,44.9,6.4,74,13.2,7.2,.72);
  for(const [y,h,lip,t] of [[38.6,.74,.9,1.09],[39.82,1.7,.5,1],[41.2,1.1,1.84,1.18],[42,.62,2.16,1.2],[50.3,1.4,1,1.1],[51.4,.8,1.8,1.17]]){
    slab(0,y,(10-lip)/2,74+lip*2,h,10+lip,t);
  }
  for(let i=-24;i<=24;i++)slab(i*1.5,40.56,-.57,.82,.65,.95,1.14);
  for(let i=-7;i<=7;i++){
    for(const off of [-.79,.79]){
      const u=i*4.9+off;
      slab(u,46,1.77,1.16,7.8,2.3,1.15);
      slab(u,46,.58,.7,6.44,.15,1.02);
    }
    for(const y of [42.22,49.8])slab(i*4.9,y,1.58,3.2,.34,2.79,1.17);
  }
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const d=3.6+4.9*i;
      for(const off of [-.76,.76])slab(s*37.14,46,d+off,1.52,7.8,1.11,1.12);
    }
    const u=s*30.5;
    for(const [y,w] of [[52.4,12],[53.6,10],[54.8,8],[56,6.3]])slab(u,y,6,w,1.2,w,1.14);
    statue('lion',s,u,56.59,6);
  }
}
