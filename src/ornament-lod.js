import * as T from 'three';

// Collapse subpixel relief in local metre cells. Retain the first actual
// vertex in each cell so colour, normals and UVs come from the original cast.
// Both levels share the same GPU attributes. Only the index buffer changes.
export function silhouette(source,step){
  const p=source.attributes.position,indices=source.index?.array;
  const cells=new Map(),representative=new Uint32Array(p.count);
  source.computeBoundingBox();
  const {min,max}=source.boundingBox;
  const nx=Math.ceil((max.x-min.x)/step)+1,ny=Math.ceil((max.y-min.y)/step)+1;
  for(let i=0;i<p.count;i++){
    const x=Math.floor((p.getX(i)-min.x)/step);
    const y=Math.floor((p.getY(i)-min.y)/step);
    const z=Math.floor((p.getZ(i)-min.z)/step);
    const key=x+nx*(y+ny*z);
    let vertex=cells.get(key);
    if(vertex===undefined){vertex=i;cells.set(key,i)}
    representative[i]=vertex;
  }
  const result=[],count=indices?.length??p.count;
  for(let j=0;j<count;j+=3){
    const a=representative[indices?indices[j]:j],b=representative[indices?indices[j+1]:j+1],c=representative[indices?indices[j+2]:j+2];
    if(a!==b&&b!==c&&a!==c)result.push(a,b,c);
  }
  if(!result.length || result.length>.8*count)return source;
  const low=new T.BufferGeometry();
  for(const [key,value] of Object.entries(source.attributes))low.setAttribute(key,value);
  low.setIndex(result);
  low.boundingBox=source.boundingBox.clone();
  low.boundingSphere=low.boundingBox.getBoundingSphere(new T.Sphere());
  return low;
}

export function ornamentLevels(hall){
  const levels=[];
  for(const [name,step] of [['Portico eagles',.21],['Corner quadrigas',.27],['Bronze trim',.19]]){
    const mesh=hall.getObjectByName(name);
    const full=mesh.geometry;
    levels.push({mesh,full,low:silhouette(full,step),near:false});
  }
  const eye=new T.Vector3();
  return (camera,quality)=>{
    eye.copy(camera.position);
    hall.worldToLocal(eye);
    // The threshold follows projected size rather than a fixed zoom step.
    const reach=350*camera.zoom/Math.tan(camera.fov*Math.PI/360)*(.75+.25*quality);
    for(const level of levels){
      const {mesh,full,low,near}=level;
      level.near=full.boundingBox.distanceToPoint(eye)<reach*(near?1.14:1);
      mesh.geometry=level.near?full:low;
    }
  };
}
