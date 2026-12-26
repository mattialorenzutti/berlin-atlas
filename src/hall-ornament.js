import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {quadriga} from './quadriga.js';

const tau=2*Math.PI;

// Sommer pp. 59–60, fig. 107. Folded palm leaves spring from a bound neck.
// Different relief at the central rib and edges keeps the folds legible in shade.
export function palmCapital(){
  const p=[],uv=[],index=[];
  const profile=[[35.69,1.36,.08],[35.91,1.46,.16],[36.23,1.55,.225],
    [36.56,1.66,.255],[36.83,1.72,.19],[37.02,1.73,.024]];
  for(let i=0;i<16;i++){
    for(let j=0;j<profile.length;j++){
      const [y,r,w]=profile[j];
      for(let k=-3;k<=3;k++){
        const a=i*tau/16+k*w/(3*r);
        const d=r+[.095+.055*Math.sin(j*Math.PI/5),.024,.068,-.055][Math.abs(k)];
        const n=p.length/3;
        p.push(d*Math.sin(a),y-.044*Math.abs(k),d*Math.cos(a));
        uv.push((i+(k+3)/6)/16,j/5);
        if(k>-3 && j)index.push(n-8,n-7,n,n-8,n,n-1);
      }
    }
  }
  const leaves=new T.BufferGeometry();
  leaves.setAttribute('position',new T.Float32BufferAttribute(p,3));
  leaves.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  leaves.setIndex(index);
  leaves.computeVertexNormals();
  const moulding=[[1.31,35.36],[1.48,35.41],[1.48,35.52],[1.41,35.55],[1.48,35.6],
    [1.48,35.69],[1.39,35.73],[1.53,36.43],[1.73,37],[1.82,37.04],[1.82,37.14],
    [1.72,37.18],[1.77,37.27],[1.77,37.32]];
  // Interpretive raised bindings over the neck and the abacus.
  const binding=(r,y)=>new T.TorusGeometry(r,.044,6,64).rotateX(Math.PI/2).translate(0,y,0);
  return mergeGeometries([binding(1.48,35.55),binding(1.82,37.09),leaves,new T.LatheGeometry(moulding.map(pair=>new T.Vector2(...pair)),64)]);
}

// The horses and vehicle share the fountain's casting. The four rooftop
// groups face out from the corners, with the reins cast in the same bronze.
export function roofQuadriga(){
  const cast=[];
  quadriga(cast,cast);
  return mergeGeometries(cast).translate(.84,-2.75,0).scale(.92,1.07,.92);
}

export function porticoEagle(){
  const cast=[];
  const oval=(x,y,z,a,b,c,tilt=0)=>cast.push(new T.SphereGeometry(1,16,10)
    .scale(a,b,c).rotateZ(tilt).translate(x,y,z));
  oval(0,1.88,0,.81,1.41,.73);
  oval(-.19,3.16,.11,.54,.66,.5,.32);
  oval(-.46,3.58,.18,.56,.45,.46);
  for(const side of [-1,1]){
    oval(-.68,3.65,.18+side*.392,.106,.078,.094);
    oval(-.67,3.75,.18+side*.35,.28,.068,.086,.14);
    // Layered coverts along the shoulder, smaller contour feathers on the breast.
    for(let row=0;row<3;row++)for(let j=0;j<7;j++){
      const x=.73+j*.295;
      oval(side*x,2.17+.34*x-.18*row,.31-.064*row-.05*x,.14,.35,.108,-side*(.38+j*.056));
    }
    for(let row=0;row<5;row++)for(let j=0;j<3;j++){
      const x=.11+j*.202,y=2.74-.34*row+.16*j;
      const z=.73*Math.sqrt(Math.max(.03,1-(x/.81)**2-((y-1.88)/1.41)**2));
      oval(x*side,y,z,.15,.28,.088,side*.31);
    }
    oval(side*.34,.57,0,.21,.59,.23);
    for(let k=-1;k<=1;k++)oval(.35*side+k*.14,.105,.22,.069,.12,.36);
    oval(side*1.28,2.64,-.17,1.46,.48,.46,side*.34);
    for(let i=0;i<10;i++){
      const x=side*(1.04+i*.245);
      oval(x,1.69+i*.153,-.22,.212,1.29-i*.049,.19,-side*(.35+i*.083));
      oval(x*.86,2.19+i*.113,.039,.195,.7,.156,-side*(.31+i*.068));
    }
    for(let j=0;j<4;j++)oval(side*(.13+j*.135),1.07,-.66,.15,.96,.18,side*(.06+.1*j));
  }
  oval(-.91,3.51,.18,.341,.136,.214,.05);
  const beak=new T.CatmullRomCurve3([[-.8,3.54,.18],[-1.21,3.51,.18],[-1.34,3.32,.18]].map(v=>new T.Vector3(...v)));
  const hook=new T.TubeGeometry(beak,10,1,12);
  const p=hook.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=Math.floor(i/13)/10,centre=beak.getPointAt(t);
    const point=new T.Vector3().fromBufferAttribute(p,i).lerp(centre,.806+.18*t);
    p.setXYZ(i,...point);
  }
  hook.computeVertexNormals();
  cast.push(hook);
  return mergeGeometries(cast);
}
