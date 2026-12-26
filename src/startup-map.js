import * as T from 'three';
import {landscapeVertices,landscapePalette} from './geography.js';

// A short-lived base layer. The camera, the planned buildings and the
// gesture handler are shared with the later, fully streamed map.
export function startupLayer(buffer,makeBoxes){
  const [count,n,...sizes]=new Uint32Array(buffer,0,6);
  if(n%5 || sizes.some(size=>size%6) || 24+n*4+sizes.reduce((a,b)=>a+b*2,0)!==buffer.byteLength)
    throw Error('Invalid initial map');
  const layer=new T.Group();
  const buildings=makeBoxes(new Float32Array(buffer,24,n),layer);
  let offset=24+n*4;
  const surfaces=Object.values(landscapePalette).map((color,i)=>{
    const {vertices}=landscapeVertices(new Int16Array(buffer,offset,sizes[i]),-.15+.04*i,false);
    offset+=2*sizes[i];
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(vertices,3));
    const surface=new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide,depthWrite:false}));
    surface.renderOrder=i-5;
    layer.add(surface);
    return surface;
  });
  return {layer,count,dispose(){
    layer.removeFromParent();
    // Building geometry and material are shared with the permanent overview.
    buildings?.dispose();
    for(const mesh of surfaces){
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }};
}
