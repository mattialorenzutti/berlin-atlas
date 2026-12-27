import {parkTrees} from './tiergarten-plan.js';
import {woodBarriers} from './park-woods.js';
import {streetGrove,canopyOptions} from './grove.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {conflicts} from './scenario.js';
import {AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {pool} from './stream.js';

export const treePack=(x,z)=>`${Math.floor(x/8)}_${Math.floor(z/8)}`;

export function treeIndex(buffer){
  const index=new Map();
  const data=new DataView(buffer);
  for(let i=0;i<buffer.byteLength;){
    const x=data.getInt16(i,true), z=data.getInt16(i+2,true), n=data.getUint16(i+4,true);
    i+=6;
    if(!n || i+n*6>buffer.byteLength) throw Error('Invalid tree data');
    index.set(x*1000+z,{x,z,n,start:i});
    i+=n*6;
  }
  return index;
}

// Mask close duplicates only in the proposal. All original records remain
// in the tail of each tile for Berlin, including those by the west stream.
const nearbyPlanting=new Map();
const key=(x,z)=>Math.floor(x/10)*512+Math.floor(z/10);
for(const [x,z] of [...parkTrees,...[false,true].flatMap(modern=>
  woodBarriers(modern).map(p=>[p.x,p.z]))]){
  if(z<490 || z>1090)continue;
  for(const dx of [-5,5])for(const dz of [-5,5]){
    const cell=key(x+dx,z+dz);
    if(!nearbyPlanting.has(cell))nearbyPlanting.set(cell,[]);
    nearbyPlanting.get(cell).push([x,z]);
  }
}
const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
export function parkTreeOverlap(x,z){
  const dx=x-AXIS_ORIGIN.x,dz=z-AXIS_ORIGIN.z;
  if(Math.abs(dx)>460 || dz<450 || dz>1130)return false;
  const u=dx*c-dz*s,v=dx*s+dz*c;
  if(u>=-391 && u<=-370 && v>=813 && v<=829)return true;
  return nearbyPlanting.get(key(u,v))?.some(([a,b])=>(u-a)**2+(v-b)**2<25)??false;
}

function colorFaces(geometry,color){
  const g=geometry.index?geometry.toNonIndexed():geometry;
  const normals=g.attributes.normal, colors=[];
  const ink=new THREE.Color(color);
  for(let i=0;i<normals.count;i++){
    const tone=.65+.31*normals.getY(i)-.16*normals.getX(i);
    colors.push(ink.r*tone,ink.g*tone,ink.b*tone);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return g;
}

function treeAt(data,tile,i){
  return [tile.x*250+data.getUint16(i,true)/10,tile.z*250+data.getUint16(i+2,true)/10,
    data.getUint8(i+4)/4,data.getUint8(i+5)/4];
}

// Keep the municipal coordinates. Only the tree model changes in 2026.
export function parkRows(index,data){
  const positions=[],records=new Set();
  const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
  for(const tile of index.values()){
    if(tile.x< -6 || tile.x> -4 || tile.z<3 || tile.z>6)continue;
    for(let i=tile.start;i<tile.start+tile.n*6;i+=6){
      const [x,z,,d]=treeAt(data,tile,i);
      const u=(x-AXIS_ORIGIN.x)*c-(z-AXIS_ORIGIN.z)*s,v=(x-AXIS_ORIGIN.x)*s+(z-AXIS_ORIGIN.z)*c;
      if(u<192 || u>350 || v<1398 || v>1647 || conflicts(x,z,d,d))continue;
      positions.push([u,v]);
      records.add(i);
    }
  }
  return {positions,records};
}

async function treeResponse(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Tree layer unavailable');
  return response;
}

async function treeData(url){
  const buffer=await (await treeResponse(url)).arrayBuffer();
  const data=new DataView(buffer),index=treeIndex(buffer);
  return {data,index,...parkRows(index,data)};
}

export async function addTrees(scene,redraw,warn,onPark,detailed=false,mobile=false){
  const root=(import.meta.env?.BASE_URL ?? '/')+'data/';
  let all;
  const legacy=()=>all ??=treeData(root+'trees.bin');
  const manifest=await treeResponse(root+'trees/index.json').then(response=>response.json()).catch(async()=>{
    const {index,positions}=await legacy();
    return {tiles:[...index.values()].map(({x,z})=>[x,z]),rows:positions};
  });
  const index=new Map(manifest.tiles.map(([x,z])=>[x*1000+z,{x,z}]));
  onPark(manifest.rows);
  const packs=new Map();
  function loadPack(key){
    if(all)return all;
    const cached=packs.get(key);
    packs.delete(key);
    const request=cached ?? treeData(root+'trees/'+key+'.bin').catch(legacy);
    packs.set(key,request);
    if(packs.size>12)packs.delete(packs.keys().next().value);
    return request;
  }
  const trunk=colorFaces(new THREE.CylinderGeometry(.035,.05,.5,5,1,true).translate(0,.25,0),'#897961');
  // The trunk shares the canopy material and samples its solid centre.
  for(let i=0;i<trunk.attributes.uv.count;i++)trunk.attributes.uv.setXY(i,.5,.5);
  function tuft(a,tilt,r,y,w,h){
    const g=new THREE.PlaneGeometry(w,h).rotateX(tilt).rotateY(a)
      .translate(r*Math.cos(a),y,r*Math.sin(a));
    const {position,normal}=g.attributes,v=new THREE.Vector3();
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i);
      v.y-=.48;
      v.normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    return colorFaces(g,'#819e51');
  }
  const full=mergeGeometries([trunk,...Array.from({length:10},(_,i)=>{
    const a=i*2.4;
    if(i<5)return tuft(a,.32,.22,.54,.75,.61);
    if(i<8)return tuft(a,-.36,.12,.75,.74,.61);
    return tuft(a,-1.45,0,i===8?.49:.81,1,.98);
  })]);
  const simple=mergeGeometries([0,1,2].map(i=>tuft(i*Math.PI/3,.18,0,.61,1.15,.9))
    .concat(tuft(0,-1.48,0,.66,1.12,1.12)));
  const material=new THREE.MeshBasicMaterial(canopyOptions());
  material.sunlit=new THREE.MeshLambertMaterial(canopyOptions());
  const streets=detailed?streetGrove(scene):null;
  const open=new Map(),matrix=new THREE.Matrix4(),tint=new THREE.Color();
  const sphere=new THREE.Sphere(new THREE.Vector3(),190);
  const range=mobile?420:900,limit=64;
  let wanted=new Set();
  let mode='berlin',hybrid=false;
  const count=(tile,kept,rows)=>mode==='berlin'?tile.n:kept+(hybrid?0:rows);
  let eye;
  const update=pool(async tile=>{
    const pack=await loadPack(treePack(tile.x,tile.z));
    let source=pack.index.get(tile.x*1000+tile.z), {data,records}=pack;
    if(!source){
      const fallback=await legacy();
      source=fallback.index.get(tile.x*1000+tile.z);
      ({data,records}=fallback);
    }
    if(!source)throw Error('Tree tile unavailable');
    // Limit mobile mesh construction to the pool's three concurrent jobs per frame.
    if(mobile)await new Promise(resolve=>requestAnimationFrame(resolve));
    if(!wanted.has(tile))return ()=>{};
    const mesh=new THREE.InstancedMesh(simple,material,source.n);
    let kept=0,removed=source.n;
    const rows=[];
    function place(j,slot,[x,z,h,d]){
      mesh.setMatrixAt(slot,matrix.makeScale(d,h,d).setPosition(x,0,z));
      mesh.setColorAt(slot,tint.setScalar(.72+((j*17)%31)/70));
    }
    for(let j=0;j<source.n;j++){
      const i=source.start+j*6;
      if(records.has(i)){rows.push(j);continue}
      const tree=treeAt(data,source,i),[x,z,,d]=tree;
      place(j,(conflicts(x,z,d,d)||parkTreeOverlap(x,z))?--removed:kept++,tree);
    }
    // Instance order allows switching year without reloading or doubling trunks.
    rows.forEach((j,k)=>place(j,kept+k,treeAt(data,source,source.start+j*6)));
    mesh.computeBoundingSphere();
    mesh.count=count(source,kept,rows.length);
    mesh.geometry=tile.near?full:simple;
    scene.add(mesh);
    open.set(tile,{mesh,source,kept,rows:rows.length});
    if(streets)streets(open,eye);
    return ()=>{scene.remove(mesh);mesh.dispose();open.delete(tile)};
  },redraw,warn);
  return (camera,target,distance,frustum,next,enabled,modern)=>{
    eye=camera.position;
    mode=next;
    hybrid=modern;
    const candidates=[];
    if(enabled && distance<5400){
      const a=Math.floor(target.x/250),b=Math.floor(target.z/250);
      for(let x=a-6;x<=a+6;x++)for(let z=b-6;z<=b+6;z++){
        const tile=index.get(x*1000+z);
        if(!tile)continue;
        sphere.center.set(x*250+125,10,z*250+125);
        if(!frustum.intersectsSphere(sphere))continue;
        tile.range=sphere.center.distanceToSquared(target);
        tile.near=sphere.center.distanceToSquared(camera.position)<range**2;
        candidates.push(tile);
      }
    }
    const selected=candidates.sort((a,b)=>a.range-b.range).slice(0,limit);
    wanted=new Set(selected);
    update(selected);
    for(const [tile,{mesh,source,kept,rows}] of open){
      mesh.geometry=tile.near?full:simple;
      mesh.count=count(source,kept,rows);
    }
    if(streets)streets(open,eye);
  };
}
