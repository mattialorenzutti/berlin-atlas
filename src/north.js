import {riverGardens} from './river-gardens.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {northShift,basin,district,northWings,oldBend,river,reaches,banks,waterOutline} from './north-plan.js';
import {addGermaniaFacades} from './germania-facades.js';
import {markWater,reachFlow} from './water-geometry.js';

// Bake diffuse tones into a small number of static meshes like the southern plan.
function batch(parent,material){
  const parts=[];
  function add(g,x,y,z,ink){
    const geo=g.index?g.toNonIndexed():g;
    const n=geo.attributes.normal,colors=new Float32Array(n.count*3);
    const color=typeof ink==='number'?new THREE.Color().setScalar(ink):new THREE.Color(ink);
    for(let i=0;i<n.count;i++){
      const t=.57+.43*n.getY(i)-.21*n.getX(i)+.11*n.getZ(i);
      colors[3*i]=color.r*t;
      colors[3*i+1]=color.g*t;
      colors[3*i+2]=color.b*t;
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    parts.push(geo.translate(x,y,z));
  }
  const box=(x,y,z,w,h,d,color=1)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,color);
  function finish(){
    const mesh=new THREE.Mesh(mergeGeometries(parts),material);
    parent.add(mesh);
    return mesh;
  }
  return {add,box,finish};
}

function architecture(stone,ground){
  const {box,add}=stone;
  for(const {x,z,w,h,d} of northWings){
    box(x,h/2,z,w,h,d);
    box(x,h+.7,z,w+1.6,1.4,d+1.6,1.17);
    box(x,h+2.3,z,w-3,2,d-3,.73);
  }
  // Paired towers and the raised middle section of the Rathaus.
  box(-285,30,-610,74,60,114);
  box(-285,61,-610,78,3,119,1.12);
  box(-285,65,-610,66,6,103,.76);
  box(-247,26,-610,3,44,96,.23);
  for(let j=-6;j<=6;j++){
    add(new THREE.CylinderGeometry(1.6,1.9,43,10),-241,26,-610+7*j,1.14);
  }
  box(-242,49,-610,14,4,100);
  for(let j=0;j<7;j++)box(-237-j,1+j*.6,-610,23-j*2,.62,98);
  for(const side of [-1,1]){
    const z=-610+side*72;
    box(-267,43,z,35,86,34);
    for(const y of [42,77,86])box(-267,y,z,38,2,37,1.15);
    for(let j=-2;j<=2;j++){
      box(-249,61,z+j*5,1.3,26,3,.25);
      box(-267+5*j,61,z+17.2*side,3,26,1.3,.25);
    }
    box(-267,91,z,26,9,26,.84);
    box(-267,96,z,29,2,29,1.12);
    for(let j=-2;j<=2;j++){
      for(let floor=0;floor<5;floor++){
        const y=7+floor*7;
        box(-249,y,z+j*5,1,4.8,2.7,.21);
        box(-248.6,y-2.4,z+j*5,1.5,.38,3.3,1.2);
      }
    }
    // Terminal end pavilions.
    box(278*side,25,-1347,54,50,98);
    box(278*side,51,-1347,59,2,102);
    box(278*side,55,-1347,48,6,86,.78);
    box(278*side,24,-1297,43,38,2,.22);
    for(let j=-3;j<=3;j++)box(278*side+j*6,24,-1295,2.3,40,5,1.1);
    for(const y of [5,44,47])box(278*side,y,-1296,51,1.8,6,1.13);
    for(let j=-5;j<=5;j++)box(305*side,24,-1347+j*7,2,35,3,.27);
    // Service drives beside the train sheds.
    ground.box(347*side,.2,-1410,19,.07,399,'#545454');
    ground.box(side*380,.23,-1275,165,.08,18,'#5c5a56');
    ground.box(side*448,.23,-601,15,.09,1202,'#575752');
    for(const x of [302,396]){
      ground.box(x*side,.27,-1487,68,.14,185,'#536653');
      ground.box(x*side,.38,-1487,6,.09,185,'#b1ac96');
    }
  }
  // Concourse faces the water. Vaults run back from it alongside the tracks.
  box(0,30,-1332,178,60,74);
  box(0,61,-1332,184,3,78,1.18);
  ground.box(0,27,-1294,159,46,3,'#45565a');
  for(let i=-9;i<=9;i++){
    box(i*8.4,27,-1289,2.9,46,7,1.16);
    box(i*8.4,51,-1289,4.5,2,9);
  }
  box(0,54,-1290,170,5,16);
  for(let i=0;i<8;i++) box(0,.8+i*.44,-1277-i,179,.48,30-2*i);
  for(let i=-3;i<=3;i++){
    const x=i*69;
    ground.box(x,16,-1495,65,32,204,'#63777c');
    const vault=()=>new THREE.CylinderGeometry(32,32,204,24,1,false,-Math.PI/2,Math.PI).rotateX(-Math.PI/2);
    ground.add(vault(),x,32,-1495,'#9db4b6');
    for(let j=-4;j<=4;j++){
      const rib=new THREE.TorusGeometry(32.1,.75,5,24,Math.PI);
      stone.add(rib,x,32,-1495+j*23,1.14);
    }
  }
  // Raised academy entrance and smaller waterfront loggias.
  for(const [x,z] of [[272,-590],[-272,-185],[-272,-1020],[272,-180],[272,-1016]]){
    const s=Math.sign(x);
    box(x-s*4,20,z,16,40,71);
    box(x-s*12,19,z,1.5,33,62,.24);
    for(let j=-4;j<=4;j++)box(x-s*16,19,z+j*7,3,34,2.4,1.14);
    box(x-s*11,37,z,18,3,70);
    box(x-s*6,41,z,22,2,74,1.14);
  }
}

function waterfront(group,ground){
  const {width,length}=basin;
  const {left,right,front,back}=district;
  // Keep all solid ground outside the pool even at city-scale depth precision.
  for(const side of [-1,1]){
    const edge=side<0?-left:right;
    ground.box(side*(edge+width/2)/2,.08,-length/2,edge-width/2,.16,length,'#837f75');
    ground.box(side*(width/2+23.5),.21,-length/2,47,.1,length,'#bdb6a3');
    ground.box(0,.21,-length/2+side*(length/2+17),width+94,.1,34,'#bdb6a3');
  }
  ground.box(0,.08,front/2,right-left,.16,front,'#837f75');
  ground.box(0,.08,(back-length)/2,right-left,.16,-length-back,'#837f75');
  // Subtle tonal falloff at the quay walls, in the atlas water palette.
  const water=new THREE.PlaneGeometry(width,length,48,120).rotateX(-Math.PI/2);
  const points=water.attributes.position;
  const ink=new THREE.Color('#207eaa'),tint=[];
  const flow=new Float32Array(points.count*2),edge=new Float32Array(points.count);
  const flowX=-Math.sin(basin.angle),flowZ=-Math.cos(basin.angle);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i);
    const shore=Math.min(width/2-Math.abs(x),length/2-Math.abs(z));
    const tone=1-.46*Math.exp(-shore/13)+.055*Math.cos(z/150);
    tint.push(ink.r*tone,ink.g*tone,ink.b*tone);
    const fade=THREE.MathUtils.clamp(shore/28,0,1);
    edge[i]=fade*fade*(3-2*fade);
    flow[i*2]=flowX;
    flow[i*2+1]=flowZ;
  }
  water.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
  const surface=new THREE.Mesh(water,new THREE.MeshBasicMaterial({vertexColors:true}));
  surface.position.set(0,.36,-length/2);
  surface.renderOrder=2;
  surface.name='Großes Becken';
  group.add(surface);
  markWater(surface,'basin',flow,edge);
  surface.updateWorldMatrix(true,false);
  surface.userData.waterBounds=[water.boundingBox.clone().applyMatrix4(surface.matrixWorld)];
  // Stone landings and parallel walks along the two quays.
  for(const side of [-1,1]){
    for(const stop of [-252,-602,-952]){
      for(const dz of [-12,12]){
        ground.box(210*side,1.5,stop+dz,16,3,2.4,'#ccc4b2');
      }
      ground.box(190*side,.79,stop,32,1.52,6,'#cfc9b8');
      ground.box(176*side,.86,stop,4,1.6,19,'#d5cdbd');
    }
    for(const z of [-368,-842]){
      ground.box(347*side,.26,z,184,.14,11,'#575752');
    }
  }
  // Steps descend on all four sides without crossing the waterline.
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
      const offset=1.5+3*i,y=.53+i*.32;
      ground.box(sign*(width/2+offset),y/2,-length/2,3,y,length+6*i,'#d9d1bd');
      ground.box(0,y/2,-length/2+sign*(length/2+offset),width+6*(i+1),y,3,'#d9d1bd');
    }
    ground.box(sign*226,1,-length/2,22,2,length+30,'#c6beac');
    ground.box(sign*240,.43,-length/2,6,.7,length,'#586d53');
    ground.box(sign*248,.36,-length/2,8,.5,length,'#6f6b64');
  }
  ground.box(0,1,-1226,474,2,22,'#c6beac');
  ground.box(0,.28,-1262,623,.19,48,'#aba797');
  // Reuse one tree geometry and respect the existing Trees switch.
  const trees=new THREE.Group();
  const row=batch(trees,new THREE.MeshBasicMaterial({vertexColors:true}));
  for(const side of [-1,1])for(let i=0;i<78;i++){
    const z=-16-i*15;
    if(Math.abs(z+610)<90 || Math.abs(z+185)<39 || Math.abs(z+1020)<39)continue;
    row.box(240*side,3,z,.8,6,.8,'#685848');
    row.add(new THREE.IcosahedronGeometry(4.5,1).scale(1,1.4,1),240*side,9,z,'#80a76d');
  }
  row.finish();
  group.add(trees);
  return trees;
}

function diversion(project,baseMaterial){
  const land=batch(project,baseMaterial);
  const segment=([x,z],[u,v],width,y,color)=>{
    const angle=Math.atan2(u-x,v-z);
    land.add(new THREE.BoxGeometry(width,.05,Math.hypot(u-x,v-z)+1).rotateY(angle),
      (x+u)/2,y,(z+v)/2,color);
  };
  // Cap the old Spreebogen and the southern remnant of the ship canal.
  const fill='#434a43';
  for(let i=1;i<oldBend.length;i++){
    segment(oldBend[i-1],oldBend[i],106,.015,fill);
    const [x,z]=oldBend[i];
    land.add(new THREE.CylinderGeometry(53,53,.04,24),x,.024,z,fill);
  }
  // Raise the two garden strips above the hall approach.
  const quayX=-1425+northShift.x,quayZ=-575+northShift.z;
  land.box(quayX,.12,quayZ,234,.04,370,'#aaa490');
  for(const side of [-1,1]){
    land.box(quayX+side*171,.12,quayZ,108,.04,370,'#aaa490');
    for(const offset of [-24.5,24.5]){
      land.box(quayX+side*162+offset,.245,quayZ+69,41,.04,158,'#536653');
    }
  }
  // Cover the sliver of the modern channel south of the western quay.
  // Stop at the palace garden, whose paving sits above this infill.
  riverGardens(land);
  // Close the triangle between the contemporary river edge and the
  // west quay, stopping on the actual shoreline at the downstream end.
  const seam=[[-2110,-21],[-2078,-37],[-2062,-94],[-1905,-86.5],
    [-1905,-52],[-2001,-54],[-2096,-28]];
  const cap=new THREE.Shape(seam.map(([x,z])=>new THREE.Vector2(x,-z)));
  land.add(new THREE.ShapeGeometry(cap).rotateX(-Math.PI/2),0,.13,0,'#536d50');
  const exposed=[];
  for(const reach of reaches){
    const outline=waterOutline(reach).map(([x,z])=>new THREE.Vector2(x,-z));
    const water=new THREE.ShapeGeometry(new THREE.Shape(outline)).rotateX(-Math.PI/2);
    const surface=batch(project,baseMaterial);
    surface.add(water,0,.24,0,'#207eaa');
    exposed.push([surface,reach]);
    for(const bank of banks(reach)){
      for(let i=1;i<bank.length;i++){
        segment(bank[i-1],bank[i],8,.36,'#c9c1ac');
        segment(bank[i-1],bank[i],1.4,.47,'#f3e8cd');
      }
    }
    // Short returns blend into the banks of the present channel.
    const [ex,en,es]=reach.at(-1);
    const tie=ex< -1500?[[-2138,-64],[-2138,-3]]:[[-851,-56],[-851,-5]];
    for(const [i,z] of [en,es].entries()){
      segment([ex,z],tie[i],6,.36,'#c9c1ac');
      segment([ex,z],tie[i],1.4,.47,'#f3e8cd');
    }
    const [x,n,s]=reach[0];
    // Indicative segmental stone vault. The dark recess marks where the
    // water disappears below the ground layer without cutting the base map.
    const z=(n+s)/2,side=Math.sign(reach[1][0]-x);
    const arch=new THREE.Shape();
    arch.moveTo(-26,0);
    arch.lineTo(-21,0);
    arch.lineTo(-21,1.7);
    arch.quadraticCurveTo(0,10.5,21,1.7);
    arch.lineTo(21,0);
    arch.lineTo(26,0);
    arch.lineTo(26,8);
    arch.lineTo(-26,8);
    arch.closePath();
    const stone=new THREE.ExtrudeGeometry(arch,{depth:7,bevelEnabled:false,curveSegments:18});
    land.add(stone.rotateY(Math.PI/2),x-3.5,0,z,'#d3cbb6');
    land.box(x-side*3,3,z,.4,6.1,43,'#14262b');
    land.box(x,8.3,z,9,.8,55,'#eee3c9');
    land.box(x,9.2,z,7.6,1,54,'#b8ae97');
    for(const bank of [n,s]){
      land.box(x,4.7,bank,11,9.4,7,'#d3cbb6');
      land.box(x,9.7,bank,12,.8,8,'#eee3c9');
    }
  }
  land.finish();
  for(const [surface,reach] of exposed){
    const mesh=surface.finish();
    const direction=Math.sign(reach[0][0]-reach[1][0]);
    mesh.name='Spree daylight reach';
    markWater(mesh,'river',reachFlow(mesh.geometry.attributes.position,reach,direction));
    mesh.updateWorldMatrix(true,false);
    mesh.userData.waterBounds=[mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld)];
  }
  const path=new THREE.LineCurve3(...river.slice(1,-1).map(([x,z])=>new THREE.Vector3(x,-8,z)));
  // Both map and aerial backgrounds have depth writes off. A depth-only lid
  // keeps the buried channel below either surface without repainting streets.
  // Stop at world Z −149, clear of the museum stair beneath the pavilion.
  const lid=new THREE.Mesh(new THREE.PlaneGeometry(820,218).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({colorWrite:false}));
  lid.position.set(-1470,-.18,-40);
  lid.renderOrder=-.5;
  project.add(lid);
  const tube=new THREE.TubeGeometry(path,60,1,12);
  const pos=tube.attributes.position;
  for(let i=0;i<=60;i++){
    const centre=path.getPointAt(i/60);
    for(let j=0;j<=12;j++){
      const k=i*13+j;
      pos.setXYZ(k,centre.x+22*(pos.getX(k)-centre.x),-8+5*(pos.getY(k)+8),centre.z+22*(pos.getZ(k)-centre.z));
    }
  }
  const tunnel=new THREE.Mesh(tube,new THREE.MeshBasicMaterial({color:'#207eaa'}));
  tunnel.name='Spree tunnel';
  project.add(tunnel);
  const trace=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getSpacedPoints(60)),
    new THREE.LineDashedMaterial({color:'#36dcff',dashSize:15,gapSize:8,depthTest:false,depthWrite:false,transparent:true}));
  trace.computeLineDistances();
  // Keep the trace legible against both the light stone and dark map.
  const outline=new THREE.Mesh(new THREE.PlaneGeometry(path.getLength(),5).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:'#073346',depthTest:false,depthWrite:false,transparent:true,opacity:.82}));
  outline.position.copy(path.getPoint(.5));
  const axis=path.getTangent(.5);
  outline.rotation.y=-Math.atan2(axis.z,axis.x);
  outline.renderOrder=19;
  trace.add(outline);
  trace.renderOrder=20;
  project.add(trace);
  return trace;
}

export function buildNorth(project,material){
  const group=new THREE.Group();
  group.position.set(basin.x,0,basin.z);
  group.rotation.y=basin.angle;
  project.add(group);
  const baseMaterial=new THREE.MeshBasicMaterial({vertexColors:true});
  const stone=batch(group,material),ground=batch(group,baseMaterial);
  architecture(stone,ground);
  const trees=waterfront(group,ground);
  stone.finish();
  ground.finish();
  const trace=diversion(project,baseMaterial);
  const update=addGermaniaFacades(project,material,{origin:basin,wings:northWings});
  return {trace,trees,update};
}
