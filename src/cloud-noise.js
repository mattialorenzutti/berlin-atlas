import {Data3DTexture,RedFormat,LinearFilter,RepeatWrapping} from 'three';

const size=48;
const wrap=i=>i<0?i+size:i>=size?i-size:i;

// Paint each rounded lobe into its small neighbourhood, wrapping all three
// axes. Taking the strongest lobe gives an inverted cellular distance field.
function splat(field,a,b,c,radius){
  const falloff=255/(radius*radius);
  for(let z=Math.ceil(c-radius);z<c+radius;z++){
    const top=255-(z-c)*(z-c)*falloff;
    const layer=wrap(z)*size*size;
    for(let y=Math.ceil(b-radius);y<b+radius;y++){
      const peak=top-(y-b)*(y-b)*falloff;
      if(peak<=0)continue;
      const row=layer+wrap(y)*size;
      for(let x=Math.ceil(a-radius);x<a+radius;x++){
        const index=row+wrap(x),density=peak-(x-a)*(x-a)*falloff;
        if(density>field[index])field[index]=density;
      }
    }
  }
}

function billows(period,random){
  const field=new Uint8Array(size**3),step=size/period;
  const centre=i=>(i+.1+.8*random())*step;
  for(let k=0;k<period;k++)for(let j=0;j<period;j++)for(let i=0;i<period;i++){
    splat(field,centre(i),centre(j),centre(k),(.65+.2*random())*step);
  }
  return field;
}

// Bake three scales into a single 108 KiB, trilinearly sampled lookup.
export function cloudNoise(){
  let seed=7359;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const data=billows(4,random),medium=billows(8,random),small=billows(16,random);
  for(let i=0;i<data.length;i++)data[i]=Math.round(.55*data[i]+.30*medium[i]+.15*small[i]);
  const texture=new Data3DTexture(data,size,size,size);
  texture.format=RedFormat;
  texture.wrapS=texture.wrapT=texture.wrapR=RepeatWrapping;
  texture.minFilter=texture.magFilter=LinearFilter;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;
  return texture;
}
