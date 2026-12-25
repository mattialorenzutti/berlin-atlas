import {surface} from './street.js';
import '@babylonjs/core/Engines/Extensions/engine.rawTexture.js';
import {Constants as C} from '@babylonjs/core/Engines/constants.js';
import {RepeatWrapping,SRGBColorSpace,HalfFloatType} from 'three';
import {skyProbe} from './plaza-light.js';

// Upload the atlas swatches once, preserving their linear data channels.
// A white placeholder keeps all samplers valid on untextured surfaces.
export function materials(engine){
  const textures=new WeakMap(),probes=new Map();
  const white=engine.createRawTexture(new Uint8Array([255,255,255,255]),1,1,C.TEXTUREFORMAT_RGBA,false,false,C.TEXTURE_NEAREST_SAMPLINGMODE);
  function upload(map){
    if(!map?.image || map.isCompressedTexture)return white;
    if(textures.has(map))return textures.get(map);
    let {data,width,height}=map.image;
    if(!width || !height)return white;
    if(!data){
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(map.image,0,0);
      data=new Uint8Array(ctx.getImageData(0,0,width,height).data.buffer);
    }
    const channels=data.length/(width*height);
    const format=[null,C.TEXTUREFORMAT_RED,C.TEXTUREFORMAT_RG,C.TEXTUREFORMAT_RGB,C.TEXTUREFORMAT_RGBA][channels];
    const hdr=map.type===HalfFloatType;
    const texture=engine.createRawTexture(data,width,height,format,true,map.flipY,
      C.TEXTURE_TRILINEAR_SAMPLINGMODE,null,hdr?C.TEXTURETYPE_HALF_FLOAT:C.TEXTURETYPE_UNSIGNED_BYTE);
    const wrap=mode=>mode===RepeatWrapping?C.TEXTURE_WRAP_ADDRESSMODE:C.TEXTURE_CLAMP_ADDRESSMODE;
    engine.updateTextureWrappingMode(texture,wrap(map.wrapS),wrap(map.wrapT));
    textures.set(map,texture);
    map.addEventListener('dispose',()=>{
      texture.dispose();
      textures.delete(map);
    });
    return texture;
  }
  function environment(late,sun){
    if(!probes.has(late)){
      const probe=skyProbe({dir:sun.toArray(),power:3,ground:0xbba995,
        sun:late?0xffb76a:0xfff3db,horizon:late?0xffcca1:0xe0e8ed,zenith:late?0x778dc5:0x669ed0},false);
      probe.wrapS=RepeatWrapping;
      probes.set(late,upload(probe));
    }
    return probes.get(late);
  }
  const micro=upload(surface('stone'));
  function bind(effect,m,uv,elevation){
    if(elevation){
      effect.setFloat('modern',elevation.modern.value);
      effect._bindTexture('grain',upload(elevation.grain.value));
    }
    effect.setFloat2('surface',m.metalness??0,m.roughness??(m.transparent ? .24 : .83));
    if(!uv)return;
    const map=m.map;
    effect._bindTexture('albedo',upload(map));
    effect._bindTexture('micro',micro);
    effect._bindTexture('relief',upload(m.normalMap));
    effect._bindTexture('roughMap',upload(m.roughnessMap));
    effect.setFloat4('mapping',map.repeat.x,map.repeat.y,map.offset.x,map.offset.y);
    effect.setFloat4('detail',m.normalMap?m.normalScale.x:0,m.normalMap?m.normalScale.y:0,
      +!!m.roughnessMap,+(map.colorSpace===SRGBColorSpace));
    effect.setFloat('cutout',m.alphaTest||0);
  }
  return {bind,environment,upload};
}
