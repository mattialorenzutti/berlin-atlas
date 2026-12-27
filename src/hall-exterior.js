import {hallBanners} from './hall-banners.js';
import {meridian} from './hall-ribs.js';
import {porticoEagle,roofQuadriga} from './hall-ornament.js';
import {castBronze,roofCopper} from './hall-materials.js';
import {basinFront,galleryUV,hallGallery} from './hall-loggias.js';
import {HALL_Z} from './alignment.js';
import {courtRoofFinishes} from './court-roofs.js';
import {hallFront,globeBearers} from './hall-front.js';
import {porticoFinishes} from './portico.js';
import {relief} from './plaza-light.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surface} from './street.js';

// Estimates in the existing hall frame. The two dates share a single envelope.
const tau=Math.PI*2;
export const dome={radius:133,rise:146.3,spring:116,ribs:36,piers:72};
export const steps={width:174,count:33,rise:5.5/33,run:.36,foot:179,floor:.5};
export const treadEdge=i=>steps.foot-i*steps.run;

// Two mirrored switchbacks. Five sloping runs per leg with level rests.
// The profile is a design study, pending a survey of the buried channel.
export function rampProfile(){
  const segments=[];
  let x=91,y=steps.floor;
  for(const sign of [1,-1]){
    const z=sign===1?178:171.25;
    for(let i=0;i<9;i++){
      const level=i%2===1;
      const next=x+sign*(level?2.25:11),top=y+(level?0:.55);
      segments.push({x,next,y,top,z});
      x=next;
      y=top;
    }
  }
  return segments;
}

// Four blocks per course, eight alternating courses. Project the joints at
// metre scale on the blind end walls instead of stretching a tile per wall.
function ashlar(){
  const map=surface('stone'),{data,width}=map.image;
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const row=Math.floor(j/16),u=(i+16*(row%2))%width;
    const edge=Math.min(j%16,u%32,16-j%16,32-u%32);
    const block=Math.floor(u/32);
    const bed=2*Math.sin(j*.39+.26*Math.sin(i*.19))+1.8*Math.sin(j*.88+.39*Math.sin(i*.28));
    const joint=edge===0?-26:edge===1?4:0;
    const k=4*(j*width+i);
    const value=224+.48*(data[k]-224)+bed+7*Math.sin(row*13+block*5.4)+joint;
    data[k]=Math.min(255,Math.round(value+3));
    data[k+1]=Math.min(255,Math.round(value));
    data[k+2]=Math.min(255,Math.round(value-5+bed*.65));
  }
  return map;
}

// Four courses of pale stone. The joint and its bevel remain visible in the
// normal map while the fine grain filters away at a distance.
function stairStone(){
  const map=surface('stone'),{data:grain,width:size}=map.image;
  const width=512,height=256,data=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const row=Math.floor(j/64),u=(i+64*(row%2))%width;
    const edge=Math.min(u%128,128-u%128,j%64,64-j%64);
    const tone=6*Math.sin(17*row+5*Math.floor(u/128));
    const fleck=grain[4*((j%size)*size+i%size)]-225;
    const value=225+tone+fleck*.72-(edge===0?69:edge===1?14:0);
    const k=4*(j*width+i);
    data.fill(Math.round(value),k,k+3);
    data[k+3]=255;
  }
  map.image={width,height,data};
  map.anisotropy=8;
  return map;
}

let galleryStone;
export function galleryFinish(){
  const map=galleryStone??=stairStone();
  const material=new THREE.MeshBasicMaterial({map,vertexColors:true});
  material.sunlit=new THREE.MeshStandardMaterial({map,roughness:.84,...relief(map,.04)});
  material.sunlit.userData.nightKind='galleryLinks';
  return (year)=>{
    material.color.set(year===2026?'#d4cab9':'#e2d6be');
    material.sunlit.color.copy(material.color);
    return material;
  };
}

// Unfold the riser and tread into one course so the joint wraps over the
// nosing. Keep the landings and modern ramps in building coordinates too.
function pavingUV(geometry,flight){
  const {uv,position,normal}=geometry.attributes;
  for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const u=Math.abs(normal.getX(i))>.9?z:x;
    const v=flight ? (steps.foot-z+y-steps.floor)/(4*(steps.run+steps.rise))
      : (Math.abs(normal.getY(i))>.9?-z:y)/3;
    uv.setXY(i,u/6,v);
  }
  return geometry;
}

// Use continuous building coordinates so weather marks do not restart at
// every stone or sheet. Keep the original joints on the underlying map.
function weathering(material,aged,roof){
  material.defines=roof ? {PATINA:1} : {};
  material.onBeforeCompile=shader=>{
    shader.uniforms.aged=aged;
    shader.vertexShader='varying vec3 exteriorPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      exteriorPoint=position;
    `);
    shader.fragmentShader='varying vec3 exteriorPoint; uniform float aged;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=exteriorPoint;
        float u=q.x+q.z;
        float run=.5+.5*sin(u*3.2+sin(u*2.1)+.31*sin(q.y*.63));
        #ifdef PATINA
          float azimuth=atan(q.z,q.x);
          float streak=sin(azimuth*198.+.7*sin(q.y*.18));
          float bloom=sin(azimuth*24.+.6*cos(q.y*.09))*sin(q.y*.2+azimuth*9.);
          vec3 oxide=mix(vec3(.72,.8,.83),vec3(1.15,1.08,1.02),.5+.5*bloom);
          diffuseColor.rgb*=mix(vec3(1.),oxide*(1.+streak*.07),aged);
        #else
          float base=1.-smoothstep(9.,16.,q.y);
          float ledge=smoothstep(47.,66.,q.y);
          float stain=base*.22+ledge*.09+run*(.06+.14*ledge+.11*base);
          diffuseColor.rgb*=1.-stain*aged;
        #endif
      `);
  };
}

export function hallExterior(model,bases,deferOrnaments=false){
  const portico=porticoFinishes();
  const group=new THREE.Group(),modern=new THREE.Group();
  group.name='Große Halle · exterior';
  modern.name='2026 · exterior adaptations';
  group.add(modern);
  const changes=[],pendingOrnaments=[],aged={value:0};
  const paving=galleryStone??=stairStone(),pavingDetail=relief(paving,.04);
  const galleryRoofFinish=courtRoofFinishes();
  let castDetail;
  function finish(geometry,name,early,late,map=null,metalness=0,parent=group){
    if(typeof geometry==='function' && !deferOrnaments)geometry=geometry();
    const deferred=typeof geometry==='function';
    function shade(geometry){
      const normal=geometry.attributes.normal;
      const shades=new Float32Array(normal.count*3);
      for(let i=0;i<normal.count;i++){
        const shade=name.endsWith('gallery soffit') ? .72+.12*normal.getY(i)
          : .68+.3*normal.getY(i)+.16*normal.getZ(i)-.17*normal.getX(i);
        shades.fill(shade,i*3,i*3+3);
      }
      geometry.setAttribute('color',new THREE.BufferAttribute(shades,3));
      return geometry;
    }
    const mesh=new THREE.Mesh(deferred?new THREE.BufferGeometry():shade(geometry),model);
    mesh.name=name;
    if(deferred){
      mesh.visible=false;
      pendingOrnaments.push(()=>{
        mesh.geometry.dispose();
        mesh.geometry=shade(geometry());
        mesh.visible=true;
      });
    }
    parent.add(mesh);
    const roof=name==='Seamed dome';
    const copper=roof || name==='Copper ribs';
    const glass=name==='Glazing';
    const pair=Array.isArray(map)?map:null;
    const depth=name==='Travertine shafts' ? .03 : name==='Ashlar walls' ? .045 :
      roof ? .052 : pair ? .027 : name==='Stone trim' ? .022 : 0;
    let detail;
    if(map===paving)detail=pavingDetail;
    else if(pair && !roof)detail=castDetail??=relief(pair[0],depth);
    else if(depth)detail=relief(pair?.[0]??map,depth);
    function finishFor(year,color,texture){
      const material=new THREE.MeshBasicMaterial({map:texture,color,vertexColors:true});
      const worn=year===2026;
      const lit=material.sunlit=new THREE.MeshStandardMaterial({
        map:texture,color,
        metalness:pair ? (worn ? metalness*.46 : metalness) : metalness,
        roughness:glass || name==='Enamel spheres' ? .14 :
          pair ? (worn ? .83 : roof ? .57 : .48) : metalness ? .36 : .92,
        ...detail
      });
      if(glass)lit.userData.nightKind='hallGlass';
      if(name.endsWith('gallery') || name.endsWith('gallery soffit'))lit.userData.nightKind='hallGallery';
      if(depth)weathering(lit,aged,copper);
      return material;
    }
    const first=finishFor(1942,early,pair?.[0]??map);
    const second=pair?finishFor(2026,late,pair[1]):first;
    const primary=first.sunlit;
    if(name==='Portico steps')portico.register('STEPS',first);
    if(name==='Travertine shafts')portico.register('SHAFT',first);
    changes.push((year,textured)=>{
      const material=year===2026?second:first;
      if(!pair){
        material.color.set(year===2026?late:early);
        primary.color.copy(material.color);
      }
      mesh.material=textured ? material : model;
    });
  }
  const {radius,rise:height,spring,ribs,piers}=dome;
  const shell=new THREE.SphereGeometry(radius,288,72,0,tau,0,Math.PI/2);
  shell.scale(1,height/radius,1).translate(0,spring,0);
  finish(shell,'Seamed dome','#b89a7b','#89adaa',roofCopper(),.65);
  const bronze=[],shafts=[],ribsGeo=[],stone=[],frames=[],glass=[],additions=[],walls=[];
  const box=(list,x,y,z,w,h,d,angle=0)=>list.push(new THREE.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z));
  function band(list,y,r,h){
    const g=new THREE.CylinderGeometry(r,r,h,144).translate(0,y,0);
    const {position,normal,uv}=g.attributes;
    const wraps=Math.max(1,Math.round(tau*r/7));
    for(let i=0;i<uv.count;i++){
      if(normal.getY(i))uv.setXY(i,position.getX(i)/7,position.getZ(i)/7);
      else uv.setXY(i,uv.getX(i)*wraps,position.getY(i)/7);
    }
    list.push(g);
  }
  function radial(list,n,y,r,w,h,d,offset=0){
    for(let i=0;i<n;i++){
      const a=(i+offset)*tau/n;
      box(list,r*Math.sin(a),y,r*Math.cos(a),w,h,d,a);
    }
  }
  const rib=meridian(dome);
  for(let i=0;i<ribs;i++)ribsGeo.push(rib.clone().rotateY(tau*i/ribs));
  for(const [y,r,h] of [[118.3,134.3,.42],[119.2,134.5,.29],[121.1,133.7,.38],
    [259.43,23.2,.76],[261.8,21.6,.59],[263.94,21.4,.46],[264.54,21.98,.39]]){
    band(ribsGeo,y,r,h);
  }
  radial(frames,ribs,123.1,133.88,1.76,4.9,1.68);
  radial(bronze,ribs,125.5,133.84,2.06,.46,1.96);
  radial(stone,piers,115.49,137.11,2.2,1.27,1.78);
  radial(stone,piers*2,116.35,134.16,1.05,1.18,1.47,.5);
  for(const [y,w,h,d] of [[266.25,2.54,.66,3],[267.03,2.01,.88,2.8],
    [282.78,1.97,.46,2.68],[283.37,2.3,.71,2.95],[284,2.66,.5,3.22]]){
    radial(stone,24,y,17,w,h,d);
  }
  radial(bronze,24,275,18.27,.32,15.24,.22);
  radial(frames,48,275,15.38,.1,19,.22,.5);
  for(const [y,r] of [[117,134],[120,133.5],[260,22],[265,21],[287.85,19.2]])band(ribsGeo,y,r,.65);
  // Low weathering cap below the original 289 m summit.
  ribsGeo.push(new THREE.CylinderGeometry(4,19,.9,96).translate(0,288.45,0));
  band(frames,288.93,4,.14);
  for(let i=0;i<48;i++){
    const a=tau*i/48;
    ribsGeo.push(new THREE.BoxGeometry(.105,.115,15.02).rotateX(Math.atan(.9/15))
      .rotateY(a).translate(11.5*Math.sin(a),288.49,11.5*Math.cos(a)));
  }
  radial(stone,48,286.3,18.88,.67,.85,1.1);
  radial(frames,24,275,15.41,.12,18.85,.16,.5);
  // Glazed drum, deep reveals and the upper lantern.
  radial(glass,144,98,131.35,5.52,19.6,.3,.5);
  radial(frames,144,98,131.62,.18,19.6,.32,.5);
  for(const y of [92,99,105])band(frames,y,131.95,.24);
  // Every second pier continues into a main rib. The secondary glazing sits behind them.
  radial(stone,piers,102,135,2.65,29,5.7);
  radial(stone,piers,89,135,3.8,2,6.7);
  radial(stone,piers,114,135,3.5,1.8,6.6);
  radial(stone,piers,119,134,1.55,5,3.2);
  radial(stone,piers,118.76,135.86,1.01,4.92,1.95);
  radial(bronze,piers,121.42,136.04,1.27,.36,1.99);
  radial(stone,piers,101.7,137.84,.72,22.46,.36);
  radial(bronze,piers,121.7,134,1.9,.55,3.6);
  for(let i=0;i<piers;i++){
    const a=tau*(i+.5)/piers;
    const arch=new THREE.TorusGeometry(4.48,.55,6,16,Math.PI);
    stone.push(arch.rotateY(a).translate(133*Math.sin(a),103.4,133*Math.cos(a)));
  }
  radial(stone,24,275,17.2,.86,19,2);
  radial(stone,48,285.2,18.3,.61,1.1,1.74);
  radial(glass,24,275,15.15,3.86,19.8,.3,.5);
  for(const y of [267,273,281,284])band(frames,y,15.52,.28);
  for(const y of [265.4,285.3])band(stone,y,18.45,.72);
  radial(stone,24,284.1,16,2.4,1.22,2.4);
  // Roof parapet, corner plinths and a continuous drip edge on four sides.
  for(const side of [-1,1]){
    for(const y of [70,79,84.3]){
      box(stone,0,y,side*156,315,.74,3.8);
      box(stone,side*156,y,0,3.8,.74,315);
    }
    for(const s of [-1,1])for(const z of [112,126,143]){
      box(stone,side*156.8,38,z*s,2.8,63,3.5);
      for(const y of [8,67])box(stone,side*157.1,y,z*s,3.41,1.5,4.5);
    }
    for(let i=-43;i<=43;i++)box(stone,side*158,80,i*3,1.5,1.9,1.1);
    const gallery=[],soffits=[],roofs=[];
    const name=side<0?'West gallery':'East gallery';
    hallGallery(side,{stone:gallery,walls,bronze,frames,soffits,roofs});
    finish(galleryUV(mergeGeometries(gallery),HALL_Z),name,'#e2d6be','#d4cab9',paving);
    finish(galleryUV(mergeGeometries(soffits),HALL_Z),name+' soffit','#e3d8c7','#c7bdaf',paving);
    const roof=new THREE.Mesh(mergeGeometries(roofs),model);
    roof.name=name+' sheet roof';
    group.add(roof);
    changes.push((year,textured)=>{
      roof.material=textured?galleryRoofFinish(year,true):model;
      if(textured)roof.material.sunlit.userData.nightKind='galleryRoof';
    });
    hallFront(side,{stone,walls,shafts,bronze});
    box(walls,0,73,side*157.55,314,4.8,.06);
    box(walls,side*157.55,72,0,.06,4.8,314);
    for(let i=-11;i<11;i++){
      const z=i*12+6;
      box(glass,side*155.98,37,z,.12,50.9,4.94);
      for(const offset of [-.84,.84])box(frames,side*156.14,37,z+offset,.22,51,.11);
      for(let j=0;j<10;j++)box(frames,side*156.16,14+j*5,z,.21,.13,5);
    }
    if(side<0){
      const rear=[];
      basinFront({stone:rear,walls,bronze,glass,frames});
      finish(pavingUV(mergeGeometries(rear),false),'Basin loggia','#e2d6be','#d4cab9',paving);
      continue;
    }
    for(let i=-4;i<=4;i++){
      const x=i*16;
      for(const [y,w,h] of [[16,8.96,19.9],[33,6.95,8]]){
        const z=side*(y===16?159.18:159.09);
        box(glass,x,y,z,w,h,.1);
        for(let j=-2;j<=2;j++)box(frames,x+j*w/5,y,z+side*.11,.115,h,.18);
        for(let j=-2;j<=2;j++)box(frames,x,y+j*h/5,z+side*.11,w,.15,.18);
        for(const k of [-1,1])box(stone,x+k*(w/2+.32),y,z,.6,h+.4,.83);
        box(stone,x,y+h/2+.39,z,w+2,.63,1.31);
      }
      // Recessed double doors and cast bronze surrounds below the fanlight.
      for(const sign of [-1,1]){
        const u=x+sign*2.19;
        box(frames,u,8.55,side*159.37,4.33,4.48,.16);
        for(const y of [7.54,9.58]){
          box(glass,u,y,side*159.48,3.82,1.68,.075);
          for(const dy of [-.87,.87])box(frames,u,y+dy,side*159.56,3.96,.08,.09);
        }
        box(stone,x+sign*4.91,10,side*159.62,.44,7.9,.56);
      }
      box(stone,x,14.22,side*159.64,11.1,.48,1.33);
      if(side===1)for(const k of [-1,1]){
        box(additions,x+k*2,8,159.65,3.8,3.85,.13);
        box(frames,x+k*.36,7.7,159.78,.08,1.05,.14);
      }
    }
  }
  // Full-width landing and stair flights. The civic seating overlays the
  // same treads, with open runs at the centre and between seating banks.
  const {count,run,floor,rise}=steps;
  const end=treadEdge(count),flight=[];
  box(flight,0,3,(155+end)/2,steps.width,6,end-155);
  for(let i=0;i<count;i++){
    const y=floor+(i+1)*rise;
    box(flight,0,y/2,treadEdge(i)-run/2,steps.width,y,run);
  }
  finish(pavingUV(mergeGeometries(flight),true),'Portico steps','#e3d6bb','#d4c9b5',paving);
  const ramps=[];
  for(const s of [-1,1]){
    for(const {x,next,y,top,z} of rampProfile()){
      const width=Math.abs(next-x),mid=s*(x+next)/2;
      const slope=(top-y)/(s*(next-x));
      const slab=new THREE.BoxGeometry(width,.22,3.5);
      const pos=slab.attributes.position;
      for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+slope*pos.getX(i));
      slab.computeVertexNormals();
      ramps.push(slab.translate(mid,(top+y)/2-.11,z));
      if(top===y)box(ramps,mid,y/2,z,1.55,y-.25,3.1);
      for(const dz of [-1.7,1.7]){
        const rail=new THREE.BoxGeometry(Math.hypot(width,top-y),.08,.08);
        additions.push(rail.rotateZ(Math.atan(slope)).translate(mid,(top+y)/2+1,z+dz));
        const count=Math.ceil(width/2);
        for(let i=0;i<count;i++){
          const t=i/count;
          box(additions,s*(x+t*(next-x)),y+t*(top-y)+.5,z+dz,.07,1,.07);
        }
      }
    }
    box(ramps,s*157,1.625,174.625,4,3.25,10.25);
    box(additions,s*158.96,4.25,174.625,.08,.08,10.25);
    for(let j=0;j<=5;j++)box(additions,s*158.96,3.75,169.55+j*2.03,.08,1,.08);
    for(const edge of [169.55,179.7]){
      box(additions,s*157,4.25,edge,4,.08,.08);
      box(additions,s*157,3.75,edge,.08,1,.08);
    }
    box(ramps,s*81,5.85,171.25,12,.3,3.5);
    box(ramps,s*76,5.85,168.31,2,.3,2.38);
    box(ramps,s*89,3,171.25,4,6,3.5);
    box(additions,s*83,7,172.95,16,.08,.08);
    for(let j=0;j<=8;j++)box(additions,s*(75+2*j),6.5,172.95,.08,1,.08);
  }
  finish(pavingUV(mergeGeometries(ramps),false),'Side ramps','#bcb9ae','#bcb9ae',paving,0,modern);
  for(const x of [-53,-24,-8,8,24,53]){
    for(let i=0;i<count;i+=4)box(additions,x,floor+(i+1)*rise+.45,treadEdge(i)-run/2,.075,.9,.075);
    const rail=new THREE.BoxGeometry(.1,.1,Math.hypot(count*run,count*rise));
    rail.rotateX(Math.atan2(rise,run)).translate(x,4.23,(steps.foot+end)/2);
    additions.push(rail);
  }
  for(const side of [-1,1]){
    box(stone,side*78.62,48.16,167,1.3,2.14,2.12);
    box(stone,side*82,47.62,167,7.6,1.04,5);
    box(stone,side*82,48.29,167,6.74,.32,4.36);
  }
  finish(()=>{
    const eagle=porticoEagle();
    return mergeGeometries([-1,1].map(side=>eagle.clone().scale(1.28,1.37,1.28)
      .rotateY(-side*.38).translate(side*82,48.45,167)));
  },'Portico eagles','#8d7157','#7b8981',castBronze(),.52);
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const angle=Math.atan2(-sz,sx),x=sx*143,z=sz*144;
    stone.push(new THREE.CylinderGeometry(8.22,8.46,.54,8).rotateY(Math.PI/8).translate(x,95.83,z));
    stone.push(new THREE.BoxGeometry(11,.68,12).rotateY(angle).translate(x,96.34,z));
  }
  finish(()=>{
    const cast=roofQuadriga(),corners=[];
    for(const sx of [-1,1])for(const sz of [-1,1]){
      corners.push(cast.clone().rotateY(Math.atan2(-sz,sx)).translate(sx*143,96.68,sz*144));
    }
    return mergeGeometries(corners);
  },'Corner quadrigas','#886e5b','#788980',castBronze(),.5);
  const figures=[],enamel=[],gilt=[];
  globeBearers(stone,figures,enamel,gilt);
  const masonry=mergeGeometries(walls);
  // Keep the original parametrisation on curved mouldings and arch rings.
  function planarStone({attributes:{uv,position,normal}},span){
    for(let i=0;i<uv.count;i++){
      const top=Math.abs(normal.getY(i))>.7;
      const side=!top && Math.abs(normal.getX(i))>Math.abs(normal.getZ(i));
      uv.setXY(i,(side?position.getZ(i):position.getX(i))/span,
        (top?position.getZ(i):position.getY(i))/span);
    }
  }
  planarStone(masonry,8);
  for(const part of stone)if(part.isBoxGeometry || part.type==='BoxGeometry')planarStone(part,4);
  const travertine=surface('stone');
  const {width,data}=travertine.image;
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const k=4*(j*width+i);
    const u=tau*i/width,v=tau*j/width;
    const bed=v+.08*Math.sin(u+2*v)+.025*Math.sin(4*u-v);
    const vein=Math.sin(7*bed)+.55*Math.sin(19*bed+u);
    const pore=data[k]<208 && vein<-.65;
    data.fill(Math.min(255,Math.round(220+.52*(data[k]-220)+vein*5-(pore?32:0))),k,k+3);
  }
  const historic=new THREE.Group();
  historic.name='1942 · interpretive drapes';
  group.add(historic);
  finish(mergeGeometries(figures),'Globe bearers','#92755e','#7a8d87',castBronze(),.49);
  finish(mergeGeometries(enamel),'Enamel spheres','#23405b','#264e57',null,.24);
  finish(mergeGeometries(gilt),'Inlaid meridians','#dba64b','#b79058',null,.59);
  const banners=hallBanners(historic,model);
  finish(mergeGeometries(bronze),'Bronze trim','#a48568','#74857b',castBronze(),.45);
  finish(mergeGeometries(shafts),'Travertine shafts','#d7ad98','#c4aa98',travertine);
  finish(masonry,'Ashlar walls','#ddd1bf','#c5b9a4',ashlar());
  finish(mergeGeometries(ribsGeo),'Copper ribs','#a08167','#77a09a',castBronze(),.32);
  finish(mergeGeometries(stone),'Stone trim','#e3d6bb','#d4c9b5',surface('stone'));
  finish(mergeGeometries(frames),'Metalwork','#896f58','#54645f',castBronze(),.64);
  finish(mergeGeometries(glass),'Glazing','#536164','#517786',surface('glass'),0);
  finish(mergeGeometries(additions),'Rails and entrance doors','#60818b','#81a6ab',castBronze(),.25,modern);
  if(bases){
    const mesh=new THREE.Mesh(bases,model);
    mesh.name='Portico plinths';
    group.add(mesh);
    const source=new THREE.MeshBasicMaterial({vertexColors:true});
    source.userData.stoneColor=new THREE.Color();
    portico.register('PLINTH',source);
    changes.push((year,textured)=>{
      source.userData.stoneColor.set(year===1942?'#c7baa3':'#ac9f89');
      mesh.material=textured?source:model;
    });
  }
  function update(year,textured,active=true){
    modern.visible=year===2026;
    historic.visible=active && year===1942;
    banners.finish(historic.visible);
    aged.value=Number(modern.visible);
    for(const change of changes)change(year,textured);
  }
  update(1942,false);
  return {group,update,wind:banners.wind,installPortico:portico.install,pendingOrnaments};
}
