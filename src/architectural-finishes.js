import * as T from 'three';
import {relief} from './plaza-light.js';

// Continuous coordinates across separate blocks. Project one plane per
// triangle, including the curved elevations, without stretching corner UVs.
export function stoneUV(geometry,width=8,height=8){
  const {position:p,normal:n,uv}=geometry.attributes;
  for(let i=0;i<p.count;i+=3){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    const horizontal=y>Math.max(x,z);
    for(let j=i;j<i+3;j++){
      const u=horizontal || x<z?p.getX(j):p.getZ(j);
      uv.setXY(j,u/width,(horizontal?p.getZ(j):p.getY(j))/height);
    }
  }
}

function swatch(size,sample){
  const data=new Uint8ClampedArray(size*size*4);
  let seed=16181;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=4*(j*size+i);
    sample(data,k,i,j,random());
    data[k+3]=255;
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  map.generateMipmaps=true;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}
const wave=x=>Math.sin(Math.PI*2*x);
export function limestone(){
  return swatch(512,(data,k,i,j,grain)=>{
    const u=i/512,v=j/512,row=j>>6;
    const offset=(i+64*(row%2))%512;
    const block=offset>>7;
    const vein=wave(7*v+u+.16*wave(u*2+v)+.08*wave(6*u-3*v));
    const mineral=vein+wave(23*v+3*u+.4*vein)+.5*wave(32*v+13*u);
    const mottling=wave(5*u+v)*wave(4*v-u);
    const joint=Math.min(offset%128,128-offset%128,j%64,64-j%64);
    const edge=joint===0?-39:joint===1?8:0;
    const t=235+grain*15+3*mineral+5*mottling+6*wave(row*.73+block*.36)+edge;
    data[k]=t+3;data[k+1]=t;data[k+2]=t-4+3*vein;
  });
}

let patina;
export function bronzeMap(){
  return patina??=swatch(256,(data,k,i,j,g)=>{
    const u=i/256,v=j/256;
    const streak=wave(9*u+v+.31*wave(3*u+v));
    const layer=wave(3*v+4*u+.21*streak)+.6*wave(7*v-u+.48*streak)+.46*wave(22*u+11*v);
    const oxide=Math.max(0,layer+g*.65-.6);
    const t=210+g*23+11*streak+9*layer;
    data[k]=t-51*oxide;data[k+1]=t+8*oxide;data[k+2]=t+23*oxide;
  });
}

export function architecturalFinishes(){
  const map=limestone();
  const stone=new T.MeshBasicMaterial({map,vertexColors:true});
  stone.sunlit=new T.MeshStandardMaterial({map,vertexColors:true,...relief(map,.046)});
  const metal=new T.MeshBasicMaterial({map:bronzeMap(),vertexColors:true});
  metal.sunlit=new T.MeshStandardMaterial({map:metal.map,vertexColors:true,metalness:.48,roughness:.42});
  function update(year){
    stone.color.set(year===1942?0xfff5e4:0xe6ded1);
    stone.sunlit.color.copy(stone.color);
    metal.color.set(year===1942?0xffedd9:0xb2dccd);
    metal.sunlit.color.copy(metal.color);
    metal.sunlit.metalness=year===1942?.48:.32;
    metal.sunlit.roughness=year===1942?.42:.58;
  }
  return {stone,metal,update};
}
