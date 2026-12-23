import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {conflicts} from './scenario.js';
import {pool} from './stream.js';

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

export async function addTrees(scene,redraw,warn){
  const response=await fetch(import.meta.env.BASE_URL+'data/trees.bin');
  if(!response.ok) throw Error('Tree layer unavailable');
  const buffer=await response.arrayBuffer(), data=new DataView(buffer);
  const index=treeIndex(buffer);
  const trunk=colorFaces(new THREE.CylinderGeometry(.035,.05,.5,5,1,true).translate(0,.25,0),'#897961');
  const crown=colorFaces(new THREE.IcosahedronGeometry(1).scale(.5,.36,.5).translate(0,.64,0),'#70a466');
  const full=mergeGeometries([trunk,crown]);
  const simple=colorFaces(new THREE.OctahedronGeometry(1).scale(.54,.43,.54).translate(0,.57,0),'#70a466');
  const material=new THREE.MeshBasicMaterial({vertexColors:true});
  const open=new Map(),matrix=new THREE.Matrix4(),tint=new THREE.Color();
  let mode='berlin';
  const update=pool(async tile=>{
    const mesh=new THREE.InstancedMesh(simple,material,tile.n);
    let kept=0,removed=tile.n;
    for(let j=0;j<tile.n;j++){
      const i=tile.start+j*6;
      const x=tile.x*250+data.getUint16(i,true)/10,z=tile.z*250+data.getUint16(i+2,true)/10;
      const h=data.getUint8(i+4)/4,d=data.getUint8(i+5)/4;
      const slot=conflicts(x,z,d,d)?--removed:kept++;
      mesh.setMatrixAt(slot,matrix.makeScale(d,h,d).setPosition(x,0,z));
      mesh.setColorAt(slot,tint.setScalar(.72+((j*17)%31)/70));
    }
    mesh.computeBoundingSphere();
    mesh.count=mode==='berlin'?tile.n:kept;
    mesh.geometry=tile.near?full:simple;
    scene.add(mesh);
    open.set(tile,{mesh,kept});
    return ()=>{scene.remove(mesh);mesh.dispose();open.delete(tile)};
  },redraw,warn);
  return (camera,target,distance,frustum,next,enabled)=>{
    mode=next;
    const candidates=[];
    if(enabled && distance<5400){
      const a=Math.floor(target.x/250),b=Math.floor(target.z/250);
      for(let x=a-6;x<=a+6;x++)for(let z=b-6;z<=b+6;z++){
        const tile=index.get(x*1000+z);
        if(!tile)continue;
        const center=new THREE.Vector3(x*250+125,10,z*250+125);
        if(!frustum.intersectsSphere(new THREE.Sphere(center,190)))continue;
        tile.range=center.distanceToSquared(target);
        tile.near=center.distanceToSquared(camera.position)<900**2;
        candidates.push(tile);
      }
    }
    update(candidates.sort((a,b)=>a.range-b.range).slice(0,64));
    for(const [tile,{mesh,kept}] of open){
      mesh.geometry=tile.near?full:simple;
      mesh.count=mode==='berlin'?tile.n:kept;
    }
  };
}
