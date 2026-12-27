import * as T from 'three';
import {crossingAt} from './alignment.js';
import {avenueLights,eastEntrances,halfRoad,walkEdge} from './tiergarten-plan.js';

const span=walkEdge-halfRoad;
const finishEnd=913;
const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
const poles=avenueLights.filter(([x,z])=>x===35 && z<898);
const stone=new T.Color(0xd1c5ae);
const apron=new T.Color(0xc4bca9);

// Metres from the carriageway. Small setts on both shoulders, a cut
// granite border and a six-metre clear field of large walking slabs.
const courses=[
  [0,.6,0x756f64,3],[.6,3.12,0x9e9688,3.5],
  [3.12,3.2,0x686156,2],[3.2,3.5,0xe2d8c1,1],
  [3.5,9.5,0xd9cdb5,1],[9.5,9.8,0xe2d8c1,1],
  [9.8,9.88,0x686156,2],[9.88,11.5,0xa19b8a,3.5],
  [11.5,span,0x756e60,3]
].map(([l,r,hex,scale])=>[l,r,new T.Color(hex),scale]);

function buffer(){
  const positions=[],colors=[],uv=[],indices=[];
  function vertex(x,y,z,color,u,v){
    positions.push(x,y,z);
    colors.push(color.r,color.g,color.b);
    uv.push(u,v);
  }
  function quad(reverse){
    const i=positions.length/3-4;
    if(reverse)indices.push(i,i+2,i+1,i,i+3,i+2);
    else indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  return {vertex,quad,geometry};
}

// Retessellate the surveyed polygons in place. Section endpoints are
// shared with the walking floor, including both sides of each return.
export function eastWalk(layers){
  const out=buffer();
  for(const {paving,points:p,rise,y} of layers){
    if(!paving)continue;
    const straight=paving==='avenue',corner=paving==='return';
    const reverse=!straight && (corner?p[1][1]<p[0][1]:p[3][1]>p[0][1]);
    const sections=[];
    if(straight){
      const line=z=>[[halfRoad,z],[walkEdge,z]];
      sections.push([p[0],p[1]]);
      // Keep long faces where there is no detail, refining at lamp bases.
      const start=Math.max(p[0][1],p[1][1]),end=Math.min(p[2][1],p[3][1],finishEnd);
      const rows=new Set();
      for(let z=Math.ceil(start+1);z<end;z+=4)rows.add(z);
      for(const [,v] of poles)if(v>start && v<end)
        for(const d of [-1,-.4,0,.4,1])rows.add(v+d);
      if(end===finishEnd){
        rows.add(end);
        for(const [v,r] of eastEntrances)rows.add(v-r).add(v+r);
      }
      for(const z of [...rows].sort((a,b)=>a-b))sections.push(line(z));
      sections.push([p[3],p[2]]);
    }else if(corner){
      // Fan the 16 chords into the two straight sides of the lawn.
      const [end,elbow,start]=p.slice(-3);
      for(let i=0;i<p.length-3;i++)
        sections.push([p[i],i<=12?mix(start,elbow,i/12):mix(elbow,end,(i-12)/4)]);
    }else{
      for(const x of [47,51,57,61,65,p[1][0]]){
        const t=(x-p[0][0])/(p[1][0]-p[0][0]);
        sections.push([mix(p[0],p[1],t),mix(p[3],p[2],t)]);
      }
    }
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      const plain=straight?a[0][1]>=finishEnd:!corner && a[0][0]>=65;
      const pole=straight && poles.find(([,z])=>a[0][1]>=z-1 && b[0][1]<=z+1);
      const mouth=straight && eastEntrances.some(([v,r])=>a[0][1]>=v-r && b[0][1]<=v+r);
      for(const [l,r,color,scale] of plain?[[0,span,stone,1]]:courses){
        const field=!plain && l===3.5;
        const path=mouth && l>=9.5;
        const cuts=pole && l===.6?[l,1.6,2,2.4,r]:[l,r];
        for(let j=1;j<cuts.length;j++){
          const left=cuts[j-1],right=cuts[j];
          for(const [section,u] of [[a,left],[b,left],[b,right],[a,right]]){
            const [x,z]=mix(...section,u/span);
            const tone=(path?apron:color).clone();
            // Dissolve the border into the original pavement just past
            // the last crossing and on the two exits of the side street.
            if(straight && z<485)tone.lerp(stone,1-T.MathUtils.smoothstep(z,477,485));
            if(straight && z>901)tone.lerp(stone,T.MathUtils.smoothstep(z,901,finishEnd));
            if(!straight && x>61)tone.lerp(stone,Math.min(1,(x-61)/4));
            if(pole){
              const d=Math.hypot(x-pole[0],z-pole[1]);
              tone.multiplyScalar(.32+.68*Math.min(1,d));
            }
            // The same mipmapped slab atlas supplies three stone sizes.
            const size=path?1:scale;
            out.vertex(x,rise?rise(x,z):y,z,tone,field?(x-36.5)/1.5:x*size,field?-z*.5:-z*size);
          }
          out.quad(reverse);
        }
      }
    }
  }
  return out.geometry();
}

// Directional inserts on the flat landing behind each marked 2026 drop.
// Millimetre relief is visual only. All five fields share one draw.
export function crossingPads(){
  const out=buffer();
  const rim=new T.Color(0x756952),buff=new T.Color(0xe0c587),rib=new T.Color(0xffe9b2);
  function landing(width,point,reverse,depth){
    function band(l,r,low,high,color,start=0,end=.75){
      for(const [u,v,h] of [[l,start,low],[l,end,low],[r,end,high],[r,start,high]]){
        const [x,z]=point(u,v);
        out.vertex(x,.46+h,z,color,u*2,v*2);
      }
      out.quad(reverse);
    }
    for(let i=0;i<width*2;i++){
      const u=i*.5;
      band(u,u+.02,.003,.003,rim);
      for(let j=0;j<4;j++){
        const x=u+.02+j*.12;
        band(x,x+.06,.003,.003,buff);
        band(x+.06,x+.075,.003,.008,rim);
        band(x+.075,x+.105,.008,.008,rib);
        band(x+.105,x+.12,.008,.003,buff);
      }
    }
    // A contrasting apron carries the crossing to the main walking line.
    band(.1,width-.1,.003,.003,apron,.75,depth);
    band(0,.1,.003,.003,rim,.75,depth);
    band(width-.1,width,.003,.003,rim,.75,depth);
  }
  for(const dir of [-1,1]){
    landing(5,(u,v)=>[51.5+u,crossingAt(51.5+u)+dir*(17.25+v)],dir<0,1.5);
    landing(5,(u,v)=>[33.25+v,crossingAt(33.25+v)+dir*35+u-2.5],true,3.25);
  }
  landing(6,(u,v)=>[33.25+v,895+u],true,3.25);
  return out.geometry();
}
