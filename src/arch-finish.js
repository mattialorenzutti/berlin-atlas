import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ARCH_DISTANCE} from './alignment.js';
import {buildTriumphbogen,triumphbogen} from './triumphbogen.js';
import {buildArchSculpture} from './arch-sculpture.js';
import {stoneUV,bronzeMap} from './architectural-finishes.js';
import {relief} from './plaza-light.js';

const wave=t=>Math.sin(2*Math.PI*t);
const finishes=new Map();

// The archived plaster models establish the forms. The grain, colour and
// weathering are illustrative finishes for the two years of the simulation.
// The joints are already cut into the shell, so the textures stay unjointed.
function swatch(metal,modern){
  const size=256,data=new Uint8ClampedArray(size*size*4);
  let seed=314;
  for(let j=0;j<size;j++){
    for(let i=0;i<size;i++){
      const u=i/size,v=j/size,k=4*(j*size+i);
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const grain=seed/4294967296;
      const drift=.19*wave(u+2*v)+.08*wave(3*u-v);
      const flecks=wave(31*u+17*v+drift)*wave(23*v-11*u);
      if(metal){
        const cast=222+6*wave(9*u+4*v+drift)+4*flecks+14*(grain-.5);
        data.set([cast+6,cast,cast-9,255],k);
      }else{
        const mineral=wave(7*v+2*u+drift)+.45*wave(19*v+3*u+drift*2);
        const runoff=wave(5*u+.15*wave(v))*wave(2*v+u)+.4*wave(13*u+v+drift);
        const stain=modern?Math.max(0,runoff+.28)*22:0;
        const pores=(grain<.052 && flecks>.1?18:0)+Math.max(0,flecks-.4)*12;
        const tone=239+mineral*4+(grain-.5)*10-pores-stain;
        data.set([tone+3,tone+1,tone-3+stain*.17,255],k);
      }
    }
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}

function finishMaterial(metal,modern){
  const key=Number(metal)*2+Number(modern);
  if(finishes.has(key))return finishes.get(key);
  const map=metal && modern?bronzeMap():swatch(metal,modern);
  const color=metal?(modern?0x7a9a87:0x9f7b55):(modern?0xeee9df:0xfff4e2);
  const mat=new T.MeshBasicMaterial({map,color,vertexColors:true});
  mat.sunlit=new T.MeshStandardMaterial({map,color,vertexColors:true,
    ...relief(map,metal?.022:modern?.042:.034),
    metalness:metal?(modern?.32:.52):0,roughness:metal?(modern?.68:.45):modern?.91:.81});
  finishes.set(key,mat);
  return mat;
}

function archUV(geometry,metal,vault){
  const {position,normal}=geometry.attributes;
  const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
  geometry.setAttribute('uv',uv);
  stoneUV(geometry,metal?2.5:9,metal?3:6);
  if(!vault)return;
  // Unwrap the barrel along its centreline. Cross-cut edges keep the planar
  // projection, as do the narrow radial step faces between coffers.
  const {spring,span}=triumphbogen;
  for(let i=0;i<position.count;i+=3){
    const x=position.getX(i),y=position.getY(i)-spring;
    const dot=x*normal.getX(i)+y*normal.getY(i);
    if(Math.abs(dot)<.9*Math.hypot(x,y))continue;
    for(let j=i;j<i+3;j++){
      const angle=Math.atan2(Math.max(0,position.getY(j)-spring),position.getX(j));
      uv.setXY(j,(position.getZ(j)-ARCH_DISTANCE)/9,angle*span/12);
    }
  }
}

// UVs are projected per triangle. Only reuse a corner after projection,
// when its normal, stone grain and lighting are identical too. One cached
// vertex per slot bounds the work even for coincident decorative faces.
function indexSurface(geometry){
  const {position,normal,color,uv}=geometry.attributes;
  const p=position.array,n=normal.array,c=color.array,t=uv.array;
  const slots=new Int32Array(65536).fill(-1),index=new Uint32Array(position.count);
  let count=0;
  for(let i=0;i<index.length;i++){
    const a=i*3,b=i*2;
    const key=(Math.imul(p[a]*1000,73856093)^Math.imul(p[a+1]*1000,19349663)^Math.imul(p[a+2]*1000,83492791))&65535;
    const last=slots[key],u=last*3,v=last*2;
    if(last>=0 && p[a]===p[u] && p[a+1]===p[u+1] && p[a+2]===p[u+2] &&
      n[a]===n[u] && n[a+1]===n[u+1] && n[a+2]===n[u+2] &&
      c[a]===c[u] && c[a+1]===c[u+1] && c[a+2]===c[u+2] &&
      t[b]===t[v] && t[b+1]===t[v+1]){
      index[i]=last;
    }else{
      index[i]=slots[key]=count;
      position.copyAt(count,position,i);
      normal.copyAt(count,normal,i);
      color.copyAt(count,color,i);
      uv.copyAt(count,uv,i);
      count++;
    }
  }
  for(const [key,attribute] of Object.entries(geometry.attributes)){
    const size=attribute.itemSize;
    geometry.setAttribute(key,new T.BufferAttribute(attribute.array.slice(0,count*size),size));
  }
  geometry.setIndex(new T.BufferAttribute(index,1));
}

// Bake the throw of opposing uplights onto the actual tessellated surfaces.
// No transparent billboard crosses the void or illuminates the roof.
function wash(geometry,bronze){
  const {position:p,normal:n,color:c}=geometry.attributes;
  const overlay=new T.BufferGeometry().setAttribute('position',p).setIndex(geometry.index);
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
  const stoneParts=[],cast=[],figures=[];
  const add=(...args)=>stoneParts.push(shaded(...args));
  const box=(x,y,z,w,h,d,t)=>add(new T.BoxGeometry(w,h,d),x,y,z,t);
  const drum=(x,y,z,r,h,t,n=32)=>add(new T.CylinderGeometry(r,r,h,n),x,y,z,t);
  buildTriumphbogen({add,box});
  buildArchSculpture({add,box,drum,figure:(...args)=>figures.push(shaded(...args)),
    bronze:(...args)=>cast.push(shaded(...args))});
  // Keep the carved panels and pier profiles at every scale. Put only the
  // figures at the end of the shared buffer, including in the night wash.
  const structure=stoneParts.reduce((n,g)=>n+g.attributes.position.count,0);
  function surface(parts,metal){
    for(const part of parts){
      const vault=part.name==='Triumphbogen · vault field'||part.name==='Triumphbogen · vault rim';
      archUV(part,metal,vault);
    }
    const geo=mergeGeometries(parts);
    indexSurface(geo);
    const mesh=new T.Mesh(geo,plain),light=wash(geo,metal);
    mesh.name=metal?'Triumphbogen · sculpture':'Triumphbogen · masonry';
    light.name=mesh.name+' · light';
    light.visible=false;
    mesh.add(light);parent.add(mesh);
    return {mesh,light,metal};
  }
  const surfaces=[surface(stoneParts.concat(figures),false),surface(cast,true)];
  const stone=surfaces[0],eye=new T.Vector3(),centre=new T.Vector3(0,17,ARCH_DISTANCE);
  let detailed=true;
  let modern=false,lighting;
  function updateLight(){
    for(const {light} of surfaces){
      light.visible=lighting==='night'||lighting==='late';
      light.material.color.set(modern?0xc2eaff:0xffdeb5);
      light.material.opacity=lighting==='late'?.12:modern?.97:.58;
    }
  }
  return {
    update(camera){
      parent.worldToLocal(camera.getWorldPosition(eye));
      // A narrower field of view resolves the same carving farther away.
      const reach=420*camera.zoom/Math.tan(camera.fov*Math.PI/360);
      const near=eye.distanceTo(centre)<reach*(detailed?1.12:1);
      if(near===detailed)return;
      detailed=near;
      const count=near?Infinity:structure;
      stone.mesh.geometry.setDrawRange(0,count);
      stone.light.geometry.setDrawRange(0,count);
    },
    finish(year,textured){
      modern=year===2026;
      for(const {mesh,metal} of surfaces)mesh.material=textured?finishMaterial(metal,modern):plain;
      updateLight();
    },
    light(setting){
      lighting=setting;
      updateLight();
    }
  };
}
