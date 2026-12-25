// Orthographic extraction from the same geometry as the interactive scene.
import * as THREE from 'three';
import {wings,sidewalks} from '../src/precincts.js';
import {runderBlocks,runderContext} from '../src/runder-plan.js';
import {palaceBlocks} from '../src/palace.js';
import {entrance,square} from '../src/square.js';
import {RUNDER_PLATZ,crossingAt} from '../src/alignment.js';
import {parkTrees,southApproach} from '../src/south-approach.js';
import {addAvenue} from '../src/germania.js';

export function layers(){
  const buildings=[...wings,...palaceBlocks,...[-1,1].map(s=>({x:s*(entrance+21),z:440,w:42,d:74}))].filter(b=>b.z+b.d/2>=300&&b.z-b.d/2<1650);
  const project=new THREE.Group();
  const avenue=addAvenue(project,new THREE.MeshBasicMaterial());
  const root=new THREE.Group();
  southApproach(root);
  function triangles(g){
    const p=g.index?g.toNonIndexed().attributes.position:g.attributes.position;
    let d='';
    for(let i=0;i<p.count;i+=3){
      if([0,1,2].every(j=>p.getZ(i+j)>2000))continue;
      d+='M'+[0,1,2].map(j=>[p.getX(i+j),p.getZ(i+j)].map(n=>+n.toFixed(2)).join(',')).join(' ')+'Z';
    }
    return d;
  }
  const approach=root.getObjectByName('Tiergarten · southern approach');
  return {buildings,runderBlocks,runderContext,sidewalks,trees:parkTrees,square,round:RUNDER_PLATZ,
    crossing:[-650,390].map(x=>[x,crossingAt(x)]),
    roads:avenue.filter(m=>m.geometry.type!=='PlaneGeometry').map(m=>triangles(m.geometry)).join(''),
    surfaces:approach.children.filter(c=>c.isMesh&&c.visible).map(m=>({kind:m.name,color:m.material.color.getHexString(),d:triangles(m.geometry)}))};
}
