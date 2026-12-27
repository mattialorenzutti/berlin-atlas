import {Box3,BufferAttribute} from 'three';

export function markWater(mesh,kind,flow,edge){
  const geometry=mesh.geometry;
  const count=geometry.attributes.position.count;
  if(!flow){
    flow=new Float32Array(count*2);
    for(let i=0;i<count;i++)flow[i*2]=-1;
  }
  geometry.setAttribute('waterFlow',new BufferAttribute(flow,2));
  geometry.setAttribute('waterEdge',new BufferAttribute(edge??new Float32Array(count).fill(1),1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  mesh.userData.waterKind=kind;
}

// Preserve the original map draw call while keeping nearby-water queries local.
// Union triangle bounds within each cell without joining disconnected districts.
export function waterBounds(vertices){
  const cells=new Map();
  const size=200;
  for(let i=0;i<vertices.length;i+=9){
    const x0=Math.min(vertices[i],vertices[i+3],vertices[i+6]);
    const x1=Math.max(vertices[i],vertices[i+3],vertices[i+6]);
    const z0=Math.min(vertices[i+2],vertices[i+5],vertices[i+8]);
    const z1=Math.max(vertices[i+2],vertices[i+5],vertices[i+8]);
    const x=Math.floor((x0+x1)/(2*size)),z=Math.floor((z0+z1)/(2*size));
    const id=x*4096+z;
    let box=cells.get(id);
    if(!box){
      box=new Box3();
      // Retain indices into the existing position buffer. The coarse
      // bounds can span dry land between two bends in a waterway.
      box.waterFaces={vertices,offsets:[]};
      cells.set(id,box);
    }
    box.waterFaces.offsets.push(i);
    box.min.set(Math.min(box.min.x,x0),vertices[i+1],Math.min(box.min.z,z0));
    box.max.set(Math.max(box.max.x,x1),vertices[i+1],Math.max(box.max.z,z1));
  }
  return [...cells.values()];
}

export function reachFlow(positions,sections,direction){
  const flow=new Float32Array(positions.count*2);
  const centres=sections.map(([x,n,s])=>[x,(n+s)/2]);
  const tangents=new Map(centres.map(([x],i)=>{
    const [a,b]=centres[Math.max(0,i-1)], [u,v]=centres[Math.min(i+1,centres.length-1)];
    const scale=direction/Math.hypot(u-a,v-b);
    return [x,[(u-a)*scale,(v-b)*scale]];
  }));
  for(let i=0;i<positions.count;i++)flow.set(tangents.get(positions.getX(i)),i*2);
  return flow;
}
