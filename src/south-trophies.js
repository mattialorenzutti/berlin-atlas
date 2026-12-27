import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bronzeMap,limestone,stoneUV} from './architectural-finishes.js';
import {relief} from './plaza-light.js';

function surface(parts,map,name,metal){
  const geometry=mergeGeometries(parts);
  stoneUV(geometry,metal?2.8:4.8,metal?2.5:3.6);
  const material=new T.MeshBasicMaterial({map,vertexColors:true});
  material.sunlit=new T.MeshStandardMaterial({
    map,vertexColors:true,...relief(map,metal?.018:.027),
    metalness:metal?.34:0,roughness:metal?.59:.83,
  });
  return {geometry,material,name};
}

function piece(parts,source,tint){
  const geometry=source.index?source.toNonIndexed():source;
  const normal=geometry.attributes.normal;
  const color=new T.Color(tint),shade=new T.Color();
  const rgb=new Float32Array(normal.count*3);
  for(let i=0;i<normal.count;i++){
    shade.copy(color).multiplyScalar(.78+.21*normal.getY(i)+.08*normal.getZ(i)).toArray(rgb,3*i);
  }
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
  parts.push(geometry);
}

let models;
function makeModels(){
  const stone=[],bronze=[];
  for(const [width,depth,bottom,height,tint] of [
    [5.8,8.2,0,.32,0x9d9482],
    [5.35,7.72,.32,.19,0xc4b8a0],
    [4.96,7.30,.51,.76,0xb8ac96],
    [5.18,7.50,1.27,.15,0xa59b89],
    [5.46,7.78,1.42,.25,0xd5c8af],
  ]){
    piece(stone,new T.BoxGeometry(width,height,depth).translate(0,bottom+height/2,0),tint);
  }

  // Sep. 392.12 documents the disposition of the displays. A pair of
  // solid discs and a tapered volume suggest the silhouette at plaza scale.
  for(const side of [-1,1]){
    piece(bronze,new T.CylinderGeometry(.97,.97,.22,18)
      .rotateX(Math.PI/2).translate(-.52,2.63,side*1.19),0x605748);
    piece(bronze,new T.CylinderGeometry(.75,.75,.13,18)
      .rotateX(Math.PI/2).translate(-.52,2.63,side*1.29),0x514a40);
  }
  piece(bronze,new T.BoxGeometry(2.65,.51,1.98)
    .rotateZ(.15).translate(-.62,2.67,0),0x4d463c);
  piece(bronze,new T.CylinderGeometry(.25,.47,3.75,12)
    .rotateZ(-Math.PI/2+.24).translate(.59,3.54,0),0x6c5d47);
  return [
    surface(stone,limestone(),'Piazzale 1942 · podi lapidei',false),
    surface(bronze,bronzeMap(),'Piazzale 1942 · sagome espositive',true),
  ];
}

export function trophies(parent,sites){
  const group=new T.Group();
  group.name='Piazzale sud · trofei 1942';
  if(sites.length){
    const transform=new T.Matrix4();
    for(const {geometry,material,name} of models??=makeModels()){
      const batch=new T.InstancedMesh(geometry,material,sites.length);
      batch.name=name;
      for(const [index,[x,z]] of sites.entries()){
        transform.makeRotationY(x>0?Math.PI:0).setPosition(x,.54,z);
        batch.setMatrixAt(index,transform);
      }
      batch.instanceMatrix.needsUpdate=true;
      batch.computeBoundingSphere();
      group.add(batch);
    }
  }
  parent.add(group);
  return group;
}
