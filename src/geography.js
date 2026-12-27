import {fetchPack} from './geographic-pack.js';
import {mobileOverview,overviewRecords} from './city-overview.js';
import {sonyRecords} from './sony-records.js';
import {facadeWalls,facadeMesh} from './facades.js';
import {shopFront,shopArcades} from './potsdamer-shops.js';
import * as THREE from 'three';
import {aerialLayer,location,nearest,pool} from './stream.js';
import {cityDetailPool,mobileDetailTiles} from './city-detail.js';
import {customBuilding,mayContainCustomBuilding} from './landmarks.js';
import {conflicts,mayConflict,potsdamerRecord} from './scenario.js';
import {markWater,waterBounds} from './water-geometry.js';
import {fetchOverviewIndex,fetchOverviewRegion,initialOverview,overviewCollisionRange,overviewRegions,overviewStream} from './overview-stream.js';

// Match the three records in potsdamer-towers.glb by the same decimetre
// bounds as the LoD2 tiles. Only split them out for drawing, never for walking.
const photographic=new Set(['-1280.5,1031.95','-1287.05,1110','-1257.1,1146.6']);

async function binary(name,signal) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.bin',{signal});
  if (!response.ok) throw new Error(name);
  return response.arrayBuffer();
}

// Separate passes preserve bridge > water > street > park at city-scale zoom.
// Put central triangles first so nearby mobile views can skip the rest
// with a single draw range. Test the entire bounding box, including bridges
// whose endpoints can both lie beyond the central district.
const flowAngles=Array.from({length:256},(_,i)=>{
  const angle=i*Math.PI/128;
  return [Math.cos(angle),Math.sin(angle)];
});

// Test the four rays through the viewport against the ground, taking the
// far clip into account for walks close to the horizon. The whole segment
// must fit inside the central square before we drop any remote triangles.
export const centralExtent=6500;
const direction=new THREE.Vector3();
export function centralView(camera,extent=centralExtent){
  const {x,y,z}=camera.position;
  if(Math.max(Math.abs(x),Math.abs(z))>=extent)return false;
  const v=Math.tan(camera.fov*Math.PI/360)/camera.zoom;
  for(const sx of [-1,1])for(const sy of [-1,1]){
    direction.set(sx*v*camera.aspect,sy*v,-1).applyQuaternion(camera.quaternion);
    const depth=direction.y<0 && y>0?Math.min(camera.far,(y+1)/-direction.y):camera.far;
    if(Math.max(Math.abs(x+depth*direction.x),Math.abs(z+depth*direction.z))>=extent)return false;
  }
  return true;
}

export function landscapeVertices(xy,y,partition,angles,extent=4000){
  const vertices=new Float32Array(xy.length/2*3);
  const flow=angles && new Float32Array(xy.length);
  let front=0,back=vertices.length;
  for(let j=0;j<xy.length;j+=6){
    const remote=partition && (Math.min(xy[j],xy[j+2],xy[j+4])>extent ||
      Math.max(xy[j],xy[j+2],xy[j+4])< -extent ||
      Math.min(xy[j+1],xy[j+3],xy[j+5])>extent ||
      Math.max(xy[j+1],xy[j+3],xy[j+5])< -extent);
    let k=remote?(back-=9):front;
    if(!remote)front+=9;
    for(let i=j;i<j+6;i+=2){
      if(flow)flow.set(flowAngles[angles[i/2]],k/3*2);
      vertices[k++]=xy[i];
      vertices[k++]=y;
      vertices[k++]=xy[i+1];
    }
  }
  return {vertices,centreCount:front/3,flow};
}
export const landscapePalette={green:0x305342,roads:0x525258,water:0x207eaa,bridges:0x85858a};
export function landscapeMaterial(name){
  const material=new THREE.MeshBasicMaterial({color:landscapePalette[name],side:THREE.DoubleSide,depthWrite:false});
  if(name==='roads')material.userData.cityRoad=true;
  if(name==='green')material.userData.cityPark=true;
  return material;
}
export async function addLandscape(scene,partition=false) {
  await Promise.all(Object.keys(landscapePalette).map(async (name,i)=>{
    const [data,flowData]=await Promise.all([
      binary(name),name==='water'?binary('water-flow').catch(()=>null):null
    ]);
    const xy=new Int16Array(data);
    const angles=flowData?.byteLength===xy.length/2?new Uint8Array(flowData):null;
    const {vertices,centreCount,flow}=landscapeVertices(xy,-.15+.04*i,partition,angles,centralExtent);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
    const mesh = new THREE.Mesh(geometry,landscapeMaterial(name));
    if(partition)mesh.userData.centreCount=centreCount;
    mesh.renderOrder = i-5;
    scene.add(mesh);
    if(name==='water'){
      markWater(mesh,'river',flow);
      mesh.userData.waterBounds=waterBounds(vertices);
    }
  }));
}

// Decode one CityGML building at a time and batch by tile and scenario.
export function decode(buffer, east, north) {
  const walls=[],potsdamerWalls=[],towerRanges=[],sonyWalls=[],sonyRoof=[];
  const view = new DataView(buffer);
  const buckets = [[],[],[]];
  for (let i=0; i<buffer.byteLength;) {
    const size = view.getUint32(i,true);
    i+=4;
    if (!size || size%3 || i+size*6>buffer.byteLength) throw new Error('Invalid LoD2 record');
    const points = new Int16Array(buffer,i,size*3);
    i+=size*6;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (let j=0;j<points.length;j+=3) {
      x0=Math.min(x0,points[j]); x1=Math.max(x1,points[j]);
      z0=Math.min(z0,points[j+2]); z1=Math.max(z1,points[j+2]);
    }
    const cx=east+(x0+x1)/20, cz=north+(z0+z1)/20, w=(x1-x0)/10, d=(z1-z0)/10;
    if(customBuilding(cx,cz,w,d)) continue;
    const hit = +conflicts(cx,cz,w,d);
    if(!hit && east===1000 && north===0)walls.push(...facadeWalls(points,east,north,cx,cz));
    const keep=hit && potsdamerRecord(cx,cz);
    const sony=keep && sonyRecords.get(cx+','+cz);
    const tower=keep && photographic.has(cx+','+cz);
    if(tower)towerRanges.push([buckets[2].length,size*3]);
    const byGarden=!hit && cx> -1240 && cx< -1045 && cz>1040 && cz<1430;
    if(!sony && (keep || byGarden)){
      // The municipal mesh supplies the shape. Glazing is illustrative.
      const glass=cz<1060?'#618494':cx<-1300?'#495c68':'#607b86';
      const panels=facadeWalls(points,east,north,cx,cz,[cx,cz,3.7,3,glass]);
      for(const panel of panels){
        panel.shop=shopFront(panel);
        panel.tower=tower;
      }
      potsdamerWalls.push(...panels);
    }
    const out = sony==='roof'?sonyRoof:sony?sonyWalls:buckets[keep?2:hit];
    for (let j=0;j<points.length;j+=3) {
      out.push(east+points[j]/10,points[j+1]/10,north+points[j+2]/10);
    }
  }
  return {buckets,walls,potsdamerWalls,towerRanges,sonyWalls,sonyRoof};
}

// Rotated towers leave a passage between their walls, but their bounding
// boxes overlap. Index projected triangles only for the restored blocks.
export function footprintIndex(points){
  const grid=new Map();
  const cell=v=>Math.floor(v/12);
  const key=(x,z)=>x*10000+z;
  for(let i=0;i<points.length;i+=9){
    const x=points[i],z=points[i+2],u=points[i+3],v=points[i+5],a=points[i+6],b=points[i+8];
    const det=(u-x)*(b-z)-(v-z)*(a-x);
    if(Math.abs(det)<.001)continue;
    const tri=[x,z,(b-z)/det,(x-a)/det,(z-v)/det,(u-x)/det];
    for(let j=cell(Math.min(x,u,a));j<=cell(Math.max(x,u,a));j++){
      for(let k=cell(Math.min(z,v,b));k<=cell(Math.max(z,v,b));k++){
        const id=key(j,k);
        if(!grid.has(id))grid.set(id,[]);
        grid.get(id).push(tri);
      }
    }
  }
  return (x,z)=>grid.get(key(cell(x),cell(z)))?.some(([u,v,a,b,c,d])=>{
    const s=a*(x-u)+b*(z-v),t=c*(x-u)+d*(z-v);
    return s>=0 && t>=0 && s+t<=1;
  })??false;
}

function shadedMesh(points,material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const colors = new Uint8Array(points.length);
  const normals = new Int8Array(points.length);
  const a=new THREE.Vector3(), b=a.clone(), c=a.clone();
  for (let i=0;i<points.length;i+=9) {
    a.fromArray(points,i);
    b.fromArray(points,i+3).sub(a);
    c.fromArray(points,i+6).sub(a);
    const n=b.cross(c).normalize();
    for(let k=i;k<i+9;k+=3){
      normals[k]=Math.round(127*n.x);
      normals[k+1]=Math.round(127*n.y);
      normals[k+2]=Math.round(127*n.z);
    }
    // Orientation-dependent ink, invariant to the winding of the GML rings.
    const tone = .20 + .56*Math.abs(n.y) + .22*Math.abs(n.x*.86+n.z*.51) + .16*n.x*n.y;
    colors.fill(Math.round(110*tone),i,i+9);
  }
  geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  const mesh=new THREE.Mesh(geometry,material);
  mesh.userData.cityShell=true;
  return mesh;
}

function detailBytes(meshes,facades,potsdamer){
  let bytes=0;
  for(const root of [...meshes,facades,potsdamer]){
    root?.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const {attributes,index}=mesh.geometry;
      for(const {array} of Object.values(attributes))bytes+=array.byteLength;
      bytes+=(index?.array.byteLength??0)+(mesh.instanceMatrix?.array.byteLength??0)+
        (mesh.instanceColor?.array.byteLength??0);
      const map=mesh.material.map;
      if(map?.image)bytes+=Math.ceil(map.image.width*map.image.height*(map.generateMipmaps?16/3:4));
    });
  }
  return bytes;
}

export function needsOverviewClassification(packed,start,end,east,north){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(let i=start;i<end;i+=5){
    left=Math.min(left,packed[i]);
    top=Math.min(top,packed[i+1]);
    right=Math.max(right,packed[i+2]);
    bottom=Math.max(bottom,packed[i+3]);
  }
  if(start===end)return false;
  const x=east+(left+right)/20,z=north+(top+bottom)/20;
  // Round outwards to preserve buildings right on a classification boundary.
  const w=(right-left)/10+.001,d=(bottom-top)/10+.001;
  return mayConflict(x,z,w,d) || mayContainCustomBuilding(x,z,w,d);
}

// Normal, custom, removed and selectively restored building records.
export function overviewDisposition(x,z,w,d){
  if(customBuilding(x,z,w,d))return 1;
  if(!conflicts(x,z,w,d))return 0;
  return potsdamerRecord(x,z)?3:2;
}

async function loadOverview(progress){
  const [index,response]=await Promise.all([
    fetch(import.meta.env.BASE_URL+'data/city.json').then(r=>r.json()),
    fetch(import.meta.env.BASE_URL+'data/overview.bin')
  ]);
  if(!response.ok)throw Error('City overview unavailable');
  // Five Int16 values per record. Content-Length can refer to compressed bytes.
  const bytes=new Uint8Array(index.count*10);
  let loaded=0;
  const reader=response.body.getReader();
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    bytes.set(value,loaded);
    loaded+=value.length;
    progress(10+65*loaded/bytes.length,'Loading city data');
  }
  if(loaded!==bytes.length || index.tiles.reduce((sum,t)=>sum+t[2],0)!==index.count)
    throw Error('Incomplete overview');
  return {index,packed:new Int16Array(bytes.buffer)};
}

export async function loadCity({progress=()=>{},scene,base,affected,material,makeBoxes,redraw,warn,
  compareMaterial,compact=false,stream=false,camera,controls}){
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4();
  function cameraFrustum(view){
    view.updateMatrixWorld();
    return frustum.setFromProjectionMatrix(matrix.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse),
      view.coordinateSystem,view.reversedDepth);
  }
  function visibleRegions(regions,view,orbit,distance=orbit?.getDistance()){
    const citywide=distance>=54000 && orbit.getPolarAngle()<.45;
    return overviewRegions(regions,view && cameraFrustum(view),view?.position,orbit?.target,citywide);
  }
  const url=import.meta.env.BASE_URL+'data/overview/';
  const fetchRegion=(region,signal)=>fetchOverviewRegion(url,region,signal);
  const streaming=compact && stream;
  const {index,packed}=streaming?{index:await fetchOverviewIndex(url)}:await loadOverview(progress);
  const initial=streaming?await initialOverview(
    visibleRegions(index.regions,camera,controls),fetchRegion):null;
  const tiles=streaming?index.regions.flatMap(region=>region.tiles):[];
  const overview=compact?mobileOverview(base,makeBoxes):null;
  const plan=compact?null:new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0x98989a}),index.count);
  const matrixBox=new THREE.Matrix4();
  if(plan){
    plan.count=0;
    plan.visible=false;
    base.add(plan);
  }
  const retained=new THREE.Group();
  base.add(retained);
  let removed=index.removed??0,restored=index.restored??0,hybrid=false;
  const footprints=new Set();
  const noExtraRoofs=new Float32Array();

  function populateTile(tile,records,start,end){
    const east=(tile.x-391)*1000,north=(5820-tile.y)*1000;
    if(compact && !needsOverviewClassification(records,start,end,east,north)){
      tile.packedBoxes=records.subarray(start,end);
      tile.extraRoofs=noExtraRoofs;
      tile.low=[];
      return;
    }
    const normal=[],extra=[],hits=[],potsdamer=[];
    const buckets=[normal,extra,hits,potsdamer];
    for(let i=start;i<end;i+=5){
      const left=records[i],top=records[i+1],right=records[i+2],bottom=records[i+3];
      const x=east+(left+right)/20,z=north+(top+bottom)/20;
      const w=(right-left)/10,d=(bottom-top)/10,h=records[i+4]/10;
      const kind=overviewDisposition(x,z,w,d);
      if(kind<2 && plan)plan.setMatrixAt(plan.count++,matrixBox.makeScale(w,1,d).setPosition(x,h,z));
      buckets[kind].push(x,z,w,d,h);
    }
    if(!streaming){
      removed+=(hits.length+potsdamer.length)/5;
      restored+=potsdamer.length/5;
    }
    if(compact){
      tile.boxes=Float32Array.from(normal);
      tile.extraRoofs=Float32Array.from(extra);
    }
    const retainedBoxes=makeBoxes(potsdamer,retained);
    if(streaming && retainedBoxes)retainedBoxes.material=compareMaterial();
    tile.low=[!compact && makeBoxes(normal,base),makeBoxes(hits,affected),retainedBoxes].filter(Boolean);
  }

  if(!streaming){
    let offset=0,lastYield=performance.now();
    for(const [x,y,n] of index.tiles){
      const tile=location(x,y,1),end=offset+5*n;
      populateTile(tile,packed,offset,end);
      tiles.push(tile);
      offset=end;
      if(performance.now()-lastYield>(compact?14:40)){
        progress(75+22*offset/packed.length,'Building the city');
        if(compact && globalThis.scheduler?.yield)await globalThis.scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        lastYield=performance.now();
      }
    }
  }
  // The Forum straddles the tile seam. Load a single model for both halves.
  const sony={asset:'sony-center'};
  const sonyTiles=tiles.filter(t=>t.x===389 && (t.y===5818 || t.y===5819));
  async function loadDetail(tile,signal){
    const {x,y}=tile;
    const path='detail/'+x+'_'+y;
    const data=streaming
      ? await fetchPack(import.meta.env.BASE_URL+'data/'+path+'.pack',signal).catch(()=>{
          signal.throwIfAborted();
          return binary(path,signal);
        })
      : await binary(path,signal);
    signal?.throwIfAborted();
    const {buckets,walls,potsdamerWalls,towerRanges,sonyWalls,sonyRoof}=decode(data,(x-391)*1000,(5820-y)*1000);
    const meshes=[];
    if(buckets[2].length || sonyWalls.length){
      // Survey wedges project all the way down to ground. Only index solid walls.
      tile.footprint=footprintIndex(buckets[2].concat(sonyWalls));
      footprints.add(tile.footprint);
      cx=Infinity;
    }
    if(sonyWalls.length || sonyRoof.length){
      tile.plainSony=shadedMesh(sonyWalls.concat(sonyRoof),compareMaterial());
      retained.add(tile.plainSony);
      meshes.push(tile.plainSony);
    }
    if(towerRanges.length===photographic.size){
      const points=towerRanges.reverse().flatMap(([start,n])=>buckets[2].splice(start,n));
      tile.plainTowers=shadedMesh(points,compareMaterial());
      retained.add(tile.plainTowers);
      meshes.push(tile.plainTowers);
    }
    for(const [i,points] of buckets.entries()){
      if(!points.length) continue;
      const mesh=shadedMesh(points,i?compareMaterial():material);
      [base,affected,retained][i].add(mesh);
      meshes.push(mesh);
    }
    if(walls.length){
      tile.facades=facadeMesh(walls,material);
      base.add(tile.facades);
    }
    if(potsdamerWalls.length){
      tile.potsdamer=facadeMesh(potsdamerWalls.filter(w=>!tile.plainTowers||!w.tower),material);
      retained.add(tile.potsdamer);
      if(tile.plainTowers){
        tile.plainWindows=facadeMesh(potsdamerWalls.filter(w=>w.tower),material);
        tile.potsdamer.add(tile.plainWindows);
      }
      if(potsdamerWalls.some(w=>w.shop)){
        tile.arcades=shopArcades(potsdamerWalls);
        tile.potsdamer.add(tile.arcades);
        footprints.add(tile.arcades.blocked);
      }
    }
    tile.high=meshes;
    showTile(tile);
    function release(){
      for(const mesh of meshes){
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      if(tile.facades){
        tile.facades.removeFromParent();
        tile.facades.geometry.dispose();
        tile.facades.dispose();
        tile.facades=null;
      }
      if(tile.arcades){
        footprints.delete(tile.arcades.blocked);
        tile.arcades.dispose();
        tile.arcades=null;
      }
      if(tile.plainWindows){
        tile.plainWindows.geometry.dispose();
        tile.plainWindows.dispose();
        tile.plainWindows=tile.plainTowers=null;
      }
      if(tile.potsdamer){
        tile.potsdamer.removeFromParent();
        tile.potsdamer.geometry.dispose();
        tile.potsdamer.dispose();
        tile.potsdamer=null;
      }
      if(tile.footprint){
        footprints.delete(tile.footprint);
        tile.footprint=null;
        cx=Infinity;
      }
      tile.plainSony=null;
      tile.high=null;
      showTile(tile);
    }
    return {release,bytes:compact?detailBytes(meshes,tile.facades,tile.potsdamer):0};
  }
  const mobileDetail=compact?cityDetailPool(loadDetail,redraw,warn):null;
  const updateDetail=mobileDetail?.update ?? pool(async tile=>(await loadDetail(tile)).release,redraw,warn);
  const updatePhotos=pool(async tile=>{
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const {scene:group}=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'data/'+(tile.asset??'potsdamer-towers')+'.glb');
    const materials=new Map();
    group.traverse(obj=>{
      if(!obj.isMesh)return;
      const source=obj.material;
      if(!materials.has(source)){
        if(source.map)source.map.anisotropy=4;
        materials.set(source,new THREE.MeshBasicMaterial({color:source.color,map:source.map,side:THREE.DoubleSide,
          transparent:source.transparent,opacity:source.opacity,depthWrite:!source.transparent}));
        if(source.emissive?.getHex()){
          const fabric=materials.get(source);
          fabric.sunlit=new THREE.MeshLambertMaterial({color:fabric.color,map:fabric.map,
            side:fabric.side,emissive:source.emissive});
        }
        source.dispose();
      }
      obj.material=materials.get(source);
    });
    group.position.set(-1300,0,1100);
    tile.photos=group;
    base.add(group);
    const refresh=tile===sony?showSony:()=>showTile(tile);
    refresh();
    return ()=>{
      tile.photos=null;
      group.removeFromParent();
      group.traverse(obj=>obj.geometry?.dispose());
      for(const mat of materials.values()){mat.map?.dispose();mat.sunlit?.dispose();mat.dispose()}
      refresh();
    };
  },redraw,warn);
  const updateAerial=aerialLayer(scene,index.aerial,redraw,warn);
  let flat=false,previousActive=new Set();
  function showSony(){
    // Switch both halves atomically, independent of fetch completion order.
    const ready=!!sony.photos && hybrid && sonyTiles.every(t=>t.plainSony && t.useDetail);
    if(sony.photos)sony.photos.visible=ready;
    for(const tile of sonyTiles){
      if(tile.plainSony)tile.plainSony.visible=tile.useDetail && !ready;
    }
  }
  function showTile(tile){
    const detailed=tile.high && tile.useDetail;
    if(tile.potsdamer)tile.potsdamer.visible=!!detailed && hybrid && tile.close;
    if(tile.facades)tile.facades.visible=!!detailed && tile.close;
    if(tile.high) for(const mesh of tile.high)mesh.visible=!!detailed;
    if(tile.x===389 && (tile.y===5818||tile.y===5819))showSony();
    const tiled=!!(tile.photos && tile.plainTowers && detailed && hybrid && tile.close);
    if(tile.photos)tile.photos.visible=tiled;
    if(tile.plainTowers){
      tile.plainTowers.visible=!!detailed && !tiled;
      tile.plainWindows.visible=!tiled;
    }
    if(tile.overview)tile.overview.visible=!detailed;
    for(const mesh of tile.low??[])mesh.visible=!detailed && (!flat || mesh.parent!==base);
  }
  function update(camera,controls,photo,moving,trees,mode,enabled,quality){
    const distance=controls.getDistance();
    const regions=streamed?.update(visibleRegions(index.regions,camera,controls,distance));
    if(!streamed)cameraFrustum(camera);
    const wasFlat=flat;
    flat=distance>13000 && controls.getPolarAngle()<.45;
    if(plan)plan.visible=flat;
    overview?.update(tiles,frustum,flat,regions?.map(region=>region.tiles));
    const selected=compact?mobileDetailTiles(tiles,frustum,camera.position,controls.target,distance,moving,quality):
      distance<13000?nearest(tiles,frustum,controls.target,30):[];
    const active=new Set(moving && !compact?selected.slice(0,8):selected);
    const nearSony=hybrid && Math.hypot(camera.position.x+1400,camera.position.z-995,camera.position.y)<1050
      && sonyTiles.some(t=>active.has(t));
    if(nearSony)for(const t of sonyTiles){
      active.add(t);
      if(!selected.includes(t))selected.push(t);
    }
    const changed=compact && flat===wasFlat?new Set([...previousActive,...active]):tiles;
    for(const tile of changed){
      tile.useDetail=active.has(tile);
      if(tile.x===392 && tile.y===5820 || tile.x===389 && (tile.y===5818||tile.y===5819))tile.close=tile.box.distanceToPoint(camera.position)<1100;
      showTile(tile);
    }
    previousActive=active;
    if(compact || !moving) updateDetail(selected);
    else updateDetail.pause();
    const photos=hybrid?selected.filter(t=>t.close && t.x===389 && t.y===5818):[];
    if(nearSony)photos.push(sony);
    updatePhotos(photos);
    trees?.(camera,controls.target,distance,frustum,mode,enabled,hybrid);
    updateAerial(photo,frustum,controls.target,distance);
  }
  // Reuse the overview bounds even while the detailed tile is streaming.
  // Only refresh a small walking neighbourhood after crossing 20 metres.
  let cx=Infinity,cz=Infinity,scenario,missingNearby=false;
  const nearby=[];
  function setPotsdamer(mode,modern){
    hybrid=modern;
    showSony();
    retained.visible=mode!=='germania'||modern;
    for(const mesh of retained.children)mesh.material=compareMaterial();
    cx=Infinity;
  }
  function blocked(x,z,germania){
    if(germania && hybrid)for(const contains of footprints)if(contains(x,z))return true;
    if(Math.abs(x-cx)>20 || Math.abs(z-cz)>20 || scenario!==germania){
      cx=x;cz=z;scenario=germania;nearby.length=0;
      missingNearby=false;
      for(const tile of tiles){
        if(Math.abs(tile.center.x-x)>overviewCollisionRange || Math.abs(tile.center.z-z)>overviewCollisionRange)continue;
        if(!tile.low){
          // Wait for cadastral footprints before allowing a walk through the tile.
          missingNearby=true;
          continue;
        }
        if(compact){
          const a=overviewRecords(tile);
          for(let i=0;i<a.length;i+=5){
            const u=a[i],v=a[i+1],w=a[i+2]/2+.32,d=a[i+3]/2+.32;
            if(Math.abs(u-x)<w+22 && Math.abs(v-z)<d+22)nearby.push({u,v,w,d});
          }
        }
        for(const mesh of tile.low){
          if(germania && (mesh.parent===affected || mesh.parent===retained && (!retained.visible||tile.footprint)))continue;
          const m=mesh.instanceMatrix.array;
          for(let i=0;i<m.length;i+=16){
            const u=m[i+12],v=m[i+14],w=m[i]/2+.32,d=m[i+10]/2+.32;
            if(Math.abs(u-x)<w+22 && Math.abs(v-z)<d+22)nearby.push({u,v,w,d});
          }
        }
      }
    }
    return missingNearby || nearby.some(r=>Math.abs(x-r.u)<r.w && Math.abs(z-r.v)<r.d);
  }
  const streamed=streaming?overviewStream(fetchRegion,(region,records)=>{
    for(const tile of region.tiles){
      populateTile(tile,records,tile.start,tile.end);
      showTile(tile);
    }
    cx=Infinity;
    return ()=>{
      overview.release(region.tiles);
      for(const tile of region.tiles){
        for(const mesh of tile.low){
          mesh.removeFromParent();
          mesh.dispose();
        }
        tile.low=tile.boxes=tile.packedBoxes=tile.extraRoofs=null;
      }
      cx=Infinity;
    };
  },initial,redraw,warn):null;
  function ready(view,orbit){
    return streamed?.ready(visibleRegions(index.regions,view,orbit)) ?? Promise.resolve();
  }
  return {count:index.count,removed,restored,tiles:tiles.length,update,blocked,setPotsdamer,ready,
    detailStats:()=>({...mobileDetail?.stats(),...overview?.stats(),...streamed?.stats()})};
}
