import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {plantGrove} from './grove.js';
import {pathLights,parkTrees,trees2026,surfaceHeight} from './tiergarten-plan.js';

// These pockets sit against the existing irregular groves. The west bank,
// clearing interiors and avenue margins stay outside the pocket footprints.
const historic=[
  [-123,681,17,22],[-203,762,30,18],[-243,925,21,19],[-120,1007,16,24],
  [131,654,17,13],[225,720,28,32],[112,866,19,20],[224,893,19,16],
  [108,994,17,18],[223,1037,18,15]
];
const contemporary=[
  [252,822,23,37],[155,858,12,9],[-247,830,24,12],
  [-132,710,13,27],[-197,770,30,17],[-246,937,19,15],[-122,1001,12,25],
  [137,660,18,13],[232,729,26,30],[119,869,17,17],[226,898,19,15],
  [104,1008,16,17],[212,996,17,12]
];
const tau=2*Math.PI;
const angleStep=Math.PI*(3-Math.sqrt(5));
const directions=Array.from({length:12},(_,i)=>[Math.cos(i*tau/12),Math.sin(i*tau/12)]);

function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

function clear(x,z,r,modern){
  if(modern && pathLights.some(p=>Math.hypot(x-p.x,z-p.z)<r+1))return false;
  if(Math.abs(x)<80 || Math.abs(x)>275 || z<640 || z>1060)return false;
  if(x<0 && z<765 && x+r>-117)return false;
  const y=surfaceHeight(x,z,modern);
  if(y>.1 || (modern && x>=150 && z>=980 && y===0))return false;
  return directions.every(([u,v])=>surfaceHeight(x+u*r,z+v*r,modern)<=.1);
}

function layout(modern){
  const existing=modern?trees2026:parkTrees;
  const trees=[],plants=[];
  for(const [cx,cz,rx,rz] of modern?contemporary:historic){
    const rnd=random((modern?3914:1927)+cx*231+cz*37);
    const turn=rnd()*tau;
    let added=0;
    for(let i=0;i<36 && added<(modern?1:2);i++){
      const r=.95*Math.sqrt((i+.5)/36),a=i*angleStep+turn;
      const x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
      if(!clear(x,z,5.5,modern) || [...existing,...trees].some(([u,v])=>Math.hypot(u-x,v-z)<9))continue;
      trees.push([x,z]);
      added++;
    }
    for(let i=0,n=modern?21:15;i<n;i++){
      const r=Math.sqrt((i+.5)/n),a=i*angleStep+turn+.3*rnd();
      const x=cx+rx*r*Math.cos(a),z=cz+rz*r*Math.sin(a);
      const fern=rnd()<(modern?.55:.29);
      const scale=fern?.65+.85*rnd():.75+.95*rnd();
      if(!clear(x,z,1.5*scale,modern) || [...trees,...existing].some(([u,v])=>Math.hypot(u-x,v-z)<.95*scale))continue;
      const yaw=rnd()*tau,tint=.82+.32*rnd();
      plants.push({x,z,y:surfaceHeight(x,z,modern),fern,scale,yaw,tint});
    }
  }
  // Understorey follows the tree line, leaving the centres of the lawns open.
  const border=random(modern?792:344);
  for(const [x,z] of existing){
    if(Math.abs(x)<85 || Math.abs(x)>265 || z<660 || z>1040)continue;
    if(border()>(modern ? .52 : .35))continue;
    for(let i=0;i<4;i++){
      const a=border()*tau,r=2+border()*2.4,u=x+Math.sin(a)*r,v=z+Math.cos(a)*r;
      if(!clear(u,v,2.1,modern))continue;
      plants.push({x:u,z:v,y:surfaceHeight(u,v,modern),fern:i===1,scale:.74+border()*.83,
        yaw:a,tint:.86+.33*border()});
    }
  }
  return {trees,plants};
}
const editions=[layout(false),layout(true)];

export function woodBarriers(modern){
  return editions[+Boolean(modern)].trees.map(([x,z])=>({x,z,w:.7,d:.7}));
}

function foliage(fern,detail){
  const parts=[],leaves=[],colors=[],rnd=random(fern?589:881),detailRandom=random(127);
  const shade=new THREE.Color();
  function piece(geometry,color){
    shade.set(color);
    const {position:attr,normal}=geometry.attributes;
    const rgb=new Float32Array(attr.count*3);
    for(let i=0;i<attr.count;i++){
      const light=THREE.MathUtils.clamp(.82+attr.getY(i)*.15+normal.getY(i)*.16+normal.getX(i)*.05,.68,1.18);
      shade.clone().multiplyScalar(light).toArray(rgb,3*i);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    // Keep geometry attributes consistent with the procedural leaf triangles.
    geometry.deleteAttribute('uv');
    parts.push(geometry.index?geometry.toNonIndexed():geometry);
  }
  function leaf(x,y,z,a,l,w,color){
    const u=Math.cos(a),v=Math.sin(a),rise=.32*l;
    const near=[x,y,z],end=[x+l*u,y+rise,z+l*v];
    const left=[x+.47*l*u-w*v,y+.1*l,z+.47*l*v+w*u];
    const right=[x+.47*l*u+w*v,y+.1*l,z+.47*l*v-w*u];
    const middle=[x+.47*l*u,y+.22*l,z+.47*l*v];
    leaves.push(...near,...middle,...left,...middle,...end,...left,
      ...near,...right,...middle,...middle,...right,...end);
    shade.set(color);
    for(let i=0;i<12;i++)shade.clone().multiplyScalar(i<6?1:.84).toArray(colors,colors.length);
  }
  if(fern){
    for(let i=0;i<(detail?10:6);i++){
      const a=i*angleStep,u=Math.cos(a),v=Math.sin(a);
      const length=.64+.56*rnd(),height=.48+.28*rnd(),n=detail?8:4;
      const color=[0x719a4b,0x55783b,0x78964b][i%3];
      for(let j=0;j<n;j++){
        const t=(j+.6)/n;
        const y=height*Math.sin(t*2.25);
        const size=length*(.22*Math.sin(t*2.75)+.04);
        for(const side of [-1,1])
          leaf(u*t*length,y,v*t*length,a+side*1.06,size,size*.26,color);
      }
    }
  }else{
    const v=new THREE.Vector3(),tip=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
    const partsCount=detail?15:7;
    for(let i=0;i<partsCount;i++){
      const a=i*angleStep,r=.12+.65*rnd(),h=.43+.62*rnd();
      const x=r*Math.cos(a),z=r*Math.sin(a);
      const width=.24+.17*rnd();
      if(detail && i%2===0){
        tip.set(x,h,z);
        v.copy(tip).normalize();
        const branch=new THREE.CylinderGeometry(.012,.032,tip.length(),5);
        branch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,v)).translate(x*.5,h*.5,z*.5);
        piece(branch,0x615341);
      }
      const crown=new THREE.IcosahedronGeometry(1,0).rotateY(a);
      crown.scale(width,width*.76,width*.92).translate(x,h,z);
      const color=[0x506b35,0x607b3b,0x6d8844,0x465f36][i%4];
      piece(crown,color);
      if(detail)for(let j=0;j<7;j++){
        const direction=a+j*angleStep;
        leaf(x+.68*width*Math.cos(direction),h+width*(detailRandom()-.35),
          z+.68*width*Math.sin(direction),direction,.16+.13*detailRandom(),.075,color);
      }
    }
  }
  if(leaves.length){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(leaves,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    parts.push(g);
  }
  const geometry=mergeGeometries(parts);
  for(const part of parts)part.dispose();
  return geometry;
}

export function parkWoods(parent){
  const root=new THREE.Group(),trees=new THREE.Group();
  root.name='Tiergarten woodland pockets';
  // plantGrove positions the base of each trunk at +.55 m.
  trees.position.y=-.55;
  parent.add(root);
  root.add(trees);
  const historicCount=editions[0].trees.length;
  const grove=plantGrove(trees,editions.flatMap(({trees})=>trees));
  const include=[i=>i<historicCount,i=>i>=historicCount];
  const finish={side:THREE.DoubleSide,vertexColors:true};
  const material=new THREE.MeshBasicMaterial(finish);
  material.sunlit=new THREE.MeshLambertMaterial(finish);
  const batches=[false,true].map(fern=>[true,false].map(detail=>{
    const capacity=Math.max(...editions.map(({plants})=>plants.filter(p=>p.fern===fern).length));
    const mesh=new THREE.InstancedMesh(foliage(fern,detail),material,capacity);
    mesh.name=`Tiergarten · ${fern?'ferns':'shrub thickets'} · ${detail?'near':'far'}`;
    mesh.userData.noSunCast=true;
    mesh.count=0;
    root.add(mesh);
    return mesh;
  }));
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3(),tint=new THREE.Color();
  let lastEdition=-1,lastLevels=[];
  return (eye,modern,wind,visible)=>{
    root.visible=visible;
    if(!visible)return false;
    const edition=+Boolean(modern),{plants}=editions[edition];
    const levels=plants.map(({x,z})=>{
      const distance=Math.hypot(eye.x-x,eye.y,eye.z-z);
      return distance<52?0:distance<165?1:-1;
    });
    if(lastEdition!==edition || levels.some((level,i)=>level!==lastLevels[i])){
      lastEdition=edition;
      lastLevels=levels;
      for(const pair of batches)for(const mesh of pair)mesh.count=0;
      plants.forEach((plant,i)=>{
        const level=levels[i];
        if(level<0)return;
        const mesh=batches[+plant.fern][level];
        scale.setScalar(plant.scale);
        matrix.makeRotationY(plant.yaw).scale(scale).setPosition(plant.x,plant.y-.025,plant.z);
        mesh.setMatrixAt(mesh.count,matrix);
        mesh.setColorAt(mesh.count++,tint.setRGB(plant.tint,plant.tint,plant.tint));
      });
      for(const pair of batches)for(const mesh of pair){
        mesh.visible=mesh.count>0;
        if(!mesh.visible)continue;
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
        mesh.computeBoundingSphere();
      }
    }
    grove.wind.value=wind;
    return grove.update(eye,include[edition]);
  };
}
