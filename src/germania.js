import {parcels,runderContext} from './runder-plan.js';
import {hallExterior} from './hall-exterior.js';
import {promenade} from './promenade.js';
import {avenuePlans,boulevardStart} from './tiergarten-plan.js';
import {square,squareBuildings} from './square.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {wings,courts,circle,sidewalks} from './precincts.js';
import {AXIS_ANGLE,HALL,ARCH_DISTANCE,AXIS_LENGTH} from './scenario.js';

// Shared with the standalone Unreal export, in local metres.
export function buildHallAndSquare({box,drum,add,panels,plinth=add}){
  function fluted(x,y,z,r,h){
    const shaft=new THREE.CylinderGeometry(r,r,h,32,1,true);
    const p=shaft.attributes.position;
    const row=p.count/2;
    for(let i=1;i<row;i+=2){
      for(const j of [i,i+row])p.setXYZ(j,p.getX(j)*.88,p.getY(j),p.getZ(j)*.88);
    }
    const facets=shaft.toNonIndexed();
    facets.computeVertexNormals();
    add(facets,x,y,z,1.24);
  }
  // Cut the round-headed passage through the entire east range.
  function archway(start,z,depth){
    const profile=new THREE.Shape();
    profile.moveTo(-8,0);
    profile.lineTo(-5,0);
    profile.lineTo(-5,8);
    profile.absarc(0,8,5,Math.PI,0,true);
    profile.lineTo(5,0);
    profile.lineTo(8,0);
    profile.lineTo(8,14);
    profile.lineTo(-8,14);
    profile.closePath();
    const arch=new THREE.ExtrudeGeometry(profile,{depth,curveSegments:16,bevelEnabled:false});
    add(arch.rotateY(Math.PI/2),start,0,z);
    // Individual voussoirs around the outer arch, with a projecting key.
    for(let j=0;j<21;j++){
      const key=j===10;
      const a=j*Math.PI/21+.003,b=(j+1)*Math.PI/21-.003;
      const sector=new THREE.Shape();
      sector.absarc(0,0,5.02,a,b,false);
      sector.absarc(0,0,key ? 5.94 : 5.67,b,a,true);
      sector.closePath();
      const voussoir=new THREE.ExtrudeGeometry(sector,{depth:key ? .54:.28,curveSegments:2,bevelEnabled:false});
      add(voussoir.rotateY(Math.PI/2),start+depth-.04,8,z,key?1.25:1.12);
    }
  }
  squareBuildings({box,drum,fluted,archway,addPanel:(x,y,z,w,h,d,color)=>{
    const g=new THREE.BoxGeometry(w,h,d).toNonIndexed().translate(x,y,z);
    const c=new THREE.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    panels.push(g);
  }});
  // Great Hall, interpreted from the supplied scale model.
  box(0,40,0,310,80,310);
  for(const y of [4,72,81])box(0,y,0,315,5,315,1.13);
  for(const side of [-1,1]){
    box(0,33,side*156,158,52,4,.33);
    for(let i=-9;i<=9;i++){
      const x=i*8,z=side*164;
      const base=side===1 ? plinth : add;
      base(new THREE.BoxGeometry(6,2,6),x,7,z,1.15);
      base(new THREE.CylinderGeometry(2.94,2.94,2,16),x,9,z,1.1);
      drum(x,56.8,z,2.8,1.8,1.12,16);
      box(x,58.5,z,6.2,1.6,6.2,1.17);
    }
    for(let i=-4;i<=4;i++){
      const x=i*16,z=side*158.5;
      box(x,16,z,9,20,1.2,.115);
      box(x,16,z+side*.7,.38,20,.5,.8);
      box(x,22,z+side*.7,9,.4,.5,.86);
      box(x,27,z,11,1.4,2.6,1.1);
      box(x,43,z,7,21,1,.16);
      box(x,43,z+side*.6,.34,21,.4,.85);
    }
    for(const sign of [-1,1]){
      const x=sign*120;
      box(x,38,side*155.4,58,57,1,.67);
      for(let i=-2;i<=2;i++){
        box(x+i*11,38,side*156,3.5,52,2.4,1.16);
        box(x+i*11,65,side*156,5,2,3);
      }
    }
    for(const y of [67,76,83])box(0,y,side*157,316,1.2,4,1.17);
    box(0,62,side*161,171,8,16);
    for(const x of [-82,82])box(x,32,side*161,10,64,16);
    for(let i=-11;i<=11;i++){
      box(side*155,38,i*12,4,65,4,1.12);
      if(i<11){
        box(side*155.4,37,i*12+6,1,51,5,.21);
        for(let j=0;j<5;j++)box(side*156,17+j*10,i*12+6,1.3,.85,5.2,1.08);
      }
    }
    for(const x of [-140,140])box(x,88,side*140,17,10,17);
  }
  drum(0,98,0,131,30,.55,96);
  for(const y of [86,110,115])drum(0,y,0,140,4,1.12,96);
  for(let i=0;i<144;i++){
    const a=i*Math.PI/72;
    const x=135*Math.sin(a),z=135*Math.cos(a);
    drum(x,98,z,1.7,22,1.18,8);
    drum(x,106,z,2.3,2,1.13,8);
    drum(x,89,z,2.15,2,1.12,8);
  }
  drum(0,262,0,21,6);
  drum(0,275,0,15,21,.55);
  for(let i=0;i<24;i++)drum(16*Math.sin(i*Math.PI/12),275,16*Math.cos(i*Math.PI/12),1,21,1.2,8);
  drum(0,286.5,0,19,3);
}

export function buildPrecincts(project,material){
  const parts=[],panels=[];
  function shaded(geometry,x,y,z,brightness=1){
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    const normal=geo.attributes.normal;
    const colors=new Float32Array(normal.count*3);
    for(let i=0;i<normal.count;i++){
      const shade=.53+.42*normal.getY(i)-.25*normal.getX(i)+.12*normal.getZ(i);
      colors.fill(brightness*shade,i*3,i*3+3);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    return geo.translate(x,y,z);
  }
  const add=(...args)=>parts.push(shaded(...args));
  const box=(x,y,z,w,h,d,t)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,t);
  const drum=(x,y,z,r,h,t,n=64)=>add(new THREE.CylinderGeometry(r,r,h,n),x,y,z,t);
  for(const {x,z,w,d,h,round} of wings){
    if(round){
      add(new THREE.CylinderGeometry(1,1,h,32).scale(w/2,1,d/2),x,h/2,z);
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24;
        drum(x+w*.5*Math.sin(a),h/2,z+d*.5*Math.cos(a),1.6,h-6,1.25,6);
      }
      add(new THREE.CylinderGeometry(1,1,3,48).scale(w/2+3,1,d/2+3),x,h,z,1.12);
      add(new THREE.SphereGeometry(1,32,10,0,Math.PI*2,0,Math.PI/2).scale(w/2,19,d/2),x,h,z);
    }else{
      box(x,h/2,z,w,h,d);
      box(x,h+.8,z,w+1.4,1.6,d+1.4,1.08);
      box(x,h+2.6,z,w-3,2,d-3,.76);
      box(x,h-1.3,z,w+.2,.66,d+.2,.77);
      box(x,1.1,z,w+.2,2.2,d+.2,.82);
    }
  }
  // Extrude the actual outlines, keeping the yards open through the roof.
  const path=ring=>ring.map(([x,z])=>new THREE.Vector2(x,-z));
  const context=[],oldContext=[],oldRange=[],newCorner=[];
  for(const block of parcels){
    const {outer,holes,h}=block;
    const shape=new THREE.Shape(path(outer));
    for(const ring of holes)shape.holes.push(new THREE.Path(path(ring)));
    const solid=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
    solid.rotateX(-Math.PI/2);
    if(runderContext.includes(block)){
      (block.year?oldContext:context).push(shaded(solid,0,0,0));
      continue;
    }
    const target=block.year===1942?oldRange:block.year===2026?newCorner:parts;
    target.push(shaded(solid,0,0,0));
    for(const ring of [outer,...holes])for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const cornice=new THREE.BoxGeometry(Math.hypot(u-x,v-z)+.5,1.6,1.5);
      target.push(shaded(cornice.rotateY(Math.atan2(z-v,u-x)),(x+u)/2,h+.6,(z+v)/2,1.1));
    }
  }
  // Compare uses a single massing slab. Germania supplies its own paving.
  for(const court of courts){
    if(court===square)continue;
    const {x,z,w,d}=court;
    box(x,.25,z,w,.5,d,.59);
  }
  for(const {x,z,w,d} of sidewalks){
    box(x,.23,z,w,.46,d,.55);
    box(Math.sign(x)*61,.28,z,2,.56,d,.96);
  }
  // Station cornices and the framing of the main entrance.
  for(const side of [-1,1]){
    box(0,37,AXIS_LENGTH+side*89,806,2,8,1.1);
    box(0,40,AXIS_LENGTH+side*86,166,5,19);
    for(const x of [-84,84])box(x,20,AXIS_LENGTH+side*90,7,40,10);
  }
  const archZ=ARCH_DISTANCE;
  for(const face of [-1,1]){
    const z=archZ+face*60;
    for(const side of [-1,1]){
      const x=side*56;
      box(x,6,z,58,11,6,.82);
      box(x,52,z,44,75,1.4,.51);
      for(const offset of [-22,-9,9,22]){
        const px=x+offset;
        box(px,14,z,7,6,9);
        drum(px,54,z+face*2,2.65,74,1.18,16);
        box(px,91,z+face*2,7,4,7,1.16);
      }
    }
    for(const y of [94,99,115])box(0,y,z,174,3,9,1.12);
    box(0,106,z,152,9,2,.68);
    for(let i=0;i<25;i++){
      const angle=(i+.5)*Math.PI/25;
      add(new THREE.BoxGeometry(3.5,5,3).rotateZ(angle-Math.PI/2),
        29.6*Math.cos(angle),60+29.6*Math.sin(angle),z,i===12?1.25:1);
    }
  }

  drum(circle.x,.32,circle.z,circle.r,.64,.68);
  drum(circle.x,1,circle.z,52,2,.94);
  drum(circle.x,2,circle.z,37,2,.36);
  const bases=[];
  buildHallAndSquare({box,drum,add,panels,plinth:(geometry,...args)=>{
    // Use the cylinder's unwrapped UVs and keep its seam closed.
    const drum=geometry.type==='CylinderGeometry';
    const g=shaded(geometry,...args);
    const {normal,position,uv}=g.attributes;
    for(let i=0;i<uv.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(drum && Math.abs(normal.getY(i))<.5)uv.setXY(i,uv.getX(i)*9,y/2);
      else uv.setXY(i,(Math.abs(normal.getX(i))>.7?z:x)/2,(Math.abs(normal.getY(i))>.7?z:y)/2);
    }
    bases.push(g);
  }});
  const root=new THREE.Group();
  const setWalk=promenade(root,material,{box,drum,add});
  const mesh=new THREE.Mesh(mergeGeometries(parts),material);
  const hall=hallExterior(material,mergeGeometries(bases));
  mesh.context=new THREE.Mesh(mergeGeometries(context),new THREE.MeshBasicMaterial({vertexColors:true,color:0xb3aba0}));
  const historic=new THREE.Mesh(mergeGeometries(oldRange),material);
  const corner=new THREE.Mesh(mergeGeometries(newCorner),material);
  const historicContext=new THREE.Mesh(mergeGeometries(oldContext),mesh.context.material);
  mesh.context.add(historicContext);
  mesh.add(root,hall.group,mesh.context,historic,corner);
  mesh.setPotsdamer=modern=>{
    historic.visible=historicContext.visible=!modern;
    corner.visible=modern;
  };
  mesh.setPotsdamer(false);
  const slab=new THREE.BoxGeometry(square.w,.5,square.d);
  mesh.squareBase=new THREE.Mesh(shaded(slab,square.x,.25,square.z,.59),material);
  mesh.add(mesh.squareBase);
  mesh.setHall=hall.update;
  mesh.installPortico=hall.installPortico;
  mesh.setWalk=setWalk;
  mesh.position.set(HALL.x,0,HALL.z);
  mesh.rotation.y=AXIS_ANGLE;
  mesh.add(new THREE.Mesh(mergeGeometries(panels),new THREE.MeshBasicMaterial({vertexColors:true})));
  project.add(mesh);
  return mesh;
}

// Leave a gap perpendicular to Straße des 17. Juni so both original
// carriageways and the gate approach stay visible on either ground layer.
export function addAvenue(project,roadMaterial){
  const approach=[];
  for(const points of avenuePlans){
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const road=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),roadMaterial);
    road.position.set(HALL.x,.4,HALL.z);
    road.rotation.y=AXIS_ANGLE;
    project.add(road);
    approach.push(road);
  }
  const length=AXIS_LENGTH-90-boulevardStart;
  const onward=new THREE.Mesh(new THREE.PlaneGeometry(120,length).rotateX(-Math.PI/2),roadMaterial);
  onward.position.set(HALL.x,.4,HALL.z);
  onward.rotation.y=AXIS_ANGLE;
  onward.translateZ(boulevardStart+length/2);
  const {uv,position}=onward.geometry.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i),-position.getZ(i)-boulevardStart-length/2);
  project.add(onward);
  approach.push(onward);
  return approach;
}
