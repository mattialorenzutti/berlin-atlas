import {Frustum,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {archNorth,eyeHeight,floorAt} from './walking.js';

// Upload the north approach a few meshes at a time on existing stationary
// Walk frames. Use the real lighting path so the first visit also reuses
// its materials, instance buffers and shader bindings.
export function archWarmup(){
  const projection=new Matrix4(),live=new Frustum(),active=[];
  const ready=new Set();
  let queue,passengers,epoch;

  function select(scene,camera,modern){
    const {x,z,yaw,pitch}=archNorth;
    const target=new PerspectiveCamera(camera.aspect<1?79:66,camera.aspect,.3,camera.far);
    target.position.set(x,eyeHeight+floorAt(x,z,true,modern),z);
    target.rotation.set(pitch,-yaw,0,'YXZ');
    target.updateMatrixWorld();
    const view=new Frustum().setFromProjectionMatrix(projection.multiplyMatrices(
      target.projectionMatrix,target.matrixWorldInverse));
    const eye=new Vector3(),items=[];
    scene.updateMatrixWorld();
    scene.traverse(mesh=>{
      if(!mesh.isMesh || !mesh.frustumCulled)return;
      if(modern && mesh.userData.warmPassengers && !mesh.visible){
        passengers=mesh;
        return;
      }
      const range=mesh.userData.warmRange;
      if(!mesh.visible && !range)return;
      if(!mesh.material.isMeshBasicMaterial || mesh.userData.waterKind)return;
      if(!view.intersectsObject(mesh) || live.intersectsObject(mesh))return;
      for(let group=mesh.parent;group;group=group.parent)if(!group.visible)return;
      if(range && mesh.geometry.boundingBox.distanceToPoint(
        mesh.worldToLocal(eye.copy(target.position)))>range)return;
      items.push(mesh);
    });
    return items.sort((a,b)=>Number(!!b.material.sunlit?.map)-Number(!!a.material.sunlit?.map)
      || b.geometry.attributes.position.count-a.geometry.attributes.position.count);
  }

  function prepare(scene,camera,modern){
    if(ready.has(modern))return;
    if(epoch!==modern){
      epoch=modern;
      queue=passengers=null;
    }
    // Direct links and visitors already in the district load it normally.
    if((camera.position.x-archNorth.x)**2+(camera.position.z-archNorth.z)**2<500**2){
      queue=passengers=null;
      ready.add(modern);
      return;
    }
    live.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,
      camera.matrixWorldInverse),camera.coordinateSystem,camera.reversedDepth);
    queue??=select(scene,camera,modern);
    if(passengers && modern && !passengers.visible){
      if(passengers.userData.warmPassengers(performance.now()+1.5)){
        queue.unshift(passengers);
        passengers=null;
      }
    }else passengers=null;
    let vertices=0;
    while(queue.length && active.length<10 && vertices<90000){
      const mesh=queue.shift();
      // The observer may have moved since selection. Only bypass the CPU
      // frustum test for objects that the GPU will clip out of this view.
      if(!mesh.parent || !mesh.frustumCulled || live.intersectsObject(mesh))continue;
      const {geometry,visible}=mesh;
      if(!visible && !mesh.userData.warmRange && !mesh.userData.warmPassengers)continue;
      active.push({mesh,visible,count:geometry.drawRange.count});
      if(!visible){
        // The distance-limited facades and passengers own their geometry.
        // A zero draw range prepares bindings without drawing or casting.
        geometry.drawRange.count=0;
        mesh.visible=true;
      }
      mesh.frustumCulled=false;
      vertices+=geometry.attributes.position.count;
      if(mesh.material.sunlit?.map)break;
    }
    if(!queue.length && !passengers)ready.add(modern);
  }

  function restore(){
    for(const {mesh,visible,count} of active){
      mesh.frustumCulled=true;
      mesh.visible=visible;
      if(!visible)mesh.geometry.drawRange.count=count;
    }
    active.length=0;
  }
  return {prepare,restore};
}
