import * as THREE from 'three';
import {RUNDER_PLATZ} from './alignment.js';

// The traced rings keep the solid to the left. Each section looks out of
// the building, including the reversely wound courts. Its local +v projects
// towards the street or yard. Batch relief by tone, without a mesh per pane.
function elevations(add,h){
  const batches=new Map();
  function wall([x,z],[a,b]){
    const length=Math.hypot(a-x,b-z),c=(x-a)/length,s=(b-z)/length;
    // A zero depth means a single front face, for the panes and fine bars.
    function relief(u,y,v,width,height,d,tone){
      if(!batches.has(tone))batches.set(tone,{points:[],indices:[],uv:[]});
      const {points,indices,uv}=batches.get(tone);
      const left=u-width/2,right=u+width/2,bottom=y-height/2,top=y+height/2;
      const point=(i,j,k)=>[(x+a)/2+c*i+s*k,j,(z+b)/2-s*i+c*k];
      const p=point(left,bottom,v),q=point(right,bottom,v),r=point(right,top,v),t=point(left,top,v);
      function face(A,B,C,D){
        const n=points.length/3;
        points.push(...A,...B,...C,...D);
        indices.push(n,n+1,n+2,n,n+2,n+3);
        uv.push(0,0,1,0,1,1,0,1);
      }
      face(p,q,r,t);
      if(!d)return;
      const P=point(left,bottom,v-d),Q=point(right,bottom,v-d),R=point(right,top,v-d),T=point(left,top,v-d);
      face(P,p,t,T);
      face(q,Q,R,r);
      face(t,r,R,T);
      face(P,Q,q,p);
      if(y+height/2>h)face(Q,P,T,R);
    }
    return {length,relief};
  }
  function flush(){
    for(const [tone,{points,indices,uv}] of batches){
      const g=new THREE.BufferGeometry();
      g.setIndex(indices);
      g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      add(g,0,0,0,tone);
    }
  }
  return {wall,flush};
}

function lights(relief,u,y,w,h,street,portal){
  const jamb=street ? .17 : .11;
  relief(u,y,.04,w,h,0,portal ? .085 : .17);
  relief(u,y,.085,.076,h,0,.64);
  relief(u,y+h*.23,.087,w,.095,0,.63);
  if(portal){
    for(const sign of [-1,1]){
      relief(u+sign*w*.25,y-h*.41,.13,w*.45,h*.16,.12,.42);
      relief(u+sign*.14,y-h*.27,.17,.055,.54,.13,.94);
    }
  }
  if(street)for(const sign of [-1,1]){
    relief(u+sign*(w+jamb)/2,y,.18,jamb,h+.12,.2,1.09);
  }
  relief(u,y+h/2+.09,.22,w+.48,.22,.24,1.13);
  if(!portal)relief(u,y-h/2-.1,.28,w+.5,.2,.31,1.16);
}

// Secondary elevations are estimates. Use taller paired registers on the
// public sides, smaller regularly spaced lights on the service courts.
export function crescentWings({outer,holes,h},ground,add,tourism){
  const {wall,flush}=elevations(add,h);
  const onArc=([x,z])=>Math.abs(Math.hypot(x,z-RUNDER_PLATZ.z)-(RUNDER_PLATZ.r+5))<.01;
  const eaves=tourism?28.15:26.32;
  for(const ring of [outer,...holes]){
    const street=ring===outer;
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      const {length,relief}=wall(ring[i],ring[j]);
      // Coping, with a darker inset face towards the flat roof.
      relief(0,h+.23,.1,length+.06,.5,.44,.82);
      relief(0,h+.56,.19,length+.13,.16,.64,1.13);
      // A narrow strip of sheet-metal flashing against the roof parapet.
      relief(0,h+.045,-.29,length+.06,.09,.43,.39);
      if(street && onArc(ring[i]) && onArc(ring[j]))continue;
      const low=street?wall(ground[i],ground[j]):{length,relief};
      const band=(y,height,v,tone=1.1)=>relief(0,y,v,length+.1,height,v+.15,tone);
      const pitch=street?(tourism?4.15:4.55):4.02;
      const n=Math.max(1,Math.floor((length-1.3)/pitch));
      const step=(length-.9)/n,lower=(low.length-.9)/n;
      const entry=street && n>=8 ? Math.floor(n/2) : -1;
      const door=(entry-(n-1)/2)*lower;
      const end=low.length/2+.05;
      const runs=entry<0?[[-end,end]]:[[-end,door-1.58],[door+1.58,end]];
      for(const [start,finish] of runs){
        const x=(start+finish)/2,w=finish-start;
        low.relief(x,.73,.18,w,1.46,.2,.77);
        low.relief(x,1.53,.23,w,.16,.25,1.08);
        if(street)for(const y of [.64,1.08])low.relief(x,y,.19,w,.033,0,.42);
      }
      band(8.35,.56,street ? .56 : .32);
      band(8.76,.15,.32,.8);
      band(eaves-.46,.24,.33,.73);
      band(eaves,.6,street ? .82 : .42,1.16);
      band(eaves+.42,.16,street ? .56 : .31);
      band(h-1.15,.34,.3);
      if(length<3.8)continue;
      for(let k=0;k<n;k++){
        const offset=k-(n-1)/2,u=offset*step;
        const portal=k===entry;
        lights(low.relief,offset*lower,portal?3.35:4.35,portal?2.76:1.94,portal?6.27:4.38,street,portal);
        if(portal){
          low.relief(offset*lower,6.89,.68,3.52,.4,.72,1.17);
          low.relief(offset*lower,7.16,.77,3.8,.15,.8,1.22);
        }
        if(street){
          lights(relief,u,13.95,tourism?2.17:2.32,7.7,true,false);
          lights(relief,u,20.64,1.85,2.68,true,false);
          if(tourism)lights(relief,u,25.22,1.49,1.82,true,false);
          else relief(u,24.4,.3,1.02,1.74,.34,1.18);
          if(k>0 && k%5===0)relief(u-step/2,(eaves+8.8)/2,.21,.15,eaves-9,.24,.54);
        }else{
          for(const y of [11.25,15.5,19.75,24])lights(relief,u,y,1.6,2.54,false,false);
        }
      }
      if(street && length>8){
        for(const s of [-1,1])relief(s*(length/2-.59),(eaves+8.55)/2,.29,.74,eaves-9.05,.33,1.08);
        const count=Math.floor(length/1.65);
        for(let j=0;j<count;j++)relief(((j+.5)/count-.5)*length,eaves-.8,.52,.56,.52,.55,1.14);
      }
    }
  }
  flush();
}

// The final 8 cm of the roof uses a darker finish. Keep exactly the same
// openings and top elevation as the structural mass beneath it.
export function crescentMass({outer,holes,h},ground,add){
  const path=ring=>ring.map(([x,z])=>new THREE.Vector2(x,-z));
  for(const [ring,y,height,tone] of [[ground,0,8,1],[outer,8,h-8.08,1],[outer,h-.08,.08,.62]]){
    const shape=new THREE.Shape(path(ring));
    for(const court of holes)shape.holes.push(new THREE.Path(path(court)));
    const g=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
    add(g.rotateX(-Math.PI/2),0,y,0,tone);
  }
}
