import * as T from 'three';
import {RUNDER_PLATZ} from './alignment.js';
import {basinRadius} from './apollo.js';

// Concentric ashlar courses are an interpretation of the central apron.
// Fit them between the basin and the estimated 51 m stone edge.
export function apolloApron(){
  const geometry=new T.BufferGeometry(),positions=[],colors=[];
  const color=new T.Color();
  const courses=[basinRadius,34.72,37.3,40.1,42.9,45.7,48.5,49.85,51];
  const segments=120,step=2*Math.PI/segments;
  for(let course=0;course<courses.length-1;course++){
    const border=course===0 || course>=courses.length-3;
    for(let i=0;i<segments;i++){
      const variation=Math.sin(i*27.53+course*11.8)*.016;
      const base=color.setHex(border?0xb2aa9b:0xc6beaf).multiplyScalar(1+variation);
      const stagger=.5*(course%2);
      const start=(i+stagger)*step,end=start+step;
      const inner=courses[course],outer=courses[course+1];
      // A narrow flat margin reads as a joint from above without catching feet.
      for(const [angle,radius] of [[start,inner],[end,outer],[end,inner],[start,inner],[start,outer],[end,outer]]){
        positions.push(radius*Math.sin(angle),.472,radius*Math.cos(angle));
        const joint=angle===start || radius===inner;
        const tone=joint?.974:1;
        colors.push(base.r*tone,base.g*tone,base.b*tone);
      }
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const options={vertexColors:true};
  const material=new T.MeshBasicMaterial(options);
  material.sunlit=new T.MeshStandardMaterial({...options,roughness:.9});
  const mesh=new T.Mesh(geometry,material);
  mesh.position.z=RUNDER_PLATZ.z;
  mesh.name='Runder Platz · concentric apron paving';
  return mesh;
}
