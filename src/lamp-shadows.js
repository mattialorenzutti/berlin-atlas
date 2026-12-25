import * as THREE from 'three';
import {columns} from './berlin-columns.js';
import {lamps} from './promenade.js';

// In the hall frame. Each static luminaire projects nearby triangles onto
// its own pavement plane. Blockers only remove the contribution of that lamp.
export const sources=[
  ...columns.map(([x,z,a])=>({x,z,y:6.13,floor:.54,dx:Math.sin(a)*2,dz:Math.cos(a)*2,width:6,power:.65})),
  ...lamps.map(([x,z])=>({x,z,y:7.32,floor:.65,dx:0,dz:0,width:7.5,power:.63}))
];
for(let x=39;x<=93;x+=9)for(const z of [294,302])
  sources.push({x,z,y:2.88,floor:.52,dx:0,dz:0,width:3.9,power:.62});

const left=-248,top=188,width=464,height=296;
export const lampBounds=new THREE.Vector4(left,top,width,height);

// Clip to the light's footprint and fill both triangle windings.
function triangle(mask,size,a,b,c){
  const min=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y)));
  const max=Math.min(size-1,Math.floor(Math.max(a.y,b.y,c.y)));
  for(let y=min;y<=max;y++){
    let lo=size,hi=-1;
    for(let i=0;i<3;i++){
      const u=i===0?a:i===1?b:c,v=i===0?b:i===1?c:a;
      if((u.y>y)===(v.y>y))continue;
      const x=u.x+(v.x-u.x)*(y-u.y)/(v.y-u.y);
      lo=Math.min(lo,x);hi=Math.max(hi,x);
    }
    if(hi>=lo)mask.fill(1,y*size+Math.ceil(lo),y*size+Math.floor(hi)+1);
  }
}

function casters(root,animated){
  const list=[];
  root.traverse(mesh=>{
    if(!mesh.userData.lampCaster)return;
    const g=mesh.geometry;
    if(Array.isArray(mesh.userData.lampCaster)){
      for(const part of mesh.userData.lampCaster)if(!animated || !part.walker)list.push({...part,g,index:mesh.userData.lampIndex,matrix:mesh.matrix});
      return;
    }
    if(!g.boundingBox)g.computeBoundingBox();
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++){
      const matrix=new THREE.Matrix4();
      if(mesh.isInstancedMesh)mesh.getMatrixAt(i,matrix);
      const bounds=g.boundingBox.clone().applyMatrix4(matrix);
      if(bounds.max.y<.69 || bounds.min.y>7.2)continue;
      list.push({matrix,bounds,g});
    }
  });
  return list;
}

function project(mask,size,scale,light,items){
  const {x,z,y,floor}=light,reach=size/(2*scale);
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone();
  for(const {g,matrix,bounds,start=0,end,index=g.index} of items){
    if(bounds.min.x>x+reach || bounds.max.x<x-reach ||
       bounds.min.z>z+reach || bounds.max.z<z-reach || bounds.min.y>=y)continue;
    const {position}=g.attributes;
    const read=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(matrix);
    for(let i=start;i<(end??index?.count??position.count);i+=3){
      read(a,i);read(b,i+1);read(c,i+2);
      if(Math.max(a.y,b.y,c.y)<=floor+.04 || Math.min(a.y,b.y,c.y)>=y)continue;
      for(const v of [a,b,c]){
        const k=scale*(y-floor)/Math.max(.08,y-v.y);
        v.x=size/2-.5+(v.x-x)*k;
        v.y=size/2-.5+(v.z-z)*k;
      }
      triangle(mask,size,a,b,c);
    }
  }
}

export function bakeLampLight(root,compact,lights=sources,animated=false){
  const scale=compact?4:6,w=width*scale,h=height*scale;
  const data=new Uint8Array(w*h),items=casters(root,animated);
  const size=32*scale,mask=new Uint8Array(size*size);
  for(const light of lights){
    mask.fill(0);
    project(mask,size,scale,light,items);
    const {x,z,dx,dz,power,width:radius}=light;
    const x0=Math.round((x-left)*scale)-size/2,y0=Math.round((z-top)*scale)-size/2;
    for(let j=Math.max(1,-y0);j<Math.min(size-1,h-y0);j++){
      const v=((j+.5-size/2)/scale-dz)/radius;
      for(let i=Math.max(1,-x0);i<Math.min(size-1,w-x0);i++){
        const u=((i+.5-size/2)/scale-dx)/radius;
        const r=u*u+v*v;
        if(r>4)continue;
        const k=j*size+i;
        const blocked=(4*mask[k]+mask[k-1]+mask[k+1]+mask[k-size]+mask[k+size])*.125;
        const id=(j+y0)*w+x0+i;
        data[id]=Math.min(255,data[id]+Math.round(200*power*(Math.exp(-r)-.018)*(1-.94*blocked)));
      }
    }
  }
  const texture=new THREE.DataTexture(data,w,h,THREE.RedFormat);
  texture.magFilter=THREE.LinearFilter;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
