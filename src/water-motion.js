import {Frustum,Matrix4,Vector3} from 'three';

// A single clock keeps the map water and the two modelled reaches in step.
// Register each layer once, including the asynchronously loaded map.
export function waterMotion(compact){
  const meshes=new Set();
  const projection=new Matrix4(),local=new Matrix4(),eye=new Vector3(),frustum=new Frustum();
  let changed=true,near=false,last,seconds=0;
  const range=kind=>kind==='basin'?(compact?440:720):(compact?200:360);
  function add(group){
    group.traverse(mesh=>{
      const data=mesh.userData;
      if(!data.waterKind)return;
      data.waterRange=range(data.waterKind);
      data.waterNear=false;
      data.waterTime=seconds;
      meshes.add(mesh);
    });
    changed=true;
  }
  function remove(group){
    group.traverse(mesh=>meshes.delete(mesh));
    changed=true;
  }
  function inRange(mesh,camera){
    for(let obj=mesh;obj;obj=obj.parent)if(!obj.visible)return false;
    const {waterKind,waterBounds}=mesh.userData;
    const height=camera.position.y-waterBounds[0].max.y;
    if(height<=.04)return false;
    // At street level a far shore can sit just a few pixels below the
    // horizon. Fade to sky by ~1/80 of the view height. The shaders and
    // the capture gate must use the same range, also when zooming in.
    const projected=camera.isPerspectiveCamera?40*height*camera.projectionMatrix.elements[5]:Infinity;
    const waterRange=Math.min(range(waterKind),Math.max(90,projected));
    mesh.userData.waterRange=waterRange;
    if(height>waterRange)return false;
    const system=camera.coordinateSystem;
    if(waterKind==='basin'){
      // Test the actual rotated rectangle, not the land in its bounding box.
      mesh.updateWorldMatrix(true,false);
      const box=mesh.geometry.boundingBox;
      mesh.worldToLocal(eye.copy(camera.position));
      frustum.setFromProjectionMatrix(local.multiplyMatrices(projection,mesh.matrixWorld),system);
      return box.distanceToPoint(eye)<waterRange && frustum.intersectsBox(box);
    }
    frustum.setFromProjectionMatrix(projection,system);
    return waterBounds.some(box=>box.distanceToPoint(camera.position)<waterRange && frustum.intersectsBox(box));
  }
  function update(camera,time,dirty,animate){
    if(dirty || changed){
      camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      near=false;
      for(const mesh of meshes){
        mesh.userData.waterNear=inRange(mesh,camera);
        near ||= mesh.userData.waterNear;
      }
      changed=false;
    }
    // Reduced motion freezes ripples without turning off static reflections.
    if(!near || !animate){last=undefined;return false}
    if(last===undefined){last=time;return false}
    if(!dirty && time-last<(compact?80:50))return false;
    seconds+=Math.min(.2,Math.max(0,time-last)*.001);
    last=time;
    for(const mesh of meshes)mesh.userData.waterTime=seconds;
    return true;
  }
  return {add,remove,update};
}
