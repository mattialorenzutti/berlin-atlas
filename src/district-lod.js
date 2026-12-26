import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ARCH_DISTANCE} from './alignment.js';
import {stationFront} from './sued-plan.js';

// Distant envelopes remain visible while a close model waits for an idle
// turn. Values are metres in the same local frame as the finished models.
export function stationEnvelope(){
  const pieces=[];
  function slab(x,y,z,w,h,d){
    pieces.push(new T.BoxGeometry(w,h,d).translate(x,y,z+stationFront));
  }
  slab(0,20,30,400,40,60);
  slab(0,26,30,90,52,60);
  slab(0,19,220,368,38,320);
  for(let i=-4;i<=4;i++)slab(0,39,220+i*35,320,2,5);
  slab(0,21,411,400,42,62);
  slab(0,25,415,64,50,70);
  for(const s of [-1,1]){
    slab(s*120,12,470,160,24,14);
    for(const x of [47,120,193])slab(s*x,12,453,14,24,22);
  }
  return mergeGeometries(pieces);
}

export function archEnvelope(){
  const outline=new T.Shape();
  outline.moveTo(-81,0);
  outline.lineTo(-44,0);
  outline.absarc(0,41,44,Math.PI,0,true);
  outline.lineTo(44,0);
  outline.lineTo(81,0);
  outline.lineTo(81,117);
  outline.lineTo(-81,117);
  outline.closePath();
  return new T.ExtrudeGeometry(outline,{depth:119,bevelEnabled:false,curveSegments:16})
    .translate(0,0,ARCH_DISTANCE-59.5);
}

export function idleTask(run){
  if(typeof requestIdleCallback==='function'){
    const id=requestIdleCallback(run,{timeout:300});
    return ()=>cancelIdleCallback(id);
  }
  const id=setTimeout(run,16);
  return ()=>clearTimeout(id);
}

// A single owner for a near model. Keep the generated geometry on return
// trips; remove the whole subtree from render and shadow passes at distance.
export function districtModel(parent,plain,geometry,build,redraw,schedule=idleTask){
  const group=new T.Group(),detail=new T.Group();
  group.name='Progressive district';
  const stone=new T.MeshBasicMaterial({color:0xdbcdb7});
  const shell=new T.Mesh(geometry,stone);
  const colors=new Float32Array(geometry.attributes.position.count*3).fill(1);
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.computeBoundingBox();
  const bounds=geometry.boundingBox.clone().expandByScalar(60);
  const eye=new T.Vector3(),inverse=new T.Matrix4(),projection=new T.Matrix4(),frustum=new T.Frustum();
  group.add(shell,detail);
  parent.add(group);
  let year=1942,textured=true,light='day',model,cancel,near=false;
  function finish(){
    stone.color.setHex(year===1942?0xdbcdb7:0xd4d2c6);
    shell.material=textured?stone:plain;
    model?.finish(year,textured);
    model?.light(light);
  }
  function sync(){
    detail.visible=near && !!model;
    shell.visible=!detail.visible;
  }
  sync();
  function load(){
    cancel=undefined;
    if(!near)return;
    detail.updateWorldMatrix(true,false);
    model=build(detail);
    finish();
    sync();
    redraw();
  }
  return {
    update(camera,moving){
      parent.updateWorldMatrix(true,false);
      camera.updateMatrixWorld();
      eye.copy(camera.position).applyMatrix4(inverse.copy(parent.matrixWorld).invert());
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(parent.matrixWorld);
      frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth);
      const distance=bounds.distanceToPoint(eye);
      near=distance<(near?1900:1600) && frustum.intersectsBox(bounds);
      if(!near && cancel){cancel();cancel=undefined}
      if(near && !model && !cancel && (!moving || distance<400))cancel=schedule(load);
      sync();
      if(detail.visible)model.update?.(camera);
    },
    finish(next,enabled){year=next;textured=enabled;finish()},
    light(setting){if(light!==setting){light=setting;model?.light(setting)}},
    state:()=>detail.visible?'detail':cancel?'pending':'envelope'
  };
}
