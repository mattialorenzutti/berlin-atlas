import * as THREE from 'three';
import {pointOnAxis} from './alignment.js';

const centre=pointOnAxis(220);
export function plazaWeight(target,distance){
  const radius=Math.hypot(target.x-centre.x,target.z-centre.z);
  return (1-THREE.MathUtils.smoothstep(radius,390,880))*
    (1-THREE.MathUtils.smoothstep(distance,900,1600));
}

// Linear HDR radiance. Three filters this panorama into roughness levels
// for the standard materials. No network assets or per-frame cube capture.
export function skyProbe(preset,compact){
  const w=compact?256:512,h=w/2;
  const pixels=new Uint16Array(w*h*4);
  const zenith=new THREE.Color(preset.zenith),horizon=new THREE.Color(preset.horizon);
  const ground=new THREE.Color(preset.ground).multiplyScalar(.35);
  const sun=new THREE.Color(preset.sun).multiplyScalar(preset.power<1?.025:1),dir=new THREE.Vector3(...preset.dir).normalize();
  const rgb=new THREE.Color(),glow=new THREE.Color();
  for(let j=0;j<h;j++){
    const latitude=Math.PI*((j+.5)/h-.5),y=Math.sin(latitude),ring=Math.cos(latitude);
    for(let i=0;i<w;i++){
      const a=2*Math.PI*((i+.5)/w-.5);
      const dot=ring*(Math.cos(a)*dir.x+Math.sin(a)*dir.z)+y*dir.y;
      const roofline=.085+.035*Math.sin(Math.floor(i*96/w)*13.75);
      if(y<0)rgb.copy(ground);
      else if(y<roofline)rgb.copy(ground).multiplyScalar(.55);
      else rgb.copy(horizon).lerp(zenith,THREE.MathUtils.smoothstep(y,0,.82))
        .add(glow.copy(sun).multiplyScalar(1.5*Math.exp(10*(dot-1))+16*Math.exp(260*(dot-1))));
      const k=4*(j*w+i);
      pixels[k]=THREE.DataUtils.toHalfFloat(rgb.r);
      pixels[k+1]=THREE.DataUtils.toHalfFloat(rgb.g);
      pixels[k+2]=THREE.DataUtils.toHalfFloat(rgb.b);
      pixels[k+3]=0x3c00;
    }
  }
  const map=new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  map.mapping=THREE.EquirectangularReflectionMapping;
  map.colorSpace=THREE.LinearSRGBColorSpace;
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Align relief and roughness with the cut joints in the colour texture.
// Keep the data linear, including when the source is an sRGB swatch.
export function relief(map,depth,{roughness=true}={}){
  const {width,height,data}=map.image;
  const values=roughness?new Uint8Array(data.length):null;
  const normals=new Uint8Array(data.length);
  for(let k=0;k<data.length;k+=4){
    // Central differences in texture space, with a wrapped horizontal seam.
    const row=4*width;
    const dx=data[k%row ? k-4 : k+row-4]-data[k%row===row-4 ? k-row+4 : k+4];
    const dy=data[k>=row ? k-row : map.wrapT===THREE.RepeatWrapping ? k+data.length-row : k]-
      data[k+row<data.length ? k+row : map.wrapT===THREE.RepeatWrapping ? k+row-data.length : k];
    const f=127/Math.hypot(dx,dy,148);
    normals[k]=128+Math.round(f*dx);
    normals[k+1]=128+Math.round(f*dy);
    normals[k+2]=128+Math.round(f*148);
    normals[k+3]=255;
    if(values){
      values[k]=data[k];
      values[k+1]=Math.min(255,220+(210-data[k])*.6);
      values[k+3]=255;
    }
  }
  function texture(pixels){
    const detail=new THREE.DataTexture(pixels,width,height);
    detail.wrapS=map.wrapS;
    detail.wrapT=map.wrapT;
    detail.repeat.copy(map.repeat);
    detail.generateMipmaps=true;
    detail.minFilter=THREE.LinearMipmapLinearFilter;
    detail.magFilter=THREE.LinearFilter;
    detail.anisotropy=map.anisotropy;
    detail.needsUpdate=true;
    return detail;
  }
  const strength=Math.min(.56,depth*9);
  const result={normalMap:texture(normals),normalScale:new THREE.Vector2(strength,strength)};
  if(values)result.roughnessMap=texture(values);
  return result;
}

// Independent of the night-only pavement bake. Golden hour keeps the sun,
// sky reflections and shadows while the first interior lights come on.
export function interiorLevel(setting,civic){
  const intensity=setting==='night'?1:setting==='late'?.39:0;
  return intensity*(civic?1:.68);
}
