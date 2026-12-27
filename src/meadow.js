import * as T from 'three';

const size=256;
let field,blades;

function texture(data,metres){
  const map=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(1/metres,1/metres);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function generator(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
}

function noise(step,random){
  const n=size/step,grid=Float32Array.from({length:n*n},random);
  const smooth=v=>v*v*(3-2*v);
  return (x,y)=>{
    const i=Math.floor(x/step),j=Math.floor(y/step);
    const a=smooth(x/step-i),b=smooth(y/step-j);
    const row=k=>grid[k*n+i]*(1-a)+grid[k*n+(i+1)%n]*a;
    return row(j)*(1-b)+row((j+1)%n)*b;
  };
}

// Smooth, periodic noise tiles. The colour map has half-metre texels so
// the broad patches remain visible as individual blades blend together.
export function meadowMap(){
  if(field)return field;
  const data=new Uint8ClampedArray(size*size*4);
  const random=generator(1659);
  const fieldTone=noise(64,random),patch=noise(16,random),tuft=noise(4,random);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(y*size+x)*4;
    const dry=fieldTone(x,y)+.63*patch(x,y)+.37*tuft(x,y);
    const grain=random()*31;
    data[k]=210+64*dry+grain;
    data[k+1]=220+31*dry+grain;
    data[k+2]=204-13*dry+.76*grain;
    data[k+3]=255;
  }
  field=texture(data,128);
  field.colorSpace=T.SRGBColorSpace;
  return field;
}

// The smaller repeat changes the direction of the grass catching sunlight.
// Keep it separate from the map texture so city parks need only one sample.
function grassNormals(){
  const data=new Uint8Array(size*size*4);
  const random=generator(4597),leanX=noise(8,random),leanY=noise(8,random);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=(y*size+x)*4;
    const dx=random()+.4*leanX(x,y);
    const dy=random()+.4*leanY(x,y);
    const scale=127/Math.sqrt(1+dx*dx+dy*dy);
    data[k]=128+Math.round(scale*dx);
    data[k+1]=128+Math.round(scale*dy);
    data[k+2]=128+Math.round(scale);
    data[k+3]=255;
  }
  const map=texture(data,8);
  map.anisotropy=4;
  return map;
}

export function meadowFinish(color,tint=color){
  blades??=grassNormals();
  const material=new T.MeshBasicMaterial({color});
  material.sunlit=new T.MeshLambertMaterial({
    color:tint,map:meadowMap(),normalMap:blades,normalScale:new T.Vector2(.46,.46)
  });
  return material;
}
