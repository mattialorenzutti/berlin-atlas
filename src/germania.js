import {rampPanels,exit,openLength,rampCentre,rampHalf} from './prachtallee-plan.js';
import {ornamentLevels} from './ornament-lod.js';
import {archEnvelope,stationEnvelope,districtModel} from './district-lod.js';
import {avenueBanners} from './avenue-banners.js';
import {southernTerminal} from './suedbahnhof.js';
import {sideStreets} from './boulevard-public-realm.js';
import {boulevardArchitecture} from './boulevard-architecture.js';
import {archApron} from './boulevard-street.js';
import {buildOpenings} from './boulevard-openings.js';
import {buildBoulevardCanal} from './boulevard-canal.js';
import {archFinish} from './arch-finish.js';
import {buildBoulevardSquares} from './boulevard-squares.js';
import {newReichstag} from './parliament.js';
import {courtRoofFinishes} from './court-roofs.js';
import {stoneUV,architecturalFinishes} from './architectural-finishes.js';
import {apolloApron} from './apollo-island.js';
import {apolloFountain} from './apollo.js';
import {armyCommand} from './army-command.js';
import {buildTourism} from './tourism.js';
import {buildAllianz} from './allianz.js';
import {parcels,runderContext} from './runder-plan.js';
import {columnAxes} from './hall-front.js';
import {galleryFinish,hallExterior} from './hall-exterior.js';
import {galleryUV} from './hall-loggias.js';
import {promenade} from './promenade.js';
import {avenuePlans,boulevardStart} from './tiergarten-plan.js';
import {square,squareBuildings} from './square.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {boulevardBlocks} from './boulevard-plan.js';
import {buildBoulevardPaving,boulevardPads} from './boulevard-paving.js';
import {wings,courts,sidewalks} from './precincts.js';
import {HALL_Z,AXIS_ANGLE,AXIS_ORIGIN,AXIS_LENGTH} from './scenario.js';

// Shared with the standalone Unreal export, in local metres.
export function buildHallAndSquare({box,drum,add,panels,metals=panels,plinth=add,addRoof=add,addGallery=add,addGalleryRoof=addRoof}){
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
  function addMetal(geometry,color,list=metals){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    const c=new THREE.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    list.push(g);
  }
  squareBuildings({box,drum,fluted,archway,add,addRoof,addGallery,addGalleryRoof,addMetal,addPanel:(x,y,z,w,h,d,color)=>{
    addMetal(new THREE.BoxGeometry(w,h,d).translate(x,y,z),color,panels);
  }});
  // The decorated shell and its plinths share a local transform. The core
  // is baked into the district mesh, so translate its vertices only once.
  const atHall=(x,y,z,...args)=>box(x,y,z+HALL_Z,...args);
  const atDrum=(x,y,z,...args)=>drum(x,y,z+HALL_Z,...args);
  const atMesh=(g,x,y,z,...args)=>add(g,x,y,z+HALL_Z,...args);
  buildHallCore({box:atHall,drum:atDrum,plinth:plinth===add?atMesh:plinth,add:atMesh});
}

// Kept independent of the plaza for isolated elevation and export checks.
export function buildHallCore({box,drum,add,plinth=add}){
  // Great Hall, interpreted from the supplied scale model.
  box(0,40,0,310,80,310);
  for(const y of [4,72,81])box(0,y,0,315,5,315,1.13);
  for(const side of [-1,1]){
    if(side>0){
      box(0,33,side*156,158,52,4,.33);
      for(const x of columnAxes){
        const z=side*164,base=plinth;
        base(new THREE.BoxGeometry(3.5,1,3.5),x,6.5,z,1.15);
        base(new THREE.CylinderGeometry(1.64,1.72,1,32),x,7.5,z,1.1);
        box(x,37.65,z,3.54,.7,3.54,1.17);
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
      // Three progressively taller planes, from the colonnade to the corner towers.
      box(0,42,side*161,174,8,16);
      box(0,56,side*159,218,20,8);
      for(const x of [-82,82])box(x,22,side*161,10,44,16);
    }
    for(const x of [-143,143])box(x,45,side*143,27,90,29);
    for(const y of [68,76,83])box(0,y,side*156,316,1.2,4,1.17);
    for(let i=-11;i<=11;i++){
      box(side*155,38,i*12,4,65,4,1.12);
      if(i<11){
        box(side*155.4,37,i*12+6,1,51,5,.21);
        for(let j=0;j<5;j++)box(side*156,17+j*10,i*12+6,1.3,.85,5.2,1.08);
      }
    }
  }
  drum(0,98,0,131,30,.55,96);
  for(const y of [86,110,115])drum(0,y,0,y===86?140:133,4,1.12,144);
  drum(0,262,0,21,6);
  drum(0,275,0,15,21,.55);
  for(let i=0;i<24;i++)drum(16*Math.sin(i*Math.PI/12),275,16*Math.cos(i*Math.PI/12),1,21,1.2,8);
  drum(0,286.5,0,19,3);
}

// Keep the synchronous path for exports, tests and standalone studies.
export function buildPrecincts(...args){
  const stages=precinctStages(...args);
  let result=stages.next();
  while(!result.done)result=stages.next();
  return result.value;
}

export function* precinctStages(project,material,{tamms=false,compact=false,progressive=false,redraw=()=>{}}={}){

  const parts=[],panels=[],metals=[];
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
  function buildWings(entries){
    for(const {x,z,w,d,h,round,custom,lot} of entries){
      if(custom)continue;
      if(lot){
        // One plain mass per traced range. The district batches furnish
        // exposed walls and roofs without cornices through shared walls.
        box(x,h/2,z,w,h,d);
        continue;
      }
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
  }
  function buildCourts(entries){
    // Compare uses a single massing slab. Germania supplies its own paving.
    for(const court of entries){
      if(court===square)continue;
      const {x,z,w,d}=court;
      if(z-d/2<exit && z+d/2>exit && x===0){
        rampPanels(w/2,z-d/2,z+d/2,(l,r,a,b)=>box((l+r)/2,.25,(a+b)/2,r-l,.5,b-a,.59));
      }else box(x,.25,z,w,.5,d,.59);
    }
  }
  const context=[],oldContext=[],oldRange=[],newCorner=[];
  const inGovernmentQuarter=({z})=>z<1000;
  function* buildBoulevard(courtEntries){
    yield 'Building the boulevard';
    // Extrude the actual outlines, keeping the yards open through the roof.
    const path=ring=>ring.map(([x,z])=>new THREE.Vector2(x,-z));
    for(const block of [...parcels,...boulevardBlocks]){
      if(tamms && block.name==='E11')continue;
      if(block.name==='West crescent'){buildTourism(block,add);continue;}
      if(block.arcade){buildAllianz(block,add);continue;}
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
    buildCourts(courtEntries);
    for(const {x,z,w,d} of sidewalks){
      box(x,.23,z,w,.46,d,.55);
      // Flush openings in the kerb where the transverse walks meet the avenue.
      let start=z-d/2;
      const edge=Math.sign(x)*61;
      const gaps=[...boulevardPads,...sideStreets].filter(p=>Math.abs(p.x-x)<p.w/2+16.01).sort((a,b)=>a.z-b.z);
      for(const p of gaps){
        const end=p.z-p.d/2;
        if(end>start)box(edge,.28,(start+end)/2,2,.56,end-start,.96);
        start=Math.max(start,p.z+p.d/2);
      }
      const end=z+d/2;
      box(edge,.28,(start+end)/2,2,.56,end-start,.96);
    }
    archApron({box});
    buildOpenings({box,drum});
    buildBoulevardSquares({add,box,drum,tamms});
    buildBoulevardPaving({add,box});
    buildBoulevardCanal({add,box});
  }

  if(progressive){
    buildWings(wings.filter(inGovernmentQuarter));
    buildCourts(courts.filter(inGovernmentQuarter));
  }else{
    armyCommand({add,box});
    buildWings(wings);
    yield* buildBoulevard(courts);
  }
  yield 'Building the government quarter';
  const bases=[],roofs=[],galleries=[],galleryRoofs=[];
  const addRoof=(...args)=>roofs.push(shaded(...args));
  const addGallery=(...args)=>galleries.push(shaded(...args));
  const addGalleryRoof=(...args)=>galleryRoofs.push(shaded(...args));
  buildHallAndSquare({box,drum,add,addRoof,addGallery,addGalleryRoof,panels,metals,plinth:(geometry,...args)=>{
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
  mesh.userData.includesBoulevard=!progressive;
  parts.length=0;
  yield 'Preparing the central square';
  const arch=compact?districtModel(mesh,material,archEnvelope(),root=>archFinish(root,shaded,material),redraw)
    :archFinish(mesh,shaded,material);

  const hall=hallExterior(material,mergeGeometries(bases),progressive);
  hall.group.position.z=HALL_Z;
  const districtGeometry=pieces=>pieces.length?mergeGeometries(pieces):new THREE.BufferGeometry();
  mesh.context=new THREE.Mesh(districtGeometry(context),new THREE.MeshBasicMaterial({vertexColors:true,color:0xb3aba0}));
  const historic=new THREE.Mesh(districtGeometry(oldRange),material);
  // The 1942 forecourt closes both cuts with the same stone and world UVs.
  const infill=new THREE.Mesh(mergeGeometries([-1,1].map(sign=>
    shaded(new THREE.BoxGeometry(2*rampHalf,.5,openLength),sign*rampCentre,.25,exit-openLength/2,.59))),material);
  stoneUV(infill.geometry,4*1.8,8*.82);
  historic.add(infill);
  const corner=new THREE.Mesh(districtGeometry(newCorner),material);
  const historicContext=new THREE.Mesh(districtGeometry(oldContext),mesh.context.material);
  mesh.context.add(historicContext);
  yield 'Building the parliamentary quarter';
  const parliament=newReichstag(material);
  mesh.cutawayParliament=parliament.cutaway;
  const apollo=apolloFountain();
  mesh.add(parliament.group,apolloApron(),apollo,root,hall.group);
  if(!progressive)mesh.add(mesh.context,historic,corner);
  mesh.setPotsdamer=modern=>{
    historic.visible=historicContext.visible=!modern;
    corner.visible=modern;
  };
  mesh.setPotsdamer(false);
  const slab=new THREE.BoxGeometry(square.w,.5,square.d);
  mesh.squareBase=new THREE.Mesh(shaded(slab,square.x,.25,square.z,.59),material);
  mesh.add(mesh.squareBase);
  const metal=new THREE.MeshBasicMaterial({vertexColors:true});
  const details=new THREE.Mesh(mergeGeometries(metals),metal);
  details.name='Cast bronze';
  const finishes=architecturalFinishes();
  let boulevard,boulevardBase;
  let boulevardYear=1942,boulevardTextured=false,boulevardLight='day';
  if(!progressive){
    yield 'Preparing street details';
    boulevard=boulevardArchitecture(mesh,shaded,finishes,tamms);
  }
  yield 'Preparing the southern district';
  const station=compact?districtModel(mesh,material,stationEnvelope(),root=>southernTerminal(root,finishes,material),redraw)
    :southernTerminal(mesh,finishes,material);
  mesh.updateStation=(camera,moving)=>{
    arch.update?.(camera,moving);
    station.update(camera,moving);
  };
  mesh.updateBoulevard=(...args)=>boulevard?.update(...args);
  if(compact && !progressive)mesh.updateOrnaments=ornamentLevels(hall.group);
  mesh.districtStats=()=>({arch:arch.state?.()??'detail',station:station.state?.()??'detail'});
  mesh.setArchLight=setting=>{
    station.light(setting);
    arch.light(setting);
    apollo.setLight(setting,boulevardYear);
    boulevardLight=setting;
    boulevard?.light(setting);
  };
  const roofFinish=courtRoofFinishes();
  const courtRoofs=new THREE.Mesh(mergeGeometries(roofs),roofFinish(1942,false));
  courtRoofs.name='Palace and courtyard metal roofs';
  const finishGallery=galleryFinish();
  const galleryLinks=new THREE.Mesh(galleryUV(mergeGeometries(galleries)),material);
  galleryLinks.name='Großer Platz · gallery links';
  const galleryRoofFinish=courtRoofFinishes();
  const galleryRoof=new THREE.Mesh(mergeGeometries(galleryRoofs),material);
  galleryRoof.name='Großer Platz · gallery link sheet roofs';
  mesh.add(courtRoofs,galleryLinks,galleryRoof);
  // Four blocks across and eight rows per tile, matching the elevation panels.
  stoneUV(mesh.geometry,4*1.8,8*.82);
  mesh.setHall=(year,textured,active=true)=>{
    station.finish(year,textured);
    arch.finish(year,textured);
    boulevardYear=year;
    boulevardTextured=textured;
    boulevard?.finish(year,textured,material);
    if(boulevardBase)boulevardBase.material=textured?finishes.stone:material;
    parliament.finish(textured,year);
    hall.update(year,textured,active);
    banners.group.visible=active && year===1942;
    finishes.update(year);
    mesh.material=textured?finishes.stone:material;
    infill.material=mesh.material;
    details.material=textured?finishes.metal:metal;
    courtRoofs.material=roofFinish(year,textured);
    galleryLinks.material=textured?finishGallery(year):material;
    galleryRoof.material=textured?galleryRoofFinish(year,true):material;
    if(textured)galleryRoof.material.sunlit.userData.nightKind='galleryRoof';
  };
  const banners=avenueBanners(mesh,material);
  mesh.bannerWind=(camera,time,compact)=>{
    const changed=hall.wind(camera,time,compact);
    return banners.wind(camera,time,compact)||changed;
  };
  mesh.installPortico=hall.installPortico;
  mesh.setWalk=setWalk;
  mesh.position.set(AXIS_ORIGIN.x,0,AXIS_ORIGIN.z);
  mesh.rotation.y=AXIS_ANGLE;
  mesh.add(details,new THREE.Mesh(mergeGeometries(panels),metal));
  project.add(mesh);
  if(progressive){
    // The application can render the square while the southern axis is built.
    yield {precincts:mesh};
    for(const install of hall.pendingOrnaments.splice(0)){
      install();
      yield 'Preparing hall ornaments';
    }
    if(compact)mesh.updateOrnaments=ornamentLevels(hall.group);
    armyCommand({add,box});
    buildWings(wings.filter(wing=>!inGovernmentQuarter(wing)));
    yield* buildBoulevard(courts.filter(court=>!inGovernmentQuarter(court)));
    boulevardBase=new THREE.Mesh(mergeGeometries(parts),boulevardTextured?finishes.stone:material);
    boulevardBase.name='Boulevard · massing';
    boulevardBase.userData.includesBoulevard=true;
    stoneUV(boulevardBase.geometry,4*1.8,8*.82);
    parts.length=0;
    mesh.add(boulevardBase);
    for(const [district,pieces] of [[mesh.context,context],[historic,oldRange],[corner,newCorner],[historicContext,oldContext]]){
      district.geometry.dispose();
      district.geometry=districtGeometry(pieces);
      pieces.length=0;
    }
    mesh.add(mesh.context,historic,corner);
    yield 'Preparing street details';
    boulevard=boulevardArchitecture(mesh,shaded,finishes,tamms);
    boulevard.finish(boulevardYear,boulevardTextured,material);
    boulevard.light(boulevardLight);
  }
  return mesh;
}

// Leave a gap perpendicular to Straße des 17. Juni so both original
// carriageways and the gate approach stay visible on either ground layer.
export function addAvenue(project,roadMaterial){
  const approach=[];
  for(const points of avenuePlans){
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const road=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),roadMaterial);
    road.position.set(AXIS_ORIGIN.x,.4,AXIS_ORIGIN.z);
    road.rotation.y=AXIS_ANGLE;
    project.add(road);
    approach.push(road);
  }
  const length=AXIS_LENGTH-90-boulevardStart;
  const onward=new THREE.Mesh(new THREE.PlaneGeometry(120,length).rotateX(-Math.PI/2),roadMaterial);
  onward.position.set(AXIS_ORIGIN.x,.4,AXIS_ORIGIN.z);
  onward.rotation.y=AXIS_ANGLE;
  onward.translateZ(boulevardStart+length/2);
  const {uv,position}=onward.geometry.attributes;
  for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i),-position.getZ(i)-boulevardStart-length/2);
  const panels=[];
  rampPanels(60,boulevardStart,boulevardStart+length,(l,r,a,b)=>{
    const g=new THREE.PlaneGeometry(r-l,b-a).rotateX(-Math.PI/2)
      .translate((l+r)/2,0,(a+b)/2-boulevardStart-length/2);
    const {uv,position}=g.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i),-position.getZ(i)-boulevardStart-length/2);
    panels.push(g);
  });
  const uninterrupted=onward.geometry,trenches=mergeGeometries(panels);
  approach.setModern=active=>{onward.geometry=active?trenches:uninterrupted};
  project.add(onward);
  approach.push(onward);
  return approach;
}
