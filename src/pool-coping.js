import * as T from 'three';
import {relief} from './plaza-light.js';

// Four consecutive stones per repeat. Unfold both 16 cm faces around
// the metre-wide top so each joint turns the corner at the same point.
const length=1.28,height=.16;
export function copingStrip(w,d){
  const g=new T.BoxGeometry(w,height,d);
  const {position:p,normal:n,uv}=g.attributes;
  const alongX=w>d,run=Math.max(w,d);
  const blocks=Math.round(run/length);
  for(let i=0;i<p.count;i++){
    const u=alongX?p.getX(i):p.getZ(i);
    const v=alongX?p.getZ(i):p.getX(i);
    const down=(height/2-p.getY(i))/height;
    if(alongX?n.getX(i):n.getZ(i)){
      // Project the short ends separately, inside one stone.
      uv.setXY(i,.125+v/(4*length),.125*(1-down));
    }else{
      uv.setXY(i,(u/run+.5)*blocks/4,.5+.75*v+Math.sign(v)*.125*down);
    }
  }
  return g;
}

let textures;
function limestone(){
  const width=512,height=128,pixels=new Uint8ClampedArray(width*height*4);
  let seed=3257;
  for(let y=0;y<height;y++){
    const edge=Math.min(Math.abs(y-15.5),Math.abs(y-111.5));
    for(let x=0;x<width;x++){
      const grain=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5;
      const k=4*(y*width+x),block=x>>7,joint=Math.min(x%128,127-x%128);
      const vein=Math.sin(y*.17+block*2+.9*Math.sin(x*.057));
      const mineral=4*vein+3*Math.sin(y*.41+x*.06+vein)+2*Math.sin(x*.21-y*.035);
      const cut=joint===0?90:joint===1?11:edge<1?25:edge<2?-5:0;
      const tone=232+grain*18+mineral+4*Math.sin(block*4)-cut;
      pixels[k]=tone+3;
      pixels[k+1]=tone;
      pixels[k+2]=tone-5+vein*3;
      pixels[k+3]=255;
    }
  }
  const map=new T.DataTexture(new Uint8Array(pixels.buffer),width,height);
  map.wrapS=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return {map,...relief(map,.055)};
}

export function copingMaterial(){
  textures??=limestone();
  return new T.MeshStandardMaterial({vertexColors:true,roughness:.86,...textures});
}
