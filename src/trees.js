import {parkTrees} from './tiergarten-plan.js';
import {woodBarriers} from './park-woods.js';
import {streetGrove,municipalHabit,canopyOptions} from './grove.js';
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

function treeShapes(){
  // The whole tree shares the leaf tint. Counter its green cast on the
  // trunk and sample the opaque centre of the canopy texture.
  const trunk=new THREE.CylinderGeometry(.035,.05,.5,5,1,true).translate(0,.25,0);
  const {uv}=trunk.attributes,wood=[];
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,.5,.5);
    wood.push(.86,.35,.75);
  }
  trunk.setAttribute('color',new THREE.Float32BufferAttribute(wood,3));

  function tuft(a,tilt,r,y,w,h){
    const g=new THREE.PlaneGeometry(w,h).rotateX(tilt).translate(0,y,r).rotateY(a);
    const {position,normal}=g.attributes,v=new THREE.Vector3(),colours=[];
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i);
      // A cooler, sheltered underside and warmer upper leaves. Bend the
      // normals around the whole crown so the sun can move independently.
      const sky=THREE.MathUtils.smoothstep(v.y,.2,1);
      const light=.55+.58*sky;
      colours.push(light*(.82+.26*sky),light,light*(1.15-.25*sky));
      v.y=(v.y-.46)*1.6;
      v.normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
    return g;
  }
  // Keep the same four primary lobes through the tile swap. The two
  // pitched caps overlap off-centre so a top view retains a broken edge.
  const crown=[
    tuft(.25,-.27,.04,.61,1.08,.9),tuft(1.79,-.32,.025,.63,1,.86),
    tuft(1.37,-1.23,.11,.8,.94,.83),tuft(4.32,-1.03,.17,.69,.83,.73)
  ];
  const skirt=Array.from({length:6},(_,i)=>
    tuft(2.4*i,-.31-.12*(i%3),.22+.04*(i%2),.49+.057*(i%4),.66,.53));
  return {
    simple:mergeGeometries(crown).toNonIndexed(),
    full:mergeGeometries([trunk,...crown,...skirt]).toNonIndexed()
  };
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

export async function addTrees(scene,redraw,warn,onPark,streetLimit=0,mobile=false){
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
  const {simple,full}=treeShapes();
  const material=new THREE.MeshBasicMaterial(canopyOptions());
  material.sunlit=new THREE.MeshLambertMaterial(canopyOptions());
  const streets=streetLimit?streetGrove(scene,streetLimit):null;
  const open=new Map(),matrix=new THREE.Matrix4(),tint=new THREE.Color(),scale=new THREE.Vector3();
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
    function place(slot,[x,z,h,d]){
      const {seed}=municipalHabit(x,z,tint);
      matrix.makeRotationY(seed*.73).scale(scale.set(d,h,d));
      mesh.setMatrixAt(slot,matrix.setPosition(x,0,z));
      mesh.setColorAt(slot,tint);
    }
    for(let j=0;j<source.n;j++){
      const i=source.start+j*6;
      if(records.has(i)){rows.push(j);continue}
      const tree=treeAt(data,source,i),[x,z,,d]=tree;
      place((conflicts(x,z,d,d)||parkTreeOverlap(x,z))?--removed:kept++,tree);
    }
    // Instance order allows switching year without reloading or doubling trunks.
    rows.forEach((j,k)=>place(kept+k,treeAt(data,source,source.start+j*6)));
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
