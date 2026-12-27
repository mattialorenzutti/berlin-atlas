import {fetchPack} from './geographic-pack.js';
import {Box3,BufferAttribute,BufferGeometry,Frustum,Group,Matrix4,Mesh,Vector3} from 'three';
import {landscapeMaterial,landscapePalette,landscapeVertices} from './geography.js';
import {markWater,waterBounds} from './water-geometry.js';

export function decodeTerrain(buffer){
  const counts=new Uint32Array(buffer,0,4);
  let offset=16;
  const coordinates=Array.from(counts,count=>{
    if(count%6)throw Error('Invalid terrain triangles');
    const xy=new Int16Array(buffer,offset,count);
    offset+=count*2;
    return xy;
  });
  if(offset+counts[2]/2!==buffer.byteLength)throw Error('Invalid terrain flow');
  const angles=new Uint8Array(buffer,offset);
  return {coordinates,angles};
}

const overview={id:'overview'};
const frustum=new Frustum(),projection=new Matrix4();

export function visibleTerrain(regions,camera,controls){
  if(controls.getDistance()>=14000)return [overview];
  camera.updateMatrixWorld();
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
    camera.coordinateSystem,camera.reversedDepth);
  const nearby=regions.filter(tile=>frustum.intersectsBox(tile.bounds));
  return nearby.sort((a,b)=>a.bounds.distanceToPoint(controls.target)-b.bounds.distanceToPoint(controls.target));
}

export async function loadTerrain({land,camera,controls,redraw,warn,waterways}){
  if(typeof DecompressionStream!=='function')throw Error('Terrain decompression is unavailable');
  const base=import.meta.env.BASE_URL+'data/terrain/';
  async function request(file,signal){
    const response=await fetch(base+file,{signal});
    if(!response.ok)throw Error('Could not load terrain '+file);
    return response;
  }

  const manifest=await (await request('index.json')).json();
  const regions=manifest.map(([id,x0,z0,x1,z1])=>({
    id,bounds:new Box3(new Vector3(x0,-.15,z0),new Vector3(x1,0,z1))
  }));
  const materials=Object.keys(landscapePalette).map(landscapeMaterial);
  const layer=new Group();
  const waterTiles={};
  const ready=new Map(),pending=new Map(),failed=new Map(),waiting=new Set();
  let wanted, residentBytes=0, initial=true;
  let resolveInitial,rejectInitial;
  const first=new Promise((resolve,reject)=>{resolveInitial=resolve;rejectInitial=reject});

  async function fetchTile(tile,signal){
    const buffer=await fetchPack(base+tile.id+'.pack',signal);
    const {coordinates,angles}=decodeTerrain(buffer);
    const group=new Group();
    let bytes=0;
    coordinates.forEach((xy,index)=>{
      if(!xy.length)return;
      const {vertices,flow}=landscapeVertices(xy,-.15+.04*index,false,index===2?angles:null);
      const geometry=new BufferGeometry();
      geometry.setAttribute('position',new BufferAttribute(vertices,3));
      const mesh=new Mesh(geometry,materials[index]);
      mesh.renderOrder=index-5;
      if(index===2){
        if(tile!==overview)geometry.userData.waterTiles=waterTiles;
        markWater(mesh,'river',flow);
        mesh.userData.waterBounds=waterBounds(vertices);
      }
      for(const attribute of Object.values(geometry.attributes))bytes+=attribute.array.byteLength;
      group.add(mesh);
    });
    return {group,bytes};
  }

  function remove(tile){
    const {group,bytes}=ready.get(tile);
    ready.delete(tile);
    residentBytes-=bytes;
    waterways.remove?.(group);
    group.removeFromParent();
    for(const mesh of group.children)mesh.geometry.dispose();
  }

  function synchronize(){
    const complete=[...wanted].every(tile=>ready.has(tile));
    const showOverview=wanted.has(overview)?ready.has(overview):ready.has(overview)&&!complete;
    const showRegional=!showOverview;
    let idle=0;
    for(const [tile,{group}] of ready){
      if(!wanted.has(tile))idle++;
      group.visible=tile===overview?showOverview:showRegional && (wanted.has(overview)||wanted.has(tile));
    }
    if(!showOverview && !wanted.has(overview) && ready.has(overview)){
      remove(overview);
      idle--;
    }
    for(const tile of ready.keys()){
      if(idle<=6 && residentBytes<=16*1024*1024)break;
      if(wanted.has(tile) || ready.get(tile).group.visible)continue;
      remove(tile);
      idle--;
    }
    const error=[...wanted].map(tile=>failed.get(tile)).find(Boolean);
    if(complete||error){
      for(const {resolve,reject} of waiting)error?reject(error):resolve();
      waiting.clear();
    }
    if(initial && complete){
      initial=false;
      resolveInitial();
    }
  }

  function pump(){
    for(const tile of wanted){
      if(pending.size>=3)break;
      if(ready.has(tile)||pending.has(tile)||failed.has(tile))continue;
      const controller=new AbortController();
      pending.set(tile,controller);
      fetchTile(tile,controller.signal).then(entry=>{
        pending.delete(tile);
        ready.set(tile,entry);
        residentBytes+=entry.bytes;
        layer.add(entry.group);
        waterways.add(entry.group);
        synchronize();
        if(!initial)redraw();
      }).catch(error=>{
        pending.delete(tile);
        if(controller.signal.aborted)return;
        failed.set(tile,error);
        if(initial){
          for(const request of pending.values())request.abort();
          for(const cached of ready.keys())remove(cached);
          for(const material of materials)material.dispose();
          wanted.clear();
          rejectInitial(error);
        }else{
          synchronize();
          warn(error);
        }
      }).finally(pump);
    }
  }

  function update(camera,controls){
    const selected=visibleTerrain(regions,camera,controls);
    if(wanted && selected.length===wanted.size && selected.every(tile=>wanted.has(tile)))return;
    wanted=new Set(selected);
    for(const [tile,controller] of pending)if(!wanted.has(tile))controller.abort();
    for(const tile of failed.keys())if(!wanted.has(tile))failed.delete(tile);
    for(const tile of wanted){
      const entry=ready.get(tile);
      if(!entry)continue;
      ready.delete(tile);
      ready.set(tile,entry);
    }
    synchronize();
    pump();
  }

  function stats(){
    let visible=0;
    for(const {group} of ready.values())if(group.visible)visible++;
    return {requested:wanted.size,pending:pending.size,visible,cached:ready.size-visible,residentBytes,
      overview:ready.get(overview)?.group.visible??false};
  }

  update(camera,controls);
  await first;
  land.add(layer);
  return {update,stats,ready(camera,controls){
    update(camera,controls);
    return new Promise((resolve,reject)=>{
      waiting.add({resolve,reject});
      synchronize();
    });
  }};
}
