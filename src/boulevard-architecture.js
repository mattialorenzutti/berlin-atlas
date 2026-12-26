import {buildPortals} from './boulevard-portals.js';
import {drawPublicRealm} from './boulevard-public-realm.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {stoneUV} from './architectural-finishes.js';
import {buildWest} from './boulevard-west.js';
import {buildEast} from './boulevard-east.js';
import {buildCultural} from './boulevard-cultural.js';

// Keep all roof silhouettes in the aerial view. Group smaller pieces by
// section of the axis so buildings behind a pedestrian leave the frustum.
export function boulevardArchitecture(root,shaded,finishes,tamms){
  const batches=new Map();
  function collect(kind){
    return (g,x,y,z,t=1)=>{
      const piece=shaded(g,x,y,z,t);
      piece.deleteAttribute('uv');
      const band=Math.floor(piece.attributes.position.getZ(0)/420);
      const key=kind+'/'+band;
      if(!batches.has(key))batches.set(key,{kind,parts:[]});
      batches.get(key).parts.push(piece);
    };
  }
  const add=collect('stone'),metal=collect('metal'),glass=collect('glass');
  const box=(x,y,z,w,h,d,t)=>add(new T.BoxGeometry(w,h,d),x,y,z,t);
  const drum=(x,y,z,r,h,t,n=24)=>add(new T.CylinderGeometry(r,r,h,n),x,y,z,t);
  for(const builder of [buildWest,buildEast,buildCultural])builder({add,box,drum,metal,glass,tamms});
  buildPortals({add,metal,tamms});
  drawPublicRealm({box,add,metal,tamms,garden:collect('garden')});
  const garden=new T.MeshBasicMaterial({color:0x799356,vertexColors:true});
  const zinc=new T.MeshBasicMaterial({map:finishes.metal.map,vertexColors:true});
  zinc.sunlit=new T.MeshStandardMaterial({map:zinc.map,vertexColors:true,roughness:.56,metalness:.33});
  const pane=new T.MeshBasicMaterial({color:0x4e6671,vertexColors:true});
  pane.sunlit=new T.MeshStandardMaterial({color:pane.color,vertexColors:true,roughness:.25,metalness:.22});
  const materials={garden,stone:finishes.stone,metal:zinc,glass:pane};
  const meshes=[];
  for(const [key,{kind,parts}] of batches){
    const geo=mergeGeometries(parts);
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    stoneUV(geo,7.2,6.56);
    const mesh=new T.Mesh(geo,materials[kind]);
    mesh.name='Boulevard · '+key;
    root.add(mesh);
    meshes.push({mesh,kind});
  }
  batches.clear();
  return {
    finish(year,textured,plain){
      zinc.color.set(year===1942?0xa0998a:0x7d9b98);
      zinc.sunlit.color.copy(zinc.color);
      for(const {mesh,kind} of meshes){
        mesh.material=textured?materials[kind]:plain;
      }
    },
    light(setting){
      pane.sunlit.emissive.setHex(setting==='night'?0x604832:setting==='late'?0x3b3024:0);
    }
  };
}
