import {contemporary,surface,contact} from './street.js';
import * as THREE from 'three';

// Interpretive pedestrian sample in the hall frame. Bounds in whole metres.
// The last stretch passes through the portal to the inner court.
export const walk=[
  [-41,-33,391,473],
  [33,41,391,473],
  [41,44,399,473],
  [-44,-41,399,473],
  [41,205,391,399],
  [-232,-41,391,399],
  [-232,-224,278,391],
  [-254,-232,278,286]
];
export const lamps=[];
for(let z=414;z<=462;z+=24)lamps.push([-34,z],[34,z]);
for(let x=50;x<=194;x+=24)lamps.push([x,392]);
for(let x=-50;x>=-218;x-=24)lamps.push([x,392]);
for(let z=302;z<=374;z+=24)lamps.push([-225,z]);

export function promenade(parent,material,{box,drum,add}){
  const stones=[];
  for(const [left,right,start,end] of walk){
    const w=right-left,d=end-start;
    box(left+w/2,.5,start+d/2,w,.24,d,.32);
    for(let x=left;x<right;x++)for(let z=start;z<end;z++){
      const kerb=((x===-34 || x===33) && z>=391)||(z===391 && x>=-224)||(x===-225 && z<391);
      stones.push([x,z,kerb ? .98 : .72+.11*Math.abs(Math.sin(x*19+z*73))]);
    }
  }
  // One draw call for all slabs, with recessed joints over a dark bed.
  const slab=new THREE.BoxGeometry(.984,.03,.984);
  const tones=new Float32Array(slab.attributes.position.count*3);
  for(let i=0;i<slab.attributes.normal.count;i++){
    tones.fill(slab.attributes.normal.getY(i)>0 ? 1 : .47,i*3,i*3+3);
  }
  slab.setAttribute('color',new THREE.BufferAttribute(tones,3));
  const paving=new THREE.InstancedMesh(slab,material,stones.length);
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  stones.forEach(([x,z,t],i)=>{
    paving.setMatrixAt(i,matrix.makeTranslation(x+.5,.635,z+.5));
    paving.setColorAt(i,color.setRGB(t,t,t));
  });
  parent.add(paving);
  const modern=new THREE.Group();
  modern.name='Street furniture 2026';
  modern.visible=false;
  const shade=contact(parent,lamps.map(([x,z])=>[x,z,1.9,1.9]));
  parent.add(modern);
  const setFurniture=contemporary(modern,material);
  const stone=new THREE.MeshBasicMaterial({vertexColors:true,map:surface('stone'),color:'#f2eadc'});
  const original=paving.instanceColor;
  const repaired=original.clone();
  stones.forEach(([x,z],i)=>{
    if(Math.abs(31*x+17*z)%47<3)repaired.setXYZ(i,.55,.58,.61);
  });
  // Flush transitions to the avenue (0.40) and the court (0.80).
  for(const [x,z,y,angle] of [[-37,475,.525,0],[37,475,.525,0],[-256,282,.725,Math.PI/2]]){
    // Fill the three metres beside each former 8 m ramp up to the plinth.
    const ramp=new THREE.BoxGeometry(angle?8:11,.2,4);
    const p=ramp.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)-p.getZ(i)*(angle ? .075 : .125)/2);
    ramp.computeVertexNormals();
    add(ramp.rotateY(angle),angle?x:x+Math.sign(x)*1.5,y-.1,z,.77);
  }
  periodLamps(lamps,{box,drum});
  return (year,textured)=>{
    modern.visible=year===2026;
    paving.material=textured ? stone : material;
    paving.instanceColor=modern.visible && textured ? repaired : original;
    shade(textured);
    setFurniture(textured);
  };
}

export function periodLamps(positions,{box,drum}){
  for(const [x,z] of positions){
    box(x,.76,z,1,.22,1,.44);
    for(const [y,r,h,t] of [
      [1.28,.32,.82,.24],[1.76,.36,.14,.45],[4.25,.115,4.9,.19],
      [6.55,.21,.36,.29],[6.8,.49,.16,.22],[7.32,.4,.88,1.32],
      [7.82,.51,.14,.21],[7.97,.33,.16,.32],[8.14,.085,.2,.19]
    ])drum(x,y,z,r,h,t,12);
    for(const dx of [-.29,.29])for(const dz of [-.29,.29])
      box(x+dx,7.32,z+dz,.048,.9,.048,.18);
  }
}
