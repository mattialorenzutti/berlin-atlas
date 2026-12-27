import {buildPortals} from './boulevard-portals.js';
import {drawPublicRealm} from './boulevard-public-realm.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {stoneUV} from './architectural-finishes.js';
import {buildWest} from './boulevard-west.js';
import {buildEast} from './boulevard-east.js';
import {buildCultural} from './boulevard-cultural.js';
import {memorialFinishes} from './army-command.js';

export function boulevardArchitecture(root,shaded,finishes,tamms){
  const batches=new Map();
  const centre=new T.Vector3();
  function collect(kind,layer){
    return (g,x,y,z,t=1)=>{
      const piece=shaded(g,x,y,z,t);
      piece.deleteAttribute('uv');
      piece.computeBoundingBox();
      piece.boundingBox.getCenter(centre);
      const span=layer==='structure'?420:180;
      const side=layer==='structure'?'axis':centre.x<0?'west':'east';
      const key=[kind,layer,side,Math.floor(centre.z/span)].join('/');
      if(!batches.has(key))batches.set(key,{kind,layer,parts:[]});
      batches.get(key).parts.push(piece);
    };
  }
  function sinks(layer){
    const add=collect('stone',layer);
    return {
      add,metal:collect('metal',layer),bronze:collect('bronze',layer),glass:collect('glass',layer),
      box:(x,y,z,w,h,d,t)=>add(new T.BoxGeometry(w,h,d),x,y,z,t),
      drum:(x,y,z,r,h,t,n=24)=>add(new T.CylinderGeometry(r,r,h,n),x,y,z,t)
    };
  }
  const structure=sinks('structure'),relief=sinks('relief'),detail=sinks('detail');
  for(const builder of [buildWest,buildEast,buildCultural])builder({...detail,structure,relief,tamms});
  buildPortals({...relief,detail,tamms});
  memorialFinishes({relief,detail});
  drawPublicRealm({...structure,tamms,garden:collect('garden','structure'),sculpture:relief.metal});
  const garden=new T.MeshBasicMaterial({color:0x799356,vertexColors:true});
  const zinc=new T.MeshBasicMaterial({map:finishes.metal.map,vertexColors:true});
  zinc.sunlit=new T.MeshStandardMaterial({map:zinc.map,vertexColors:true,roughness:.56,metalness:.33});
  const pane=new T.MeshBasicMaterial({color:0x4e6671,vertexColors:true});
  pane.sunlit=new T.MeshStandardMaterial({color:pane.color,vertexColors:true,roughness:.25,metalness:.22});
  const materials={garden,stone:finishes.stone,metal:zinc,bronze:finishes.metal,glass:pane};
  const meshes=[],decorations=[];
  for(const [key,{kind,layer,parts}] of batches){
    const geo=mergeGeometries(parts);
    geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2));
    stoneUV(geo,7.2,6.56);
    const mesh=new T.Mesh(geo,materials[kind]);
    mesh.name='Boulevard · '+key;
    root.add(mesh);
    meshes.push({mesh,kind});
    if(layer!=='structure'){
      geo.computeBoundingBox();
      mesh.userData.warmRange=layer==='detail'?260:680;
      decorations.push({mesh,layer,bounds:geo.boundingBox,
        margin:geo.boundingBox.clone().expandByScalar(30)});
    }
  }
  batches.clear();
  const frustum=new T.Frustum(),projection=new T.Matrix4(),inverse=new T.Matrix4(),eye=new T.Vector3();
  return {
    update(camera,compact=false){
      camera.updateWorldMatrix(true,false);
      root.updateWorldMatrix(true,false);
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(root.matrixWorld).invert());
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
      frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth);
      // Leave room for an off-screen facade to cast shadows across the view.
      // Separate enter and exit distances avoid flicker at a tier boundary.
      for(const {mesh,layer,bounds,margin} of decorations){
        const reach=compact?(layer==='detail'?170:440):mesh.userData.warmRange;
        mesh.visible=bounds.distanceToPoint(eye)<reach+(mesh.visible?35:0) && frustum.intersectsBox(margin);
      }
    },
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
