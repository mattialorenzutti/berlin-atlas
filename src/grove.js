import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surface} from './street.js';
import {relief} from './plaza-light.js';

// Illustrative habits, not an inventory. Dimensions are metres at unit scale.
const species=[
  {name:'Lime',height:12,width:3.9,tint:'#809c43',taper:.58},
  {name:'Plane',height:13,width:4.6,tint:'#93a84f',taper:.19},
  {name:'Oak',height:10.8,width:4.7,tint:'#607e3a',taper:.12},
  {name:'Maple',height:10.6,width:3.7,tint:'#799444',taper:.36}
];
const tau=2*Math.PI;
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// A cutout spray with overlapping leaves. Keep neighbouring texels green
// even outside the mask so the mip levels have no dark outline.
function leafSpray(){
  const n=128,pixels=new Uint8Array(n*n*4),rnd=random(1066);
  for(let i=0;i<pixels.length;i+=4)pixels.fill(178,i,i+3);
  for(let j=0;j<264;j++){
    const a=rnd()*tau,r=Math.sqrt(rnd())*55;
    const cx=64+Math.cos(a)*r,cy=64+Math.sin(a)*r;
    const t=a+rnd()*2,s=Math.sin(t),c=Math.cos(t);
    const len=3.2+3.7*rnd(),tone=143+Math.floor(111*rnd());
    for(let y=Math.floor(cy)-8;y<=cy+8;y++)for(let x=Math.floor(cx)-8;x<=cx+8;x++){
      const u=((x-cx)*c+(y-cy)*s)/len,v=((y-cy)*c-(x-cx)*s)/(len*.56);
      if(Math.abs(u)**1.6+v*v>1)continue;
      const k=4*(y*n+x);
      pixels.fill(Math.min(255,tone+(v>0?12:-12)),k,k+3);
      pixels[k+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function lawnTexture(){
  const n=256,grass=new Uint8ClampedArray(n*n*4),rnd=random(310);
  const wave=(u,v)=>Math.sin(u*tau+Math.cos(v*tau));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,k=4*(y*n+x);
    const patch=wave(2*u+v,3*v)+.48*wave(7*v,5*u)+.27*wave(u*11+7*v,4*u);
    const value=201+patch*12+54*(rnd()-.5);
    grass[k]=value+9*patch;
    grass[k+1]=value;
    grass[k+2]=value-8*patch;
    grass[k+3]=255;
  }
  const map=new THREE.DataTexture(new Uint8Array(grass.buffer),n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/18,1/18);
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

const up=new THREE.Vector3(0,1,0);
function limb(a,b,base,tip,sides){
  const axis=b.clone().sub(a);
  const geometry=new THREE.CylinderGeometry(tip,base,axis.length(),sides,1,true);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*axis.length()*.58);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
  const mid=a.clone().lerp(b,.5);
  return geometry.translate(mid.x,mid.y,mid.z);
}

function prototypeTree(type,level){
  const {height:h,width:w,taper}=species[type];
  const branches=[],leaves=[],rnd=random(199+type),jitter=random(2026+type);
  const point=(a,r,y)=>new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  const base=point(0,0,0),fork=point(.3,.11+type*.036,2.75);
  branches.push(limb(base,fork,.27,.19,level===0?10:6),
    limb(fork,point(1,.22,h*.91),.2,.035,6));
  if(level===0)for(let j=0;j<6;j++)
    branches.push(limb(point(j*1.05,.48,0),point(j*1.05,.13,.82),.115,.08,5));
  function spray(p,r,azimuth){
    const g=new THREE.PlaneGeometry(r,r);
    const normal=g.attributes.normal;
    const shade=new Float32Array(normal.count*3);
    g.rotateX((jitter()-.5)*2.4).rotateY(azimuth);
    // Bend normals towards the outside of the crown, away from flat cards.
    const outward=p.clone().sub(new THREE.Vector3(0,h*.65,0)).normalize();
    for(let i=0;i<normal.count;i++){
      const v=new THREE.Vector3().fromBufferAttribute(normal,i);
      v.lerp(outward,.58).normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
      shade.fill(.49+.57*p.y/h+.21*jitter(),i*3,i*3+3);
    }
    g.setAttribute('color',new THREE.BufferAttribute(shade,3));
    leaves.push(g.translate(p.x,p.y,p.z));
  }
  for(let i=0;i<17;i++){
    const t=i/16,a=i*2.4+rnd()*.87;
    const radius=w*(.67+.35*rnd())*(1-t*t*t*.75)*(1-t*taper);
    const y=4.12+(h-5.48)*t;
    const root=fork.clone().lerp(point(1,.22,h*.91),t*.84);
    const joint=point(a-.26,radius*.49,y-.62);
    const tip=point(a,radius*.84,y+.38*rnd());
    if(level<2){
      branches.push(limb(root,joint,.104-.052*t,.059,5),limb(joint,tip,.061,.024,5));
    }
    if(level===2){
      if(i%2===0){
        const g=new THREE.IcosahedronGeometry(1,0);
        g.scale(2.42,2.36,2.42).translate(tip.x*.76,tip.y,tip.z*.76);
        g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.38+t*.41),3));
        leaves.push(g);
      }
      continue;
    }
    for(let k=-1;k<=1;k++){
      const end=point(a+k*.44,radius*(.52+rnd()*.58),y+.8*rnd());
      if(level===0)branches.push(limb(k===0?tip:joint,end,.042,.012,4));
      const count=level===0 ? 7 : 3;
      for(let j=0;j<count;j++){
        const angle=jitter()*tau;
        const offset=point(angle,jitter()*1.18,(jitter()-.5)*1.85);
        spray(end.clone().add(offset),level===0 ? 1.31+.77*jitter() : 2.75,angle+j*2.4);
      }
    }
  }
  return [mergeGeometries(branches),mergeGeometries(leaves)];
}

export function groveLevel(distance){
  return distance<80 ? 0 : distance<300 ? 1 : 2;
}

export function plantGrove(group,positions){
  const bark=surface('wood'),spray=leafSpray(),wind={value:0};
  const wood=new THREE.MeshBasicMaterial({color:'#78614c',map:bark});
  wood.sunlit=new THREE.MeshStandardMaterial({color:wood.color,map:bark,roughness:.95,...relief(bark,.032)});
  const foliage=new THREE.MeshBasicMaterial({map:spray,alphaTest:.425,side:THREE.DoubleSide,vertexColors:true});
  foliage.sunlit=new THREE.MeshStandardMaterial({map:spray,alphaTest:.425,side:THREE.DoubleSide,vertexColors:true,roughness:.89});
  foliage.sunlit.onBeforeCompile=shader=>{
    shader.uniforms.breeze=wind;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=instanceMatrix[3].x+position.y*.63+position.z;
      transformed.x+=.045*sin(breeze+phase)*smoothstep(3.,10.,position.y);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        float through=max(0.,-dot(normal,directionalLights[0].direction));
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*through*.17;
      #endif
      #include <opaque_fragment>
    `);
  };
  const distant=new THREE.MeshBasicMaterial({vertexColors:true});
  distant.sunlit=new THREE.MeshLambertMaterial({vertexColors:true});
  const rnd=random(73);
  const trees=positions.map(([x,z],i)=>{
    const type=(i+Math.floor(i/9))%4;
    const scale=.87+rnd()*.22;
    const matrix=new THREE.Matrix4().makeRotationY(rnd()*tau)
      .scale(new THREE.Vector3(scale,scale*(.94+rnd()*.15),scale)).setPosition(x,.55,z);
    return {type,x,z,matrix,tint:new THREE.Color(species[type].tint).multiplyScalar(.84+rnd()*.38),level:-1};
  });
  const batches=species.map(({name},type)=>[0,1,2].map(level=>{
    const capacity=trees.filter(t=>t.type===type).length;
    return prototypeTree(type,level).map((g,j)=>{
      const mesh=new THREE.InstancedMesh(g,j===0?wood:level===2?distant:foliage,capacity);
      mesh.name=name+' '+(j?'crown':'trunk')+' '+level;
      mesh.visible=false;
      mesh.count=0;
      group.add(mesh);
      return mesh;
    });
  }));
  function update(local){
    let changed=false,near=false;
    for(const tree of trees){
      const distance=Math.hypot(local.x-tree.x,local.z-tree.z,local.y-6);
      const level=groveLevel(distance);
      if(level!==tree.level){changed=true;tree.level=level}
      if(distance<55)near=true;
    }
    if(!changed)return near;
    for(const mesh of group.children)mesh.count=0;
    for(const tree of trees){
      const [trunk,crown]=batches[tree.type][tree.level];
      trunk.setMatrixAt(trunk.count++,tree.matrix);
      crown.setMatrixAt(crown.count,tree.matrix);
      crown.setColorAt(crown.count++,tree.tint);
    }
    for(const mesh of group.children){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    return near;
  }
  const plainWood=new THREE.MeshBasicMaterial({color:'#705e4c'});
  function setMaterials(enabled){
    for(const levels of batches)for(const [trunk] of levels)trunk.material=enabled ? wood : plainWood;
  }
  return {update,wind,setMaterials};
}
