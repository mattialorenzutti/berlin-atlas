import {DataTexture,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter} from 'three';

// Metres in the scene. Use the same plane and drift for the sky, its
// reflection and the patch of shade falling on a roof or plaza.
export const cloudBase=2300,cloudSpan=10400;
export function cloudDrift(offset,seconds){
  return offset.set(.17+seconds*3.8/cloudSpan,.24+seconds*1.2/cloudSpan);
}

// All periods are powers of two. Warp the sampling coordinates before
// looking up the cell, so even the distorted cloud edges wrap seamlessly.
function cloudTile(size){
  let seed=1357;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grid=Float32Array.from({length:256*256},random);
  function noise(u,v,period){
    const mask=period-1,x=u*period,y=v*period;
    const i=Math.floor(x),j=Math.floor(y);
    const a=(x-i)**2*(3-2*(x-i)),b=(y-j)**2*(3-2*(y-j));
    const left=i&mask,right=(i+1)&mask,top=(j&mask)*256,bottom=((j+1)&mask)*256;
    return (grid[top+left]*(1-a)+grid[top+right]*a)*(1-b)
      +(grid[bottom+left]*(1-a)+grid[bottom+right]*a)*b;
  }
  // Rounded, overlapping lobes. Vary the centres and radii independently.
  function puff(u,v,period){
    const x=u*period,y=v*period,i=Math.floor(x),j=Math.floor(y);
    let nearest=1;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const k=((j+dy)&(period-1))*256+((i+dx)&(period-1));
      const a=x-i-dx-.1-.8*grid[k+64],b=y-j-dy-.1-.8*grid[k+128];
      nearest=Math.min(nearest,(a*a+b*b)*(.78+.56*grid[k+192]));
    }
    return 1-Math.sqrt(nearest);
  }
  const data=new Uint8ClampedArray(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size;
    const broad=noise(u,v,4),curl=noise(u+.31,v,8);
    const grit=noise(u,v,128)*.63+noise(v,u,256)*.37;
    const a=u+.046*curl+.016*noise(v,u,32)+.005*grit;
    const b=v+.035*noise(v,u,8)+.012*noise(u,v,32)+.004*grit;
    const mass=.24*broad+.38*noise(a,b,8)+.19*noise(a,b,16)+.19*puff(a,b,16);
    const billows=.49*puff(a,b,32)+.29*noise(b,a,64)+.22*grit;
    const thread=v+.042*curl+.014*noise(u,v,16)+.003*grit;
    const ice=.46*noise(u,thread,8)+.33*noise(u,thread*4,16)+.21*noise(u,thread*4,32);
    const k=(y*size+x)*4;
    data[k]=255*(mass+.34*(billows-.55)); // low cloud density
    data[k+1]=255*billows;                 // small, ragged edges
    data[k+2]=255*ice;                     // high filaments
    data[k+3]=255*mass;                    // unbroken body for soft shade
  }
  return new Uint8Array(data.buffer);
}

let field;
export function cloudNoise(){
  if(field)return field;
  const size=512;
  field=new DataTexture(cloudTile(size),size,size);
  field.wrapS=field.wrapT=RepeatWrapping;
  field.generateMipmaps=true;
  field.minFilter=LinearMipmapLinearFilter;
  field.magFilter=LinearFilter;
  field.needsUpdate=true;
  return field;
}
