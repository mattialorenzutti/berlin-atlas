import {facadeWalls,facadeMesh} from './facades.js';
import * as THREE from 'three';
import {aerialLayer,location,nearest,pool} from './stream.js';
import {customBuilding} from './landmarks.js';
import {conflicts} from './scenario.js';

async function binary(name) {
  const response = await fetch(import.meta.env.BASE_URL + 'data/' + name + '.bin');
  if (!response.ok) throw new Error(name);
  return response.arrayBuffer();
}

// Separate passes preserve bridge > water > street > park at city-scale zoom.
export async function addLandscape(scene) {
  const palette = {green:0x305342, roads:0x525258, water:0x207eaa, bridges:0x85858a};
  await Promise.all(Object.entries(palette).map(async ([name,color],i)=>{
    const xy = new Int16Array(await binary(name));
    const vertices = new Float32Array(xy.length / 2 * 3);
    for (let j=0, k=0; j<xy.length; j+=2) {
      vertices[k++] = xy[j];
      vertices[k++] = -.15 + .04*i;
      vertices[k++] = xy[j+1];
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
    const material = new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthWrite:false});
    const mesh = new THREE.Mesh(geometry,material);
    mesh.renderOrder = i-5;
    scene.add(mesh);
  }));
}

// Decode one CityGML building at a time and batch by tile and scenario.
export function decode(buffer, east, north) {
  const walls=[];
  const view = new DataView(buffer);
  const buckets = [[],[]];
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
    const out = buckets[hit];
    for (let j=0;j<points.length;j+=3) {
      out.push(east+points[j]/10,points[j+1]/10,north+points[j+2]/10);
    }
  }
  return {buckets,walls};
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
  return new THREE.Mesh(geometry,material);
}

export async function loadCity({scene,base,affected,material,makeBoxes,redraw,warn,compareMaterial}){
  const [index,buffer]=await Promise.all([
    fetch(import.meta.env.BASE_URL+'data/city.json').then(r=>r.json()),
    binary('overview')
  ]);
  const packed=new Int16Array(buffer);
  if(packed.length!==index.count*5) throw Error('Invalid overview');
  const tiles=[];
  // A single roof pass for the top-down overview. Reuse the same building bounds.
  const roof=new THREE.PlaneGeometry().rotateX(-Math.PI/2);
  const plan=new THREE.InstancedMesh(roof,new THREE.MeshBasicMaterial({color:0x98989a}),index.count);
  plan.count=0;
  const matrixBox=new THREE.Matrix4();
  base.add(plan);
  let offset=0,removed=0;
  for(const [x,y,n] of index.tiles){
    const tile=location(x,y,1);
    const normal=[],hits=[];
    for(let i=0;i<n;i++,offset+=5){
      const left=packed[offset],top=packed[offset+1],right=packed[offset+2],bottom=packed[offset+3];
      const cx=(x-391)*1000+(left+right)/20,cz=(5820-y)*1000+(top+bottom)/20;
      const w=(right-left)/10,d=(bottom-top)/10;
      const custom=customBuilding(cx,cz,w,d);
      const isHit=!custom && conflicts(cx,cz,w,d);
      if(isHit) removed++;
      else {
        plan.setMatrixAt(plan.count++,matrixBox.makeScale(w,1,d).setPosition(cx,packed[offset+4]/10,cz));
        if(custom)continue;
      }
      (isHit?hits:normal).push(cx,cz,w,d,packed[offset+4]/10);
    }
    tile.low=[makeBoxes(normal,base),makeBoxes(hits,affected)].filter(Boolean);
    tiles.push(tile);
  }
  const updateDetail=pool(async tile=>{
    const {x,y}=tile;
    const data=await binary('detail/'+x+'_'+y);
    const {buckets,walls}=decode(data,(x-391)*1000,(5820-y)*1000);
    const meshes=[];
    for(const [i,points] of buckets.entries()){
      if(!points.length) continue;
      const mesh=shadedMesh(points,i?compareMaterial():material);
      (i?affected:base).add(mesh);
      meshes.push(mesh);
    }
    if(walls.length){
      tile.facades=facadeMesh(walls,material);
      base.add(tile.facades);
    }
    tile.high=meshes;
    showTile(tile);
    return ()=>{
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
      tile.high=null;
      showTile(tile);
    };
  },redraw,warn);
  const updateAerial=aerialLayer(scene,index.aerial,redraw,warn);
  const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4();
  let flat=false;
  function showTile(tile){
    const detailed=tile.high && tile.useDetail;
    if(tile.facades)tile.facades.visible=!!detailed && tile.close;
    if(tile.high) for(const mesh of tile.high)mesh.visible=!!detailed;
    for(const mesh of tile.low)mesh.visible=!detailed && (!flat || mesh.parent===affected);
  }
  function update(camera,controls,photo,moving,trees,mode,enabled){
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const distance=controls.getDistance();
    flat=distance>13000 && controls.getPolarAngle()<.45;
    plan.visible=flat;
    const selected=distance<13000?nearest(tiles,frustum,controls.target,30):[];
    const active=new Set(moving?selected.slice(0,8):selected);
    for(const tile of tiles){
      tile.useDetail=active.has(tile);
      if(tile.x===392 && tile.y===5820)tile.close=tile.box.distanceToPoint(camera.position)<1100;
      showTile(tile);
    }
    if(!moving) updateDetail(selected);
    trees?.(camera,controls.target,distance,frustum,mode,enabled);
    updateAerial(photo,frustum,controls.target,distance);
  }
  // Reuse the overview bounds even while the detailed tile is streaming.
  // Only refresh a small walking neighbourhood after crossing 20 metres.
  let cx=Infinity,cz=Infinity,scenario;
  const nearby=[];
  function blocked(x,z,germania){
    if(Math.abs(x-cx)>20 || Math.abs(z-cz)>20 || scenario!==germania){
      cx=x;cz=z;scenario=germania;nearby.length=0;
      for(const tile of tiles){
        if(Math.abs(tile.center.x-x)>650 || Math.abs(tile.center.z-z)>650)continue;
        for(const mesh of tile.low){
          if(germania && mesh.parent===affected)continue;
          const m=mesh.instanceMatrix.array;
          for(let i=0;i<m.length;i+=16){
            const u=m[i+12],v=m[i+14],w=m[i]/2+.32,d=m[i+10]/2+.32;
            if(Math.abs(u-x)<w+22 && Math.abs(v-z)<d+22)nearby.push({u,v,w,d});
          }
        }
      }
    }
    return nearby.some(r=>Math.abs(x-r.u)<r.w && Math.abs(z-r.v)<r.d);
  }
  return {count:index.count,removed,tiles:tiles.length,update,blocked};
}
