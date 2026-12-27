import {riverPlanting} from './pilot-planting.js';
import {nordbahnhof} from './nordbahnhof.js';
import {northRail} from './north-rail.js';
import {moabit} from './moabit.js';
import {stationSquare} from './north-square.js';
import {basinTowers} from './basin-towers.js';
import {basinRathaus} from './basin-rathaus.js';
import {basinFronts,sideCourts} from './basin-fronts.js';
import {quays} from './basin-quays.js';
import {townHall,headTowers,navy,police} from './north-plan.js';
import {pointOnAxis} from './alignment.js';
import {riverGardens,riverSites} from './river-gardens.js';
import {plantGrove} from './grove.js';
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
  const {box}=stone;
  for(const {x,z,w,h,d} of northWings){
    box(x,h/2,z,w,h,d);
    box(x,h+.7,z,w+1.6,1.4,d+1.6,1.17);
    box(x,h+2.3,z,w-3,2,d-3,.73);
  }
  for(const side of [-1,1]){
    // Service drives beside the train sheds.
    ground.box(347*side,.2,-1410,19,.07,399,'#545454');
    ground.box(side*380,.23,-1275,165,.08,18,'#5c5a56');
    ground.box(side*448,.23,-601,15,.09,1202,'#575752');
  }
  // Connect the perimeter streets to both openings in the western precinct.
  ground.box(-687,.082,-601,446,.164,1138,'#afaa98');
  ground.box(-897,.21,-601,18,.08,1138,'#585958');
  for(const z of [-1155,-46])ground.box(-673,.22,z,463,.08,16,'#585958');
  for(const x of [-477,-891])ground.box(x,.23,-600,29,.08,17,'#aba38e');
  ground.box(-461,.24,-600,31,.06,17,'#aba38e');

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
  // Steps descend on all four sides without crossing the waterline.
  for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
      const offset=1.5+3*i,y=.53+i*.32;
      ground.box(sign*(width/2+offset),y/2,-length/2,3,y,length+6*i,'#d9d1bd');
      ground.box(0,y/2,-length/2+sign*(length/2+offset),width+6*(i+1),y,3,'#d9d1bd');
    }
    ground.box(sign*226,1,-length/2,22,2,length+30,'#c6beac');
  }
  for(const {x,z,w,d} of headTowers)ground.box(x,.995,z,w,1.99,d,'#c6beac');
  ground.add(new THREE.BoxGeometry(474,.1,Math.hypot(19,1.625)).rotateX(-Math.atan2(1.625,19)),0,1.1375,-1246.5,'#c6beac');
  ground.box(0,1,-1226,474,2,22,'#c6beac');
  ground.box(0,1,26,474,2,22,'#c6beac');
  ground.box(0,.28,-1262,623,.19,48,'#aba797');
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
  const terrace=riverGardens(project);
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
  return {trace,terrace};
}

export function buildNorth(project,material){
  const group=new THREE.Group();
  group.position.set(basin.x,0,basin.z);
  group.rotation.y=basin.angle;
  project.add(group);
  const baseMaterial=new THREE.MeshBasicMaterial({vertexColors:true});
  const stone=batch(group,material),ground=batch(group,baseMaterial);
  architecture(stone,ground);
  waterfront(group,ground);
  stone.finish();
  ground.finish();
  const {trace,terrace}=diversion(project,baseMaterial);
  // Separate batches let the camera cull the opposite bank as a whole.
  const gardens=[true,false].map(east=>{
    const trees=new THREE.Group();
    trees.name=east?'Spree · east row':'Spree · west rows';
    project.add(trees);
    const sites=riverSites.filter(site=>site.east===east);
    const positions=sites.map(site=>{
      const {x,z}=pointOnAxis(site.z,site.x);
      return [x,z];
    });
    const grove=plantGrove(trees,positions,(_,__,i)=>riverPlanting(sites[i]));
    return {trees,grove};
  });
  const facades=addGermaniaFacades(project,material,{origin:basin,wings:northWings});
  const western=moabit(group);
  const changes=[nordbahnhof(group),northRail(group),western,stationSquare(group),sideCourts(group),
    basinTowers(group,headTowers),basinRathaus(group,townHall),basinFronts(group,police,navy)];
  const promenade=quays(group);
  const eye=new THREE.Vector3();
  let lastYear,lastLight;
  function update(camera,modern=false,light='day',wind=0){
    facades(camera);
    if(lastYear!==modern || lastLight!==light){
      for(const change of changes)change(modern,light);
      lastYear=modern;lastLight=light;
    }
    let byRiver=false;
    for(const {trees,grove} of gardens){
      trees.visible=promenade.trees.visible;
      grove.wind.value=wind;
      if(trees.visible && grove.update(camera.position,null,modern))byRiver=true;
    }
    group.worldToLocal(eye.copy(camera.position));
    const near=western.trees(eye,modern,wind,promenade.trees.visible);
    return promenade.update(eye,modern,light,wind)||near||byRiver;
  }
  return {trace,trees:promenade.trees,update,setMaterials(enabled){
    for(const {grove} of gardens)grove.setMaterials(enabled);
    terrace.setMaterials(enabled);
  }};
}
