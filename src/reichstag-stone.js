import * as THREE from 'three';

// Five courses of ~735 mm. Project once per triangle in the building
// frame, so windows, mouldings and wall sections share a common scale.
export function masonryUV(geometry,radius=0){
  const {position:p,normal:n,uv}=geometry.attributes;
  const repeat=3.675;
  // CylinderGeometry already unwraps a full turn with a single seam.
  const turns=Math.max(1,Math.round(2*Math.PI*radius/repeat));
  for(let i=0;i<p.count;i+=3){
    const x=n.getX(i)+n.getX(i+1)+n.getX(i+2);
    const y=n.getY(i)+n.getY(i+1)+n.getY(i+2);
    const z=n.getZ(i)+n.getZ(i+1)+n.getZ(i+2);
    const top=Math.abs(y)>Math.max(Math.abs(x),Math.abs(z));
    const front=Math.abs(x)>Math.abs(z);
    for(let j=i;j<i+3;j++){
      const u=top?p.getX(j):front?-Math.sign(x)*p.getZ(j):Math.sign(z)*p.getX(j);
      const v=top?-Math.sign(y)*p.getZ(j):p.getY(j);
      uv.setXY(j,radius && !top?uv.getX(j)*turns:u/repeat,v/repeat);
    }
  }
}

export async function loadSandstone(){
  const loader=new THREE.TextureLoader();
  const files=['color','normal','surface'];
  const results=await Promise.allSettled(files.map(name=>
    loader.loadAsync(import.meta.env.BASE_URL+'materials/reichstag/'+name+'.jpg')));
  const error=results.find(r=>r.status==='rejected');
  if(error){
    for(const r of results)r.value?.dispose();
    throw error.reason;
  }
  const [map,normalMap,roughnessMap]=results.map(({value:texture},i)=>{
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=4;
    texture.colorSpace=i===0?THREE.SRGBColorSpace:THREE.NoColorSpace;
    texture.needsUpdate=true;
    return texture;
  });
  return {map,normalMap,roughnessMap};
}
