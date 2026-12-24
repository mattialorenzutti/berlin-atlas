import {lawns,crossing,fountain} from './civic-square.js';
import {steps} from './hall-exterior.js';
import {relief} from './plaza-light.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {periodLamps} from './promenade.js';
import {square,entrance} from './square.js';

// 16 x 16 metres per repeat. Half-bond granite with a cut arris and
// darker joints. Mipmaps integrate the joints in long views.
function granite(){
  const size=512,data=new Uint8Array(size*size*4);
  let seed=1942;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const tones=Array.from({length:128},()=>noise()*25);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=y>>5,u=(x+32*(row%2))%size;
    const edge=Math.min(u%64,63-u%64,y%32,31-y%32);
    const grain=noise()*31+4*Math.sin(.27*x+Math.sin(.22*y)*3);
    const tone=210+tones[row*8+(u>>6)]+grain+(edge===0?-49:edge===1?12:0);
    const i=(y*size+x)*4;
    data[i]=tone+3;data[i+1]=tone;data[i+2]=tone-7;data[i+3]=255;
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.colorSpace=THREE.SRGBColorSpace;
  map.needsUpdate=true;
  return map;
}

export function historicSquare(){
  const group=new THREE.Group(),paving=[],fixtures=[];
  group.name='Großer Platz · 1942';
  function part(list,geo,x,y,z,color){
    const {position:p,uv}=geo.attributes;
    const tones=new Float32Array(p.count*3);
    const tint=new THREE.Color(color);
    for(let i=0;i<p.count;i++){
      tint.toArray(tones,3*i);
      if(list===paving)uv.setXY(i,(x+p.getX(i))/16,(z+p.getZ(i))/16);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(tones,3));
    list.push(geo.translate(x,y,z));
  }
  function field(left,right,start,end,y,color){
    part(paving,new THREE.PlaneGeometry(right-left,end-start).rotateX(-Math.PI/2),
      (left+right)/2,y,(start+end)/2,color);
  }
  // Cut the bands into the paving mesh so neighbouring stones share an
  // edge, including where the avenue opens into the square.
  const xs=[square.x-square.w/2,-220,-218,-216,-214,-166,-118,-70,-entrance,-42,42,entrance,70,118,166,188,190,192,194,210,234];
  const zs=[158,180,182,184,186,226,266,306,346,384,386,388,390,405];
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const l=xs[i-1],r=xs[i],a=zs[j-1],b=zs[j];
    const u=(l+r)/2,v=(a+b)/2;
    const margin=Math.min(u+220,194-u,v-180,390-v);
    const axis=Math.abs(u)<entrance;
    const tint=margin<0 ? (axis && v>390 ? 0xfffaf0 : 0xe2dccc) : margin<2 || (margin>=4 && margin<6) ?
      (axis && v>380 ? 0xfffbf2 : 0xb4afa4) :
      margin<4 || (axis && Math.abs(u)>42) ? 0xffffff :
      axis ? 0xfffaf0 : (i+j)%2 ? 0xf1ecdf : 0xf7f2e8;
    field(l,r,a,b,.54,tint);
  }
  // Fill the side passages below the original court floors (0.50 m).
  field(234,326,178,360,.43,0xd1cbbd);
  const stone=0xd5cbb7,iron=0x454947;
  function box(x,y,z,w,h,d,t){
    part(fixtures,new THREE.BoxGeometry(w,h,d),x,y,z,
      t>1 ? 0xfff3cf : t<.4 ? iron : stone);
  }
  function drum(x,y,z,r,h,t,n){
    part(fixtures,new THREE.CylinderGeometry(r,r,h,n),x,y,z,
      t>1 ? 0xfff3cf : t<.4 ? iron : stone);
  }
  const positions=[];
  for(let z=182;z<=254;z+=24)positions.push([-225,z]);
  for(let z=194;z<=362;z+=24)if(Math.abs(z-263)>22)positions.push([199,z]);
  for(const s of [-1,1])for(let x=76;x<=172;x+=24){
    // Keep the entire 1.6 m plinth outside the hall steps.
    if(x-.8>steps.width/2)positions.push([s*x,172]);
    if(s>0)positions.push([x,395]);
  }
  for(const [x,z] of positions){
    box(x,.59,z,1.6,.14,1.6,.6);
    box(x,.69,z,1.24,.12,1.24,.5);
  }
  periodLamps(positions,{box,drum});
  // Shallow drainage channels sit inside the stone border. The grate tops
  // stay below the 0.65 m kerbs and clear of the two main crossings.
  for(const x of [-217,191]){
    for(const z of [221,345]){
      box(x,.551,z,.48,.038,69,.5);
      box(x,.575,z,.145,.022,69,.25);
      for(let i=-2;i<=2;i++){
        const v=z+14*i;
        box(x,.578,v,.46,.04,.92,.15);
        for(let j=-3;j<=3;j++)box(x,.602,v+j*.12,.44,.018,.049,.52);
      }
    }
  }
  for(const sign of [-1,1]){
    const x=sign*128;
    box(x,.558,182,116,.048,.48,.58);
    box(x,.587,182,116,.025,.102,.24);
    for(let j=0;j<9;j++){
      const v=sign*(76+j*12);
      box(v,.576,182,.91,.05,.42,.23);
      for(let k=-3;k<=3;k++)box(v+k*.12,.61,182,.05,.02,.39,.52);
    }
  }
  for(const [x,z] of positions){
    drum(x,2.05,z,.18,.11,.23,12);
    drum(x,6.3,z,.19,.1,.23,12);
    drum(x,7.27,z,.415,.046,.21,12);
    part(fixtures,new THREE.CylinderGeometry(.08,.42,.19,12),x,8.03,z,iron);
  }
  const finish=new THREE.MeshBasicMaterial({vertexColors:true,map:granite(),
    polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1});
  const slab={map:finish.map,roughness:.88,...relief(finish.map,.025)};
  finish.sunlit=new THREE.MeshStandardMaterial({...slab,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1});
  // Cut the paving at each change of surface. At city scale gaps of
  // 2–3 cm can quantise to the same depth as the lawn or crossing.
  function rectangle({x,z,w,d}){
    return [[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
  }
  const outline=points=>points.map(([x,z])=>new THREE.Vector2(x,-z));
  const plan=new THREE.Shape(outline(rectangle(square)));
  for(const points of [...lawns,rectangle(crossing),rectangle(fountain)])
    plan.holes.push(new THREE.Path(outline(points)));
  const reuse=new THREE.ShapeGeometry(plan).rotateX(-Math.PI/2);
  const {position,uv}=reuse.attributes;
  for(let i=0;i<uv.count;i++)
    uv.setXY(i,position.getX(i)/16,position.getZ(i)/16);
  const plainPath=new THREE.MeshBasicMaterial({color:0xb9b2a1});
  const path=new THREE.MeshBasicMaterial({map:finish.map,color:0xe7e2d9});
  path.sunlit=new THREE.MeshStandardMaterial({...slab,color:path.color});
  const civicPaving=new THREE.Mesh(reuse,path);
  civicPaving.position.y=.52;
  const ground=new THREE.Mesh(mergeGeometries(paving),finish);
  const lights=new THREE.Mesh(mergeGeometries(fixtures),new THREE.MeshBasicMaterial({vertexColors:true}));
  group.add(ground,lights);
  const plain=finish.clone();
  plain.map=null;
  plain.color.set(0xe0d9cb);
  return {group,civicPaving,setMaterials(enabled){
    civicPaving.material=enabled ? path : plainPath;
    ground.material=enabled ? finish : plain;
  }};
}
