import * as THREE from 'three';

const wave=turns=>Math.sin(2*Math.PI*turns);
function grain(x,y){
  const bits=Math.imul(x+19,1664525)^Math.imul(y+43,1013904223);
  return (Math.imul(bits^(bits>>>16),2246822519)>>>0)/4294967295;
}

function maps(width,height,repeat,sample){
  const pixels=[new Uint8ClampedArray(width*height*4),new Uint8ClampedArray(width*height*4)];
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const offset=4*(j*width+i);
    sample(pixels,offset,i,j);
    pixels[0][offset+3]=pixels[1][offset+3]=255;
  }
  return pixels.map(data=>{
    const map=new THREE.DataTexture(new Uint8Array(data.buffer),width,height);
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=THREE.RepeatWrapping;
    map.wrapT=repeat===1?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
    map.repeat.x=repeat;
    map.generateMipmaps=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.anisotropy=4;
    map.needsUpdate=true;
    return map;
  });
}

let roof,cast;
export function roofCopper(){
  return roof??=maps(512,512,8,([early,late],k,i,j)=>{
    const u=i/512,v=j/512;
    const columns=j<320?72:j<440?36:18;
    const sheet=u*columns;
    const panel=Math.floor(sheet),across=(sheet-panel)*512/columns;
    const fold=across<.84?-25:across<1.9?10:0;
    const joint=(j+Math.floor(grain(panel,1)*12))%12===0?-15:0;
    const roll=grain(panel,0)*18+grain(panel,Math.floor(j/12))*10;
    const narrow=wave(u*19+.19*wave(v*.71))+wave(u*43+.25*wave(v*.43));
    const runoff=wave(u*5+.18*wave(v*1.1))+wave(u*11+.36*wave(v*.58));
    const stain=THREE.MathUtils.clamp(.38+.21*runoff+.13*narrow+v*.14,0,1);
    const value=210+roll+fold+joint+4*narrow+8*(grain(i,j)-.5);
    early[k]=value+11;
    early[k+1]=value;
    early[k+2]=value-13;
    late[k]=value+9-61*stain;
    late[k+1]=value-8+21*stain;
    late[k+2]=value-20+32*stain;
  });
}

export function castBronze(){
  return cast??=maps(256,256,1,([early,late],k,i,j)=>{
    const u=i/256,v=j/256;
    const granular=grain(i,j)-.5;
    const veins=wave(3*u+2*v+.21*wave(4*u-v))+.58*wave(7*u-8*v);
    const pores=wave(21*u+17*v)*wave(19*v-24*u);
    const stain=THREE.MathUtils.clamp(.26+.37*veins+.13*pores,0,1);
    const value=220+18*granular+12*veins+7*pores;
    early[k]=value+7;
    early[k+1]=value-3;
    early[k+2]=value-12;
    late[k]=value+4-66*stain;
    late[k+1]=value-8+12*stain;
    late[k+2]=value-14+17*stain;
  });
}
