import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pilotGenus} from './pilot-trees.js';
import {relief} from './plaza-light.js';

// Genus-level silhouettes. The first four retain the original deterministic
// mix where there is neither a municipal record nor a planting design.
const species=[
  {genus:'Tilia',name:'Lime',height:12,width:3.9,tint:'#91ad53',taper:.58,fork:2.65,bark:0xaa9783},
  {genus:'Platanus',name:'Plane',height:13,width:4.6,tint:'#809e5e',taper:.19,fork:3.28,bark:0xbdb59a,spread:t=>.68+.41*Math.sin(t*2.4)},
  {genus:'Quercus',name:'Oak',height:10.8,width:4.7,tint:'#54743f',taper:.12,fork:2.43,bark:0x8b7867,spread:t=>1.08-.2*t},
  {genus:'Acer',name:'Maple',height:10.6,width:3.7,tint:'#829443',taper:.36,fork:2.91,bark:0xa88e75},
  {genus:'Fagus',name:'Beech',height:14,width:5.2,tint:'#587e49',taper:.06,fork:3.1,bark:0xb7b4aa,
    spread:t=>.76+.36*Math.sin(Math.PI*t),tuft:1.12},
  {genus:'Carpinus',name:'Hornbeam',height:12.7,width:3.3,tint:'#789a40',taper:.61,fork:2.45,bark:0xaba899,
    spread:t=>.88+.23*Math.sin(4*t),tuft:.91},
  {genus:'Fraxinus',name:'Ash',height:12,width:4.15,tint:'#92ad67',taper:.13,fork:3.65,bark:0x96948a,
    spread:t=>.56+.62*Math.sin(2.6*t),tuft:.79},
  {genus:'Ulmus',name:'Elm',height:13,width:4.3,tint:'#668843',taper:.12,fork:3.5,bark:0x8f806f,
    spread:t=>.47+.98*t},
  {genus:'Betula',name:'Birch',height:13.4,width:3.5,tint:'#9eb96a',taper:.6,fork:3.1,bark:0xe3dfd5,
    spread:t=>.67+.47*Math.sin(3.7*t),tuft:.74},
  {genus:'Pinus',name:'Pine',height:13.8,width:3.3,tint:'#406458',taper:.79,fork:4.3,bark:0x8c674e,
    spread:t=>1+.16*Math.cos(t*6*Math.PI),tuft:.74},
  {genus:'Aesculus',name:'HorseChestnut',height:12.3,width:4.5,tint:'#64853e',taper:.18,fork:2.5,bark:0x938474,
    spread:t=>.77+.42*Math.sin(3.35*t),tuft:1.15}
];
const byGenus=new Map(species.map((s,i)=>[s.genus,i]));
const palette=species.map(s=>new THREE.Color(s.tint));
const barkPalette=species.map(s=>new THREE.Color(s.bark));
const tau=2*Math.PI;
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Use the inventory's decimetre precision even after a trip through
// Float32 instance matrices. Mix both axes so regular rows do not cycle.
export function streetHabit(x,z,tint=new THREE.Color(),fixedType){
  let seed=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663);
  seed=Math.imul(seed^(seed>>>16),0x45d9f3b);
  seed=(seed^(seed>>>16))>>>0;
  const type=fixedType??seed%4;
  const warmth=((seed>>>8)&255)/255-.5;
  tint.copy(palette[type]).multiplyScalar(.79+.43*(seed>>>24)/255);
  tint.r*=1+.38*warmth;
  tint.b*=1-.44*warmth;
  return {type,seed,tint};
}

// Only the municipal layer uses world coordinates and surveyed genera.
export function municipalHabit(x,z,tint){
  return streetHabit(x,z,tint,byGenus.get(pilotGenus(x,z)));
}

// Forked twigs meet at the centre of each spray. Keep the outer texels
// coloured under zero alpha so distant mip levels retain their leaf colour.
function leafSpray(cluster=false){
  const n=256,pixels=new Uint8ClampedArray(n*n*4),rnd=random(1066);
  for(let i=0;i<pixels.length;i+=4)pixels.fill(186,i,i+3);
  function mark(x,y,tone,warmth=0){
    if(x<0 || y<0 || x>=n || y>=n)return;
    const k=4*(y*n+x);
    pixels[k]=tone+warmth;pixels[k+1]=tone;pixels[k+2]=tone*.96-warmth;pixels[k+3]=255;
  }
  function leaf(x,y,a){
    const dx=Math.cos(a),dy=Math.sin(a),r=(cluster?6:7.5)+7*rnd(),width=.36+.32*rnd();
    const tone=153+91*rnd(),cx=x+dx*r,cy=y+dy*r;
    const warmth=(rnd()-.5)*38,curve=.31*(rnd()-.5);
    for(let j=Math.floor(cy-r);j<=cy+r;j++)for(let i=Math.floor(cx-r);i<=cx+r;i++){
      const u=((i-cx)*dx+(j-cy)*dy)/r;
      const v=((j-cy)*dx-(i-cx)*dy)/(width*r)-curve*(1-u*u);
      if(Math.abs(u)**1.4+v*v>1-.16*u)continue;
      const midrib=Math.abs(v)<.085?22:v>0?9:-10;
      mark(i,j,tone+midrib-12*Math.abs(v)+10*u,warmth);
    }
  }
  if(cluster){
    // Dense overlapping tufts keep an irregular edge even in the smaller mip levels.
    for(let i=0;i<54;i++){
      const a=i*2.4,r=Math.sqrt(rnd())*(91+10*Math.sin(5*a)),x=128+r*Math.cos(a),y=128+r*Math.sin(a);
      for(let j=0;j<22;j++)leaf(x+32*(rnd()-.5),y+32*(rnd()-.5),rnd()*tau);
    }
    for(let y=125;y<=131;y++)for(let x=125;x<=131;x++)mark(x,y,219);
  }else for(let i=0;i<19;i++){
    const a=i*2.4+.35*rnd(),len=59+42*rnd(),bend=rnd()-.5;
    let x=128,y=128;
    for(let j=0;j<len;j++){
      const angle=a+bend*j/len;
      x+=Math.cos(angle);y+=Math.sin(angle);
      mark(Math.floor(x),Math.floor(y),83,39);
      if(j>11 && j%6===0)leaf(x,y,angle+(j%12?1:-1)*(.58+.83*rnd()));
    }
    leaf(x,y,a+bend);
  }
  const map=new THREE.DataTexture(new Uint8Array(pixels.buffer),n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Interrupted furrows and patches of lichen. Integer wave counts wrap
// the fissures across both seams, including the base of each branch.
function barkTexture(){
  const width=256,data=new Uint8ClampedArray(width*width*4);
  const rnd=random(83);
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const k=4*(y*width+x),u=tau*x/width,v=tau*y/width;
    const warp=Math.sin(2*v+3*u)+.57*Math.sin(4*v-u)+.17*Math.sin(9*v+5*u);
    const ridge=u*21+1.7*warp+1.4*Math.sin(7*u+v);
    const gap=.65+.35*Math.sin(3*v+7*u+warp);
    const crack=Math.pow(.5+.5*Math.cos(ridge),6)*gap;
    const flake=Math.sin(1.9*warp+v*4+u*3)+.56*Math.sin(11*u-7*v);
    const moss=THREE.MathUtils.smoothstep(flake+.37*rnd(),.73,1.4);
    const value=184-91*crack+12*Math.sin(3*ridge+v)+13*Math.sin(ridge+v)+46*(rnd()-.5);
    data[k]=value+13*moss;
    data[k+1]=value+29*moss;
    data[k+2]=value+18*moss;
    data[k+3]=255;
  }
  const map=new THREE.DataTexture(new Uint8Array(data.buffer),width,width);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.colorSpace=THREE.SRGBColorSpace;
  map.needsUpdate=true;
  return {map,...relief(map,.048)};
}

const up=new THREE.Vector3(0,1,0);
function limb(a,b,base,tip,sides){
  const axis=b.clone().sub(a);
  const geometry=new THREE.CylinderGeometry(tip,base,axis.length(),sides,1,true);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*axis.length()*.42);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
  const mid=a.clone().lerp(b,.5);
  return geometry.translate(mid.x,mid.y,mid.z);
}

// Keep a single tapered surface through the shoulder and elbow. Rings
// 2 and 4 land on the control points where smaller branches attach.
function bough(root,elbow,joint,tip,thickness){
  const path=new THREE.CatmullRomCurve3([root,elbow,joint,tip]);
  const g=new THREE.CylinderGeometry(1,1,1,6,6,true);
  const {position,normal,uv}=g.attributes;
  const radius=[thickness,.5*(thickness+.088),.088,.074,.06,.042,.024];
  const dir=new THREE.Vector3(),turn=new THREE.Quaternion(),last=root.clone();
  let distance=0;
  for(let j=0;j<=6;j++){
    const p=path.getPoint(j/6);
    distance+=p.distanceTo(last);
    last.copy(p);
    turn.setFromUnitVectors(up,path.getTangent(j/6));
    for(let i=0;i<=6;i++){
      const k=(6-j)*7+i;
      dir.fromBufferAttribute(normal,k).applyQuaternion(turn);
      normal.setXYZ(k,dir.x,dir.y,dir.z);
      dir.multiplyScalar(radius[j]).add(p);
      position.setXYZ(k,dir.x,dir.y,dir.z);
      uv.setXY(k,i/6,distance*.42);
    }
  }
  return g;
}

// A continuous buttressed base avoids visible seams where the roots
// meet the trunk. The upper rings converge on the same fork at every LOD.
function bole(type,fork){
  const rings=[0,.085,.21,.43,.82,1.3,1.85,2.3,fork.y],sides=30;
  const g=new THREE.CylinderGeometry(1,1,1,sides,rings.length-1,true);
  const {position,uv}=g.attributes;
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),angle=u*tau;
    const y=rings[Math.round(uv.getY(i)*(rings.length-1))],t=y/fork.y;
    const root=Math.pow(.5+.5*Math.sin(angle*5+type+.65*Math.sin(3*angle)),3);
    const radius=.204+.051*(1-t)+.023*Math.sin(3*angle+type+y)
      +(.09+.23*root)*Math.exp(-4.3*y)+.009*Math.sin(angle*11+y);
    const bend=.064*Math.sin(t*Math.PI*1.85)*Math.sin(t*Math.PI);
    position.setXYZ(i,fork.x*t+bend+radius*Math.sin(angle),y,
      fork.z*t+.041*Math.sin(t*Math.PI)+radius*Math.cos(angle));
    uv.setXY(i,u,y*.42);
  }
  g.computeVertexNormals();
  return g;
}

function prototypeTree(type,level){
  const {height:h,width:w,taper,fork:forkHeight,spread,tuft=1}=species[type];
  const branches=[],leaves=[],rnd=random(199+type),jitter=random(2026+type);
  const point=(a,r,y)=>new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
  const base=point(0,0,0),fork=point(.3,.11+type*.036,forkHeight);
  branches.push(level===0?bole(type,fork):limb(base,fork,.27,.19,6),
    limb(fork,point(1,.22,h*.91),.21,.035,8));
  function spray(p,r,azimuth,tilt){
    r*=tuft;
    const divisions=level===0?2:1;
    const g=new THREE.PlaneGeometry(r,r,divisions,divisions);
    if(level===0){
      const pos=g.attributes.position;
      for(let j=0;j<pos.count;j++){
        pos.setZ(j,-.26*(pos.getX(j)**2+pos.getY(j)**2)/r);
      }
      g.computeVertexNormals();
    }
    const normal=g.attributes.normal;
    const shade=new Float32Array(normal.count*3);
    g.rotateX(tilt??(jitter()-.5)*2.4).rotateY(azimuth);
    // Bend normals towards the outside of the crown, away from flat cards.
    const outward=p.clone().sub(new THREE.Vector3(0,h*.65,0)).normalize();
    for(let i=0;i<normal.count;i++){
      const v=new THREE.Vector3().fromBufferAttribute(normal,i);
      const pos=g.attributes.position;
      v.multiplyScalar(.24).addScaledVector(outward,.68)
        .addScaledVector(new THREE.Vector3().fromBufferAttribute(pos,i),.52/r).normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
      // Bake a little occlusion into the crown interior. Exposed tips are
      // brighter and slightly more yellow, including in the cheaper LODs.
      const exposure=THREE.MathUtils.clamp(.66*p.y/h+.48*Math.hypot(p.x,p.z)/w+.15*v.y,0,1);
      const light=.41+.86*exposure+.16*jitter();
      shade.set([light*(.76+.29*exposure+.15*jitter()),light,light*(1.15-.27*exposure+.12*jitter())],3*i);
    }
    g.setAttribute('color',new THREE.BufferAttribute(shade,3));
    leaves.push(g.translate(p.x,p.y,p.z));
  }
  for(let i=0;i<17;i++){
    const t=i/16,a=i*2.4+rnd()*.87;
    const radius=w*(spread?.(t)??1)*(.67+.4*rnd())*(1-t*t*t*.75)*(1-t*taper);
    const y=forkHeight+1.21+(h-forkHeight-2.51)*t+.87*(rnd()-.5);
    const root=fork.clone().lerp(point(1,.22,h*.91),t*.79);
    const joint=point(a-.31+.39*rnd(),radius*.49,y-.48);
    const tip=point(a,radius*.84,y+.38*rnd());
    if(level<2){
      if(level===0){
        const elbow=root.clone().lerp(joint,.44);
        elbow.y+=.31*(1-t);
        elbow.x+=.12*Math.sin(a);
        branches.push(bough(root,elbow,joint,tip,.122-.035*t));
      }else branches.push(limb(root,joint,.104-.052*t,.059,5),limb(joint,tip,.061,.024,5));
    }
    for(let k=-1;k<=1;k++){
      const start=k===0?tip:joint;
      const end=point(a+k*.48,radius*(.78+rnd()*.43),y+.56+.95*rnd());
      if(level>0){
        // Use the same branch endpoints for every LOD. Keep a second, more
        // horizontal tuft for views from above, thinning it in the distance.
        const centre=end.clone().lerp(start,.23);
        centre.y+=.26;
        const size=3.14+.83*jitter();
        spray(centre,size,a+k*1.13,.46*Math.sin(i+k));
        if(level===1 || k===0)spray(end,size*.85,a+k,-.9-.51*jitter());
        continue;
      }
      branches.push(limb(start,end,.043,.018,5));
      const count=7;
      for(let j=0;j<count;j++){
        const angle=j*2.4+a+jitter()*.7;
        const pivot=start.clone().lerp(end,.45+.55*jitter());
        const offset=point(angle,.34+jitter()*.99,jitter()*1.57-.49);
        const size=1.42+.66*jitter();
        // Keep oak sprays over their parent branch even when the thin
        // twig falls below a pixel against the sky.
        if(species[type].genus==='Quercus')offset.clampLength(0,size*.4);
        const shoot=pivot.clone().add(offset);
        branches.push(limb(pivot,shoot,.016,.004,3));
        spray(shoot,size,angle);
      }
    }
  }
  const wood=mergeGeometries(branches),p=wood.attributes.position;
  const color=new Uint8Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const foot=THREE.MathUtils.smoothstep(p.getY(i),0,.65);
    const inside=THREE.MathUtils.smoothstep(p.getY(i),forkHeight,h*.69);
    const tone=(.46+.54*foot)*(1-.28*inside);
    color.set([241*tone,255*tone,247*tone],3*i);
  }
  wood.setAttribute('color',new THREE.BufferAttribute(color,3,true));
  return [wood,mergeGeometries(leaves)];
}

export function groveLevel(distance){
  return distance<80 ? 0 : distance<300 ? 1 : 2;
}

const prototypes=new Map();
function geometryFor(type,level){
  const key=type*3+level;
  if(!prototypes.has(key))prototypes.set(key,prototypeTree(type,level));
  return prototypes.get(key);
}

let clusters,bark,spray;
export function canopyOptions(){
  return {map:clusters??=leafSpray(true),alphaTest:.32,side:THREE.DoubleSide,vertexColors:true};
}

export function sprayOptions(){
  return {map:spray??=leafSpray(),alphaTest:.34,side:THREE.DoubleSide,vertexColors:true};
}

function groveMaterials(){
  bark??=barkTexture();
  const wind={value:0};
  const wood=new THREE.MeshBasicMaterial({map:bark.map,vertexColors:true});
  wood.sunlit=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,...bark});
  const foliage=new THREE.MeshBasicMaterial(sprayOptions());
  foliage.sunlit=new THREE.MeshLambertMaterial(sprayOptions());
  foliage.userData.foliage=wind;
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
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.135,.122,.075)*through;
      #endif
      #include <opaque_fragment>
    `);
  };
  const distant=new THREE.MeshBasicMaterial(canopyOptions());
  distant.sunlit=new THREE.MeshLambertMaterial(canopyOptions());
  return {wood,foliage,distant,wind};
}

// Build alternative planting once. Both editions reuse one set of instance
// buffers, sized to the larger of the two populations of each genus.
export function plantGrove(group,positions,planting){
  const {wood,foliage,distant,wind}=groveMaterials();
  function specimen(x,z,{genus,height=1,width=1,base=.55}={}){
    const fixed=byGenus.get(genus);
    if(genus && fixed===undefined)throw new Error('Unknown genus '+genus);
    const {type,seed,tint}=streetHabit(x,z,new THREE.Color(),fixed),rnd=random(seed);
    const scale=.81+rnd()*.31;
    const matrix=new THREE.Matrix4().makeRotationY(rnd()*tau)
      .scale(new THREE.Vector3(scale*width,scale*(.91+rnd()*.22)*height,scale*(.86+rnd()*.26)*width))
      .setPosition(x,base,z);
    const barkTint=barkPalette[type].clone().multiplyScalar(.79+.37*rnd());
    return {type,x,z,matrix,tint,barkTint,level:-1};
  }
  const current=[];
  const original=positions.map(([x,z],i)=>{
    const plan=planting?.(x,z,i);
    const tree=specimen(x,z,plan?.historic);
    current.push(plan?.modern ? specimen(x,z,plan.modern) : tree);
    return tree;
  });
  const population=trees=>{
    const counts=species.map(()=>0);
    for(const tree of trees)counts[tree.type]++;
    return counts;
  };
  const first=population(original),second=population(current);
  const batches=species.map(({name},type)=>{
    const capacity=Math.max(first[type],second[type]);
    if(!capacity && (type>=4 || planting))return [];
    return [0,1,2].map(level=>{
      return geometryFor(type,level).map((g,j)=>{
        const mesh=new THREE.InstancedMesh(g,j===0?wood:level>0?distant:foliage,capacity);
        mesh.name=name+' '+(j?'crown':'trunk')+' '+level;
        mesh.visible=false;
        mesh.count=0;
        group.add(mesh);
        return mesh;
      });
    });
  });
  let previous;
  function update(local,include=null,modern=false){
    const trees=modern?current:original;
    let changed=trees!==previous,near=false;
    previous=trees;
    for(const [i,tree] of trees.entries()){
      if(include && !include(i)){
        if(tree.level!==-2){tree.level=-2;changed=true}
        continue;
      }
      const distance=Math.hypot(local.x-tree.x,local.z-tree.z,local.y-6);
      const level=groveLevel(distance);
      if(level!==tree.level){changed=true;tree.level=level}
      if(distance<55)near=true;
    }
    if(!changed)return near;
    for(const mesh of group.children)mesh.count=0;
    for(const tree of trees){
      if(tree.level<0)continue;
      const [trunk,crown]=batches[tree.type][tree.level];
      trunk.setMatrixAt(trunk.count,tree.matrix);
      trunk.setColorAt(trunk.count++,tree.barkTint);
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
  const plainWood=new THREE.MeshBasicMaterial({color:'#b1b1b1'});
  function setMaterials(enabled){
    for(const levels of batches)for(const [trunk] of levels)trunk.material=enabled ? wood : plainWood;
  }
  return {update,wind,setMaterials};
}

// Replace only the nearest municipal instances. Save the original rotated
// basis so a tile can resume its existing instance order without drift.
export function streetGrove(parent,limit=64){
  const {wood,foliage}=groveMaterials();
  const batches=species.map(({name},type)=>geometryFor(type,0).map((g,j)=>{
    const mesh=new THREE.InstancedMesh(g,j?foliage:wood,limit);
    mesh.name='Street '+name+(j?' crown':' trunk');
    mesh.visible=false;
    mesh.count=0;
    parent.add(mesh);
    return mesh;
  }));
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),tint=new THREE.Color();
  let previous=[];
  return (open,eye)=>{
    const nearby=[];
    if(eye.y<85)for(const [tile,{mesh}] of open){
      if(Math.abs(tile.x*250+125-eye.x)>210 || Math.abs(tile.z*250+125-eye.z)>210)continue;
      const a=mesh.instanceMatrix.array;
      for(let k=0;k<mesh.count*16;k+=16){
        const x=a[k+12],z=a[k+14],distance=(x-eye.x)**2+(z-eye.z)**2+eye.y**2;
        if(distance<80**2)nearby.push({mesh,k,x,z,distance});
      }
    }
    nearby.sort((a,b)=>a.distance-b.distance);
    nearby.length=Math.min(nearby.length,limit);
    nearby.sort((a,b)=>a.mesh.id-b.mesh.id||a.k-b.k);
    if(nearby.length===previous.length && nearby.every(({mesh,k},i)=>
      previous[i].mesh===mesh && previous[i].k===k))return;

    for(const {mesh,k,basis} of previous){
      mesh.instanceMatrix.array.set(basis,k);
      mesh.instanceMatrix.needsUpdate=true;
    }
    for(const pair of batches)for(const mesh of pair)mesh.count=0;
    for(const item of nearby){
      const {mesh,k,x,z}=item,a=mesh.instanceMatrix.array;
      item.basis=a.slice(k,k+11);
      const width=Math.hypot(a[k],a[k+2]),height=a[k+5];
      const {type,seed}=municipalHabit(x,z,tint),kind=species[type];
      const [trunk,crown]=batches[type];
      const radius=width/(kind.width*2);
      matrix.makeRotationY(seed*.73).scale(scale.set(radius,height/kind.height,radius)).setPosition(x,0,z);
      trunk.setMatrixAt(trunk.count,matrix);
      trunk.setColorAt(trunk.count++,barkPalette[type]);
      crown.setMatrixAt(crown.count,matrix);
      crown.setColorAt(crown.count++,tint);
      a[k]=a[k+2]=a[k+5]=a[k+8]=a[k+10]=0;
      mesh.instanceMatrix.needsUpdate=true;
    }
    previous=nearby;
    for(const pair of batches)for(const mesh of pair){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  };
}
