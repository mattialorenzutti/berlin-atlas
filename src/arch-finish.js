import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ARCH_DISTANCE} from './alignment.js';
import {buildTriumphbogen} from './triumphbogen.js';
import {buildArchSculpture} from './arch-sculpture.js';
import {stoneUV,bronzeMap} from './architectural-finishes.js';
import {relief} from './plaza-light.js';

// The joints are cut into the shell. Apply a continuous, unjointed stone
// grain here to avoid superimposing the much smaller façade courses.
function stone(){
  const size=384,data=new Uint8Array(size*size*4);
  let seed=314;
  const wave=t=>Math.sin(2*Math.PI*t);
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const u=(i%size)/size,v=Math.floor(i/size)/size;
    const drift=.11*wave(u+2*v)+.04*wave(3*u-v);
    const vein=wave(8*v+drift)+.65*wave(27*v+u+drift*4)+.34*wave(64*v+2*u+drift*5);
    const grain=seed/4294967296;
    const c=231+vein*3+grain*10-(grain<.035?34:0);
    data.set([c+4,c+1,c-5,255],i*4);
  }
  const map=new T.DataTexture(data,size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}

// Bake the throw of opposing uplights onto the actual tessellated surfaces.
// No transparent billboard crosses the void or illuminates the roof.
function wash(geometry,bronze){
  const {position:p,normal:n,color:c}=geometry.attributes;
  const overlay=new T.BufferGeometry().setAttribute('position',p);
  const rgb=new Uint8Array(p.count*3);
  const beam=x=>Math.exp(-x*x);
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),v=Math.abs(p.getZ(i)-ARCH_DISTANCE),y=p.getY(i);
    const inner=x<45 && v<54 && y<86;
    const spot=inner?(.23+.48*beam((v-34)/13)+.28*beam(v/9)):
      v>52?(.25+.65*beam((x-72)/11)+.5*beam((x-47)/7)):
      (.17+.36*beam((v-32)/10)+.34*beam(v/9));
    // Blend the two beams above the spring, where radial voussoirs
    // and straight courses have different triangulations.
    const throwLevel=v>52 && !inner?T.MathUtils.lerp(spot,.41,T.MathUtils.smoothstep(y,35,67)):spot;
    const k=bronze ? .27 : Math.max(0,throwLevel*(.39+.46*beam((y-16)/24))*(1-.75*Math.max(0,n.getY(i))));
    const b=Math.min(255,Math.round(135*k*(.35+.85*c.getX(i))));
    rgb.set([b,b*.63,b*.32],i*3);
  }
  overlay.setAttribute('color',new T.BufferAttribute(rgb,3,true));
  const lamp=new T.Mesh(overlay,new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    vertexColors:true,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  lamp.userData.noSunCast=true;lamp.raycast=()=>{};
  return lamp;
}

export function archFinish(parent,shaded,plain){
  const stoneParts=[],cast=[];
  const add=(...args)=>stoneParts.push(shaded(...args));
  const box=(x,y,z,w,h,d,t)=>add(new T.BoxGeometry(w,h,d),x,y,z,t);
  const drum=(x,y,z,r,h,t,n=32)=>add(new T.CylinderGeometry(r,r,h,n),x,y,z,t);
  buildTriumphbogen({add,box});
  buildArchSculpture({add,box,drum,bronze:(...args)=>cast.push(shaded(...args))});
  function surface(parts,metal){
    // Relief meshes include custom shapes without stock UVs.
    for(const part of parts)part.deleteAttribute('uv');
    const geo=mergeGeometries(parts);
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    stoneUV(geo,metal?2.5:8,metal?3:5);
    const map=metal?bronzeMap():stone();
    const mat=new T.MeshBasicMaterial({map,vertexColors:true});
    mat.sunlit=new T.MeshStandardMaterial({map,vertexColors:true,...relief(map,metal?.022:.035),
      metalness:metal?.46:0,roughness:metal?.52:.82});
    const mesh=new T.Mesh(geo,plain),light=wash(geo,metal);
    mesh.name=metal?'Triumphbogen · sculpture':'Triumphbogen · masonry';
    light.name=mesh.name+' · light';
    light.visible=false;
    mesh.add(light);parent.add(mesh);
    return {mesh,light,mat};
  }
  const surfaces=[surface(stoneParts,false),surface(cast,true)];
  let modern=false;
  return {
    finish(year,textured){
      modern=year===2026;
      surfaces.forEach(({mesh,mat},i)=>{
        mat.color.set(i?(modern?0x628f81:0x997346):(modern?0xe1dbce:0xfff3db));
        mat.sunlit.color.copy(mat.color);
        mesh.material=textured?mat:plain;
      });
    },
    light(setting){
      for(const {light} of surfaces){
        light.visible=setting==='night'||setting==='late';
        light.material.color.set(modern?0xc2eaff:0xffdeb5);
        light.material.opacity=setting==='late'?.12:modern?.97:.58;
      }
    }
  };
}
