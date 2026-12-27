import {WALLOT} from './alignment.js';
import {masonryUV,loadSandstone} from './reichstag-stone.js';
import {reichstagBody,wallotRoof} from './reichstag.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const places={
  alexanderplatz:{x:1313,z:-387,eye:[-60,127,221],y:58},
  gate:{x:-1082.15,z:301.3,eye:[56,16,15],y:10},
  reichstag:{...WALLOT,eye:[-199,69,75],y:19},
  tower:{x:1080.5,z:-156.9,eye:[415,285,375],y:174},
};

// Match the cadastral main body, entrance and two rooftop service blocks.
const reichstagRecords=[
  [-1183,40.4,101,139.8],[-1232.8,38.8,8.3,32.1],
  [-1155.4,10.4,6.6,17.2],[-1157.2,72.3,6.5,17.1]
];
const reichstagRadiusX=55,reichstagRadiusZ=40,landmarkRadius=1;
export function mayContainCustomBuilding(x,z,w,d){
  return Math.abs(x-places.reichstag.x)<w/2+reichstagRadiusX && Math.abs(z-places.reichstag.z)<d/2+reichstagRadiusZ ||
    Math.abs(x-places.tower.x)<w/2+landmarkRadius && Math.abs(z-places.tower.z)<d/2+landmarkRadius ||
    Math.abs(x-places.gate.x)<w/2+landmarkRadius && Math.abs(z-places.gate.z)<d/2+landmarkRadius;
}
export function customBuilding(x,z,w,d){
  if(Math.abs(x-places.reichstag.x)<reichstagRadiusX && Math.abs(z-places.reichstag.z)<reichstagRadiusZ &&
    reichstagRecords.some(([a,b,c,e])=>Math.abs(x-a)<.3 && Math.abs(z-b)<.3 && Math.abs(w-c)<.3 && Math.abs(d-e)<.3))return true;
  if(Math.abs(x-places.tower.x)<landmarkRadius && Math.abs(z-places.tower.z)<landmarkRadius)
    return Math.abs(w-36)<1 && Math.abs(d-36)<1;
  return Math.abs(x-places.gate.x)<landmarkRadius && Math.abs(z-places.gate.z)<landmarkRadius &&
    Math.abs(w-14.3)<1 && Math.abs(d-33.2)<1;
}

// The existing mesh palette identifies panes (1), metal (2) and masonry (0).
function parliamentFinish(color,modernRoof){
  if(['#3e5560','#84969a','#98adbb'].includes(color))return 1;
  return modernRoof || ['#50605c','#829087','#989a94','#687579','#b7bfba','#443d35'].includes(color) ? 2 : 0;
}

function windowOccupancy(x,y,z){
  // Quantized positions keep room occupancy independent of mesh merge order.
  let key=Math.imul(Math.round(x*4),0x8da6b343)^
    Math.imul(Math.round(y*4),0xd8163841)^Math.imul(Math.round(z*4),0xcb1ab31f);
  key=Math.imul(key^(key>>>16),0x7feb352d);
  key=Math.imul(key^(key>>>15),0x846ca68b);
  return ((key^(key>>>16))>>>8)/0x1000000;
}

function parliamentMaterial(maps={},age={value:0}){
  const mat=new THREE.MeshStandardMaterial(maps);
  mat.userData.nightKind='parliament';
  mat.userData.wallotAge=age;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.wallotAge=age;
    shader.vertexShader='attribute vec4 parliamentSurface; varying vec4 finishData; varying vec3 localStone;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        finishData=parliamentSurface;
        localStone=position;
      `);
    shader.fragmentShader='uniform float wallotAge; varying vec4 finishData; varying vec3 localStone;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #ifdef USE_MAP
          vec3 sandstone=texture2D(map,vMapUv).rgb;
          vec2 properties=texture2D(roughnessMap,vRoughnessMapUv).rg;
        #endif
      `)
      .replace('#include <color_fragment>',`
        diffuseColor.rgb=finishData.rgb;
        if(finishData.a<.5){
          vec3 p=localStone;
          #ifdef USE_MAP
          // Preserve Wallot's stone palette while retaining the scanned grain.
          vec3 ratio=sandstone/vec3(.377,.289,.176);
          diffuseColor.rgb*=clamp(.90+1.55*(ratio-1.),.48,1.25)*properties.r;
          #else
          vec2 uv=vec2(p.x+p.z,p.y)/vec2(1.56,.735);
          uv.x+=mod(floor(uv.y),2.)*.5;
          vec2 cell=floor(uv);
          float variation=fract(sin(dot(cell,vec2(12.9898,78.233)))*437.5);
          vec2 seam=min(fract(uv),1.-fract(uv));
          float edge=min(seam.x,seam.y);
          float blend=1.-smoothstep(.22,.66,length(fwidth(uv)));
          diffuseColor.rgb*=mix(.92,.72+.27*variation+.11*smoothstep(0.,.06,edge),blend);
          #endif
          // Weathered parapets and sheltered stone below the projecting courses.
          float course=min(abs(p.y-25.9),abs(p.y-35.5));
          diffuseColor.rgb*=1.-mix(.15,.26,wallotAge)*exp(-course*2.)-mix(.20,.33,wallotAge)*smoothstep(36.6,38.2,p.y);
          diffuseColor.rgb*=1.-.24*(1.-smoothstep(.3,1.8,p.y));
          diffuseColor.rgb*=mix(vec3(1.,.94,.84),vec3(.96,.98,1.),wallotAge);
        }else if(finishData.a<1.5){
          diffuseColor.rgb*=(.65+.68*smoothstep(6.,26.,localStone.y))*
            mix(vec3(.79,.89,.96),vec3(.85,.98,1.12),wallotAge);
        }`)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=finishData.a<.5 ? .82 : finishData.a<1.5 ? .16 : .44;
        #ifdef USE_MAP
          if(finishData.a<.5)roughnessFactor=clamp(properties.g*1.5,.44,.95);
        #endif
      `)
      .replace('#include <normal_fragment_maps>',`
        #ifdef USE_NORMALMAP
          vec2 slope=(texture2D(normalMap,vNormalMapUv).rg-vec2(.472,.469))*3.6;
          if(finishData.a<.5)normal=normalize(tbn*vec3(slope,1.));
        #endif
      `)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=finishData.a>1.5 ? mix(.48,.66,wallotAge) : 0.;');
  };
  return mat;
}

function model(build,place,angle=0){
  const parts=[];
  const parliament=build===reichstagBody || build===dome || build===wallotRoof;
  // wallotLight packs the room occupancy threshold and the body or roof role.
  const roofRole=build===wallotRoof ? 1 : build===dome ? 2 : 0;
  let bayOccupancy=1;
  function part(g,x,y,z,color,role=roofRole){
    const geo=g.index?g.toNonIndexed():g;
    const normal=geo.attributes.normal,c=new THREE.Color(color),colors=[];
    for(let j=0;j<normal.count;j++){
      const shade=.62+.32*normal.getY(j)+.19*normal.getX(j)-.12*normal.getZ(j);
      colors.push(c.r*shade,c.g*shade,c.b*shade);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    if(parliament){
      // Preserve unshaded colour and finish per part for the single merged draw.
      const surface=new Float32Array(normal.count*4);
      const type=parliamentFinish(color,build===dome);
      const lighting=new Float32Array(normal.count*4);
      let occupancy=1;
      if(role===0 && type===1){
        // The semicircular fanlight is emitted after the rectangular pane.
        if(g.type!=='CircleGeometry'){
          // Both doors in an entrance bay light the same room.
          const porticoDoor=x < -45 && y===8.68;
          bayOccupancy=windowOccupancy(x,y,porticoDoor ? Math.round(z/6)*6 : z);
        }
        occupancy=bayOccupancy;
      }
      for(let i=0;i<normal.count;i++){
        c.toArray(surface,4*i);
        surface[4*i+3]=type;
        lighting[4*i]=occupancy;
        lighting[4*i+1]=role;
      }
      geo.setAttribute('parliamentSurface',new THREE.BufferAttribute(surface,4));
      geo.setAttribute('wallotLight',new THREE.BufferAttribute(lighting,4));
    }
    geo.translate(x,y,z);
    if(build===reichstagBody){
      const shaft=g.type==='CylinderGeometry' ? g.parameters.radiusBottom : 0;
      masonryUV(geo,shaft);
    }
    parts.push(geo);
  }
  build(part);
  const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({vertexColors:true}));
  mesh.position.set(place.x,0,place.z);
  mesh.rotation.y=angle;
  return mesh;
}

function gate(add){
  const stone='#d6cbb2',trim='#f0e6cd';
  const block=(x,y,z,w,h,d,c=stone)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,c);
  const axes=[-15,-9.3,-3.6,3.6,9.3,15];
  for(const z of axes){
    block(0,6.8,z,7.8,13.6,1.1,'#b6aa93');
    for(const x of [-4.35,4.35]){
      block(x,.26,z,2.15,.52,2.15);
      add(new THREE.CylinderGeometry(.75,.92,12.4,20),x,6.7,z,stone);
      add(new THREE.CylinderGeometry(1.06,.76,.55,20),x,13.15,z,trim);
      block(x,13.68,z,2.18,.56,2.18,trim);
    }
  }
  block(0,14.8,0,11,1.7,32.4);
  block(0,15.8,0,11.6,.35,33,trim);
  block(0,16.8,0,10.9,1.7,32,'#c0b299');
  for(let i=-10;i<=10;i++) block(0,16.8,i*1.5,11.25,1.5,.43,trim);
  block(0,17.9,0,12,.55,33.2,trim);
  block(0,18.9,0,10.5,1.5,31.8);
  block(0,19.9,0,11.1,.48,32.4,trim);
  block(0,20.6,0,6,1,7.5);
  // Abstract bronze roof group.
  const bronze='#63887a';
  for(const z of [-2.4,-.8,.8,2.4]){
    for(const x of [-1,1])block(x,21.9,z,.32,1.6,.6,bronze);
    add(new THREE.SphereGeometry(1,10,6).scale(1.72,.8,.55),0,22.95,z,bronze);
    add(new THREE.CylinderGeometry(.38,.65,1.9,8).rotateZ(-.43),1.2,23.7,z,bronze);
    block(1.98,24.42,z,1.14,.68,.65,bronze);
  }
  add(new THREE.CylinderGeometry(.4,1.15,4.6,12),-1.8,23.4,0,bronze);
}

function dome(add){
  const steel='#7c898f';
  const ring=(r,y,t)=>add(new THREE.TorusGeometry(r,t,6,56).rotateX(Math.PI/2),0,y,0,steel);
  const base=24.15;
  add(new THREE.CylinderGeometry(20,21,1,48),0,base+.5,0,'#72797a');
  // The inverted cone is the mirror above the chamber, separate from dome glazing.
  add(new THREE.CylinderGeometry(6,1,21,28),0,base+11,0,'#98adbb',3);
  for(let j=0;j<17;j++){
    const t=j*1.318/16;
    ring(20*Math.cos(t),base+1+22.5*Math.sin(t),.18);
  }
  ring(5.03,base+23.12,.21);
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    const points=Array.from({length:15},(_,j)=>{
      const t=j*1.318/14,r=20*Math.cos(t);
      return new THREE.Vector3(r*Math.cos(angle),base+1+22.5*Math.sin(t),r*Math.sin(angle));
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.23,5),0,0,0,steel);
  }
  for(const x of [-39,37])for(const z of [-59.7,59.7]){
    for(const [band,color] of ['#181819','#d7222a','#ffcc21'].entries()){
      const sheet=new THREE.PlaneGeometry(1,1,10,2);
      const p=sheet.attributes.position;
      for(let j=0;j<p.count;j++){
        const u=p.getX(j)+.5,v=band+.5-p.getY(j);
        p.setXYZ(j,x+.48*Math.sin(u*8)+.31*u,49.25-v*1.07-2.9*u-.15*Math.sin(u*6),z+.12+u*(2.54+.31*v));
      }
      sheet.computeVertexNormals();
      add(sheet,0,0,0,color);
      const reverse=sheet.clone(),index=reverse.index.array;
      for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];
      reverse.computeVertexNormals();
      add(reverse,0,0,0,color);
    }
  }
  for(const phase of [0,Math.PI]){
    const points=Array.from({length:90},(_,i)=>{
      const t=i/89,r=18*Math.cos(t*1.13);
      return new THREE.Vector3(r*Math.cos(phase+t*10),base+1+t*18,r*Math.sin(phase+t*10));
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),96,.65,6),0,0,0,'#b3c1c5');
  }
}

function tower(add){
  const metal='#c2cacf', dark='#384c58';
  function cylinder(bottom,top,lower,upper,color){
    add(new THREE.CylinderGeometry(upper,lower,top-bottom,48),0,(top+bottom)/2,0,color);
  }
  cylinder(0,189,8.2,4.3,'#dbd6cb');
  cylinder(183,188,6,6,metal);
  cylinder(187,192,8,11,dark);
  // The 32 m sphere carries dark observation and restaurant window bands.
  const bands=[-16,-2.6,.2,1.2,4.1,16];
  for(let i=1;i<bands.length;i++){
    const phi=Math.acos(bands[i]/16), span=Math.acos(bands[i-1]/16)-phi;
    const shell=new THREE.SphereGeometry(16,48,Math.ceil(span*10),0,Math.PI*2,phi,span);
    shell.deleteAttribute('normal');
    const facets=shell.toNonIndexed();
    facets.computeVertexNormals();
    add(facets,0,204,0,i%2?metal:dark);
  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    add(new THREE.CylinderGeometry(.12,.12,6.5,4),15.94*Math.sin(a),204.5,15.94*Math.cos(a),metal);
  }
  cylinder(219,253.5,4.1,2.85,'#adb3b4');
  for(let y=221;y<=245;y+=6){
    cylinder(y,y+.9,6.8,6.8,metal);
    cylinder(y+.9,y+2,5,5,dark);
  }
  for(let i=0;i<12;i++){
    const h=114.5/12;
    add(new THREE.CylinderGeometry(2.48-i*.18,2.66-i*.18,h,12),0,253.5+(i+.5)*h,0,i%2?'#cc5447':'#edece4');
  }
}

export function landmarks(scene,redraw){
  const reichstag=model(reichstagBody,places.reichstag,WALLOT.angle);
  const roof=model(dome,{x:0,z:0});
  const current=roof.geometry;
  const historic=model(wallotRoof,{x:0,z:0}).geometry;
  // Open oculus and a thin reflective glass envelope over the double ramp.
  const shell=new THREE.SphereGeometry(19.94,96,32,0,2*Math.PI,Math.PI/2-1.318,1.318);
  shell.scale(1,22.46/19.94,1).translate(0,25.15,0);
  const panes=new THREE.Mesh(shell,new THREE.MeshBasicMaterial({
    color:'#608298',transparent:true,depthWrite:false,opacity:.43,fog:true
  }));
  panes.name='Foster · glazing';
  panes.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float rim;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));
    `);
    shader.fragmentShader='varying float rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      #ifdef USE_FOG
        outgoingLight=mix(outgoingLight*.32,fogColor,.23+.68*rim);
      #endif
      diffuseColor.a+=.29*rim;
      #include <opaque_fragment>
    `);
  };
  reichstag.add(roof,panes);
  const tvTower=model(tower,places.tower);
  const meshes=[model(gate,places.gate,.087),reichstag,tvTower];
  scene.add(...meshes);
  const age={value:0};
  const physical=parliamentMaterial({},age);
  let body=physical,requested=false;
  return (camera,historical=false,textured=false)=>{
    age.value=Number(!historical);
    if(textured && redraw && !requested && camera.position.distanceToSquared(reichstag.position)<240**2){
      requested=true;
      loadSandstone().then(maps=>{
        body=parliamentMaterial(maps,age);
        redraw();
      }).catch(error=>console.warn('Keeping procedural Reichstag stone',error));
    }
    roof.material.sunlit=textured ? physical : null;
    reichstag.material.sunlit=textured ? body : null;
    panes.visible=!historical;
    roof.geometry=historical ? historic : current;
    for(const m of meshes)m.visible=!(historical && m===tvTower) && camera.position.distanceToSquared(m.position)<12000**2;
  };
}
