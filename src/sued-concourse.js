import * as T from 'three';
import {deck,descent,landings,rise,stairs} from './sued-plan.js';

// The bridge, stair pitch and location of the landings are interpretive.
// The central axis remains passable through both entrance buildings.
export function buildConcourse({box,add}){
  const sides=[-1,1];
  const slab=(x,z,w,d)=>box(x,deck-.59,z,w,1.18,d,'stone',.84);
  slab(0,25,422,70);
  slab(0,432,422,104);
  slab(0,220,54,320);
  for(const s of sides){
    slab(s*196,220,26,320);
    for(const z of [60,380]){
      if(s===1)box(0,-4.78,z,368,8.2,.5,'granite');
      // Recessed openings continue the tracks visually under the terminals.
      for(let j=s===1?0:-5;j<(s===1?5:0);j++)for(const offset of [9.5,22.5]){
        const x=32*j+offset;
        box(x,-5,z+(z===60?.3:-.3),6,7.8,.23,'shadow',.38);
      }
      box(s*105,17,z+(z===60?-.4:.4),158,33.1,.86,'stone');
      if(s===1)box(0,z===60?45:42,z,52,z===60?19:13,1,'granite',1.18);
    }
    // Long floor borders and the transverse expansion joints.
    for(const x of [6,17,24.4])box(s*x,.466,220,x===17?.72:.19,.028,438,'granite',.79);
    for(const z of [28,410]){
      for(let i=-2;i<=2;i++){
        const v=z+9*i;
        box(s*25.7,14.3,v,1.4,27.7,1.1,'trim');
        box(s*25.85,4.2,v+3.4,.37,7.3,5.47,'granite',1.17);
        box(s*25.56,4.46,v+3.4,.32,2.4,4.3,'glass');
        box(s*25.12,3.19,v+3.4,1.12,.34,4.65,'trim');
      }
      box(s*25.6,8.51,z,1.65,1.05,46,'stone');
    }
    for(let i=0;i<8;i++){
      const z=80+40*i;
      box(s*27,11.5,z,2.25,38.9,3.1,'granite',1.08);
      box(s*27,30.7,z,2.92,1.9,4.03,'trim');
      box(s*27,32.33,z,3.18,1.5,5.13,'stone');
      box(s*27,1.18,z,2.8,1.66,3.78,'stone');
      box(s*25.74,6.4,z,.47,4.3,.74,'metal');
      box(s*25.39,6.36,z,.28,3.71,.57,'light');
    }
    for(const [a,b] of [[60,128],[136,304],[312,380]]){
      const x=s*26.62;
      box(x,.64,(a+b)/2,.59,.42,b-a,'granite');
      box(x,1.64,(a+b)/2,.23,.17,b-a,'metal');
      for(let p=a;p<=b;p+=2)box(x,1.16,p,.12,.9,.12,'metal');
    }
    for(const at of landings){
      const dir=at===132?1:-1,start=at+4*dir;
      slab(s*32,at,10,8);
      box(s*36.8,1.01,at,.39,1.18,8,'granite');
      box(s*32,1.01,at-3.82*dir,9.9,1.18,.36,'granite');
      for(let i=0;i<stairs;i++){
        const z=start+dir*(i+.5)*descent/stairs,y=deck-i*rise;
        box(s*32,y-.51,z,10,1.02,descent/stairs+.004,'stone',.97);
        box(s*32,y+.012,z+dir*.16,9.95,.023,.067,'metal');
      }
      for(const x of [27.17,32,36.83]){
        const rail=new T.BoxGeometry(.14,.14,Math.hypot(descent,8.4)).rotateX(dir*Math.atan2(8.4,descent));
        add(rail,s*x,deck-4.2+1.16,start+dir*descent/2,'metal');
        for(let i=0;i<=stairs;i+=4)box(s*x,deck-i*rise+.52,start+dir*i*descent/stairs,.13,1.28,.13,'metal');
      }
    }
  }
  for(let z=10;z<440;z+=10)box(0,.462,z,50,.02,.09,'granite');
  for(let z=80;z<380;z+=40){
    box(0,32.43,z,54,1.43,2.23,'trim',.95);
    for(const x of [-15,0,15]){
      box(x,26.8,z,.13,10,.13,'metal');
      add(new T.CylinderGeometry(2.01,2.01,.35,20),x,21.98,z,'metal');
      add(new T.CylinderGeometry(1.83,1.42,.87,20),x,21.41,z,'light');
    }
  }
  // Sep. 369.3 shows a curved southern arrival court. Radius adapted
  // to the width of the traced station, with two nested kerbs.
  slab(0,537,68,106);
  for(const s of sides){
    for(const [r0,r1,tone] of [[0,106,.87],[106,110,1.2],[110,133,.66],[133,138,1.13]]){
      const shape=new T.RingGeometry(r0,r1,56,1,s===1?-Math.PI/2:-Math.PI,Math.PI/2);
      add(shape.rotateX(-Math.PI/2),s*34,.45,484,r0===110?'granite':'stone',tone);
    }
  }
  box(0,.25,592,68,.4,4,'stone',1.2);
  box(0,.25,605.5,68,.4,23,'granite',.66);
  box(0,.25,619.5,68,.4,5,'stone',1.13);
}
