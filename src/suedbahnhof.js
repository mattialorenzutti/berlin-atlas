import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {stoneUV} from './architectural-finishes.js';
import {stationFront} from './sued-plan.js';
import {buildNorth} from './sued-north.js';
import {buildSouth} from './sued-south.js';
import {buildEntrance,buildFittings,wayfinding} from './sued-fittings.js';
import {buildTrains,buildSteam,buildElectric} from './sued-trains.js';
import {buildConcourse} from './sued-concourse.js';

const palette={
  stone:0xe3d9c5,trim:0xf9f0df,granite:0xafa38f,metal:0x786858,
  glass:0x516878,shadow:0x37332f,roof:0x777c79,light:0xffefd5,
  timber:0x6b4533,contemporary:0x609894,tactile:0xb89b61,
};

export function southernTerminal(parent,finishes,plain){
  const root=new T.Group();
  root.name='Südbahnhof · Rimpl';
  root.position.z=stationFront;
  parent.add(root);
  const materials={},meshes=[];
  for(const [name,color] of Object.entries(palette)){
    const m=new T.MeshBasicMaterial({color,vertexColors:true});
    const metal=name==='metal'||name==='roof';
    m.sunlit=new T.MeshStandardMaterial({color,vertexColors:true,
      metalness:metal?.35:name==='glass'?.22:0,roughness:metal?.54:name==='glass'?.23:.88});
    materials[name]=m;
  }
  // Only large slabs need independent, world-scale texture coordinates.
  // Repeated mouldings and panes share one unit mesh per finish and section.
  const cube=new T.BoxGeometry();
  const tones=[];
  for(const n of [1.01,.9,1.12,.64,.97,.96])tones.push(...Array(12).fill(n));
  cube.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  const batch=new Map(),pieces=new Map();
  let zone;
  function store(map,key,item){
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(item);
  }
  function add(g,x,y,z,kind,tone=1){
    const part=g.index?g.toNonIndexed():g.clone();
    part.translate(x,y,z);
    const n=part.attributes.normal;
    const color=new Float32Array(n.count*3);
    for(let i=0;i<n.count;i++)color.fill(tone*(.92+.18*n.getY(i)-.08*n.getX(i)),3*i,3*i+3);
    part.setAttribute('color',new T.BufferAttribute(color,3));
    if(!part.attributes.uv)part.setAttribute('uv',new T.BufferAttribute(new Float32Array(n.count*2),2));
    store(pieces,zone+'/'+kind,part);
  }
  function box(x,y,z,w,h,d,kind,tone=1){
    if(kind==='stone' && (w*h>70||h*d>70||w*d>150)){
      add(new T.BoxGeometry(w,h,d),x,y,z,'masonry',tone);
      return;
    }
    const small=Math.max(w,h,d)<4||Math.min(w*h,w*d,h*d)<.04;
    store(batch,zone+'/'+kind+(small?'/fine':''),[x,y,z,w,h,d,tone]);
  }
  for(const [name,build] of Object.entries({north:buildNorth,south:buildSouth,rail:buildTrains,bridge:buildConcourse,fittings:buildFittings,steam:buildSteam,electric:buildElectric})){
    zone=name;
    build({box,add,steam:false});
  }
  for(const [name,modern] of [['entry1942',false],['entry2026',true]]){
    zone=name;
    buildEntrance({box},modern);
  }
  materials.masonry=finishes.stone;
  function attach(key,mesh){
    const [area,kind,fine]=key.split('/');
    const surface=materials[kind];
    if(!surface)throw new Error('Unknown terminal finish '+kind);
    mesh.name='Südbahnhof · '+key;
    mesh.material=surface;
    meshes.push({mesh,surface,fine,area});
    root.add(mesh);
  }
  const matrix=new T.Matrix4(),color=new T.Color();
  for(const [key,rows] of batch){
    const mesh=new T.InstancedMesh(cube,plain,rows.length);
    rows.forEach(([x,y,z,w,h,d,t],i)=>{
      mesh.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,color.setRGB(t,t,t));
    });
    mesh.computeBoundingSphere();
    attach(key,mesh);
  }
  for(const [key,list] of pieces){
    const geometry=mergeGeometries(list);
    if(key.endsWith('/masonry'))stoneUV(geometry,6.8,4.8);
    attach(key,new T.Mesh(geometry,plain));
  }
  pieces.clear();batch.clear();
  const signs=wayfinding(root);
  let modern=false;
  let distance=0;
  const centre=new T.Vector3(0,15,stationFront+220);
  const position=new T.Vector3();
  function updateMeshes(){
    for(const {mesh,fine,area} of meshes){
      const train=area==='steam'||area==='electric';
      const entry=area==='entry1942'||area==='entry2026';
      mesh.visible=(!fine||distance<1300)&&
        (!train||(distance<690&&(area==='electric')===modern))&&
        (!entry||(distance<800&&(area==='entry2026')===modern));
    }
  }
  updateMeshes();
  return {
    update(camera){
      position.copy(centre).applyMatrix4(parent.matrixWorld);
      distance=position.distanceTo(camera.position);
      root.visible=distance<12000;
      signs.group.visible=distance<800;
      updateMeshes();
    },
    finish(year,textured){
      modern=year===2026;
      signs.finish(modern);
      updateMeshes();
      for(const {mesh,surface} of meshes)mesh.material=textured?surface:plain;
      for(const [name,tint] of [['roof',year===1942?0x797a75:0x66847e],['metal',year===1942?0x786858:0x466467]]){
        materials[name].color.setHex(tint);
        materials[name].sunlit.color.copy(materials[name].color);
      }
    },
    light(setting){
      signs.light(setting);
      const night=setting==='night',late=setting==='late';
      materials.glass.sunlit.emissive.setHex(night?0x745739:late?0x413435:0x15212b);
      materials.light.sunlit.emissive.setHex(night?0xffc577:late?0xe6a96a:0xffedc8);
      materials.light.sunlit.emissiveIntensity=night?3.2:1.6;
    }
  };
}
