import {museumOpenings} from './museum.js';
import {plazaGate} from './plaza-gate.js';
import {lawns,crossing} from './civic-square.js';
import {historicLights,gardens} from './forecourt.js';
import {granite} from './granite.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {periodLamps} from './promenade.js';
import {forecourt,square,entrance} from './square.js';

export function historicSquare(){
  const group=new THREE.Group(),paving=[],fixtures=[];
  group.name='Großer Platz · 1942';
  const level=.54,sideStart=forecourt.z+forecourt.d/2,sideEnd=180;
  const center=0xfffaf0,fieldTone=0xf7f2e8,outer=0xe2dccc,band=0xb4afa4;
  const apron=[],gardenApron=[],reuse=[],drainage=[];
  function part(list,geo,x,y,z,color){
    const {position:p,uv}=geo.attributes;
    const tones=new Float32Array(p.count*3);
    const tint=new THREE.Color(color);
    for(let i=0;i<p.count;i++){
      tint.toArray(tones,3*i);
      if(list!==fixtures&&list!==drainage)uv.setXY(i,x+p.getX(i),z+p.getZ(i));
    }
    geo.setAttribute('color',new THREE.BufferAttribute(tones,3));
    list.push(geo.translate(x,y,z));
  }
  function field(left,right,start,end,y,color){
    part(paving,new THREE.PlaneGeometry(right-left,end-start).rotateX(-Math.PI/2),
      (left+right)/2,y,(start+end)/2,color);
  }
  function fieldEdges(left,right,start,end){
    return [[left,start],[right,start],[right,end],[left,end]];
  }
  const outline=points=>points.map(([x,z])=>new THREE.Vector2(x,-z));
  function stonePanel(list,edges,color,holes=[]){
    const plan=new THREE.Shape(outline(edges));
    for(const hole of holes)plan.holes.push(new THREE.Path(outline(hole)));
    part(list,new THREE.ShapeGeometry(plan).rotateX(-Math.PI/2),0,level,0,color);
  }
  // The survey overlay establishes the court envelopes. The paired bands
  // follow those envelopes with a short splay beside the galleries.
  const courtEdges=[-231,-181,-179,-177,-175,175,177,179,181,231];
  const squareEdges=[square.x-square.w/2,-220,-218,-216,-214,188,190,192,194,square.x+square.w/2];
  const tones=[outer,band,0xffffff,band,fieldTone,band,0xffffff,band,outer];
  const southEnd=square.z+square.d/2;
  const hallEnd=sideStart-forecourt.d;
  for(let i=0;i<tones.length;i++){
    const a=courtEdges[i],b=courtEdges[i+1],c=squareEdges[i],d=squareEdges[i+1];
    // Cut openings instead of stacking near-coplanar paving under water.
    // At district scale the granite depth bias can otherwise hide a basin.
    stonePanel(apron,fieldEdges(a,b,hallEnd,sideStart),tones[i]);
    const voids=i===4?gardens.map(({x,z,w,d})=>fieldEdges(x-w/2,x+w/2,z-d/2,z+d/2)):[];
    const approach=fieldEdges(a,b,hallEnd,sideStart);
    const splay=[[a,sideStart],[b,sideStart],[d,sideEnd],[c,sideEnd]];
    if(i===4)stonePanel(gardenApron,approach,tones[i],[...voids,...museumOpenings]);
    else gardenApron.push(apron.at(-1));
    stonePanel(apron,splay,tones[i]);
    gardenApron.push(apron.at(-1));
  }
  for(let i=0;i<tones.length;i++){
    const l=squareEdges[i],r=squareEdges[i+1];
    field(l,r,sideEnd,384,level,tones[i]);
    for(const [start,end,tint] of [[384,386,band],[386,388,0xffffff],[388,390,band],[390,southEnd,outer]]){
      if(i===4){
        field(l,-entrance,start,end,level,tint);
        field(-entrance,entrance,start,end,level,center);
        field(entrance,r,start,end,level,tint);
      }else{
        field(l,r,start,end,level,i===0||i===tones.length-1 ? outer : tint);
      }
    }
  }
  stonePanel(paving,[[courtEdges.at(-1),sideStart],[234,sideEnd],[squareEdges.at(-1),sideEnd]],outer);
  field(squareEdges.at(-1),234,sideEnd,southEnd,level,outer);
  // Fill the side passages below the original court floors (0.50 m).
  field(234,326,178,360,.43,0xd1cbbd);
  const stone=0xd5cbb7,iron=0x454947;
  function box(x,y,z,w,h,d,t){
    part(fixtures,new THREE.BoxGeometry(w,h,d),x,y,z,
      t>1 ? 0xfff3cf : t<.4 ? iron : stone);
  }
  function drum(x,y,z,r,h,t,n){
    part(fixtures,new THREE.CylinderGeometry(r,r,h,n),x,y,z,
      t>1 ? 0xfff3cf : t<.4 ? iron : stone);
  }
  const positions=historicLights;
  // Paired borders and cross joints follow the rhythm of the open colonnades.
  for(const s of [-1,1]){
    for(const x of [137,141,164,166])box(s*x,.528,forecourt.z,x<150 ? .85:.48,.034,forecourt.d,.48);
    for(let z=-14;z<160;z+=24){
      box(s*154,.53,z,34,.036,.44,.5);
      box(s*172,.534,z,4,.04,4,.59);
    }
  }
  for(const [x,z] of positions){
    box(x,.59,z,1.6,.14,1.6,.6);
    box(x,.69,z,1.24,.12,1.24,.5);
  }
  periodLamps(positions,{box,drum});
  // Continue the longitudinal slots through the splay. End each run
  // outside the transverse walk and keep gratings flush with the stone.
  const walkStart=crossing.z-crossing.d/2,walkEnd=crossing.z+crossing.d/2;
  for(const [courtX,squareX] of [[-178,-217],[178,191]]){
    for(const [x0,z0,x1,z1] of [
      [courtX,122,courtX,sideStart],[courtX,sideStart,squareX,sideEnd],
      [squareX,sideEnd,squareX,255],[squareX,walkEnd+19,squareX,378],
    ]){
      const dx=x1-x0,dz=z1-z0,length=Math.hypot(dx,dz);
      const slot=new THREE.Shape(outline([
        [x0-.07,z0],[x0+.07,z0],[x1+.07,z1],[x1-.07,z1],
      ]));
      part(drainage,new THREE.ShapeGeometry(slot).rotateX(-Math.PI/2),0,level+.004,0,iron);
      for(let d=6;d<length-1;d+=14){
        const grate=new THREE.BoxGeometry(.44,.012,.8).rotateY(Math.atan2(dx,dz));
        part(drainage,grate,x0+dx*d/length,level+.004,z0+dz*d/length,iron);
      }
    }
  }
  for(const [x,z] of positions){
    drum(x,2.05,z,.18,.11,.23,12);
    drum(x,6.3,z,.19,.1,.23,12);
    drum(x,7.27,z,.415,.046,.21,12);
    part(fixtures,new THREE.CylinderGeometry(.08,.42,.19,12),x,8.03,z,iron);
  }
  const slab=granite();
  const finish=slab({vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1});
  // Keep the same longitudinal bands in the civic square. Split each
  // strip at the crossing so adjoining surfaces meet edge to edge.
  for(const [start,end] of [[sideEnd,walkStart],[walkEnd,southEnd]]){
    const gardenHoles=lawns.filter(points=>points.every(([,z])=>z>start&&z<end));
    for(let i=0;i<tones.length;i++){
      const holes=i===4 ? gardenHoles : [];
      stonePanel(reuse,fieldEdges(squareEdges[i],squareEdges[i+1],start,end),tones[i],holes);
    }
  }
  const walkLeft=crossing.x-crossing.w/2,walkRight=crossing.x+crossing.w/2;
  for(const [left,right] of [[squareEdges[0],walkLeft],[walkRight,squareEdges.at(-1)]])
    stonePanel(reuse,fieldEdges(left,right,walkStart,walkEnd),outer);
  const path=slab({vertexColors:true,color:0xe5e9e7,
    polygonOffset:true,polygonOffsetFactor:-.5,polygonOffsetUnits:-1});
  const civicPaving=new THREE.Mesh(mergeGeometries(reuse),path);
  const apronMesh=new THREE.Mesh(mergeGeometries(apron),finish);
  apronMesh.name='Großer Platz · continuous forecourt paving';
  const civicApron=new THREE.Mesh(apronMesh.geometry,path);
  civicApron.name=apronMesh.name;
  const withGardens=mergeGeometries(gardenApron);
  function setGardens(enabled){
    civicApron.geometry=enabled?withGardens:apronMesh.geometry;
  }
  const drains=new THREE.Mesh(mergeGeometries(drainage),new THREE.MeshBasicMaterial({vertexColors:true}));
  drains.name='Großer Platz · longitudinal drainage';
  const civicDrains=drains.clone();
  civicPaving.add(civicApron,civicDrains);
  const ground=new THREE.Mesh(mergeGeometries(paving),finish);
  const lights=new THREE.Mesh(mergeGeometries(fixtures),new THREE.MeshBasicMaterial({vertexColors:true}));
  group.add(ground,lights,plazaGate(),apronMesh,drains);
  const plain=finish.clone();
  plain.map=null;
  plain.color.set(0xe0d9cb);
  return {group,civicPaving,setGardens,pavingMaterials:[finish,path],setMaterials(enabled){
    apronMesh.material=enabled ? finish : plain;
    civicApron.material=civicPaving.material=enabled ? path : plain;
    ground.material=enabled ? finish : plain;
  }};
}
