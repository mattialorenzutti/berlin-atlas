import {reichstagBody,wallotRoof} from './reichstag.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const places={
  alexanderplatz:{x:1313,z:-387,eye:[-60,127,221],y:58},
  gate:{x:-1082.15,z:301.3,eye:[56,16,15],y:10},
  reichstag:{x:-1181,z:40,eye:[-199,69,75],y:19},
  tower:{x:1080.5,z:-156.9,eye:[415,285,375],y:174},
};

// Match the cadastral main body, entrance and two rooftop service blocks.
const reichstagRecords=[
  [-1183,40.4,101,139.8],[-1232.8,38.8,8.3,32.1],
  [-1155.4,10.4,6.6,17.2],[-1157.2,72.3,6.5,17.1]
];
export function customBuilding(x,z,w,d){
  if(Math.abs(x-places.reichstag.x)<55 && Math.abs(z-places.reichstag.z)<40 &&
    reichstagRecords.some(([a,b,c,e])=>Math.abs(x-a)<.3 && Math.abs(z-b)<.3 && Math.abs(w-c)<.3 && Math.abs(d-e)<.3))return true;
  if(Math.abs(x-places.tower.x)<1 && Math.abs(z-places.tower.z)<1)
    return Math.abs(w-36)<1 && Math.abs(d-36)<1;
  return Math.abs(x-places.gate.x)<1 && Math.abs(z-places.gate.z)<1 &&
    Math.abs(w-14.3)<1 && Math.abs(d-33.2)<1;
}

// The existing mesh palette identifies panes (1), metal (2) and masonry (0).
function parliamentFinish(color,modernRoof){
  if(['#3e5560','#84969a','#98adbb'].includes(color))return 1;
  return modernRoof || ['#50605c','#829087','#687579','#b7bfba','#443d35'].includes(color) ? 2 : 0;
}

function parliamentMaterial(){
  const mat=new THREE.MeshStandardMaterial();
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 parliamentSurface; varying vec4 finishData;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        finishData=parliamentSurface;
      `);
    shader.fragmentShader='varying vec4 finishData;\n'+shader.fragmentShader
      .replace('#include <color_fragment>', 'diffuseColor.rgb=finishData.rgb;')
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=finishData.a<.5 ? .82 : finishData.a<1.5 ? .16 : .44;
      `)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=finishData.a>1.5 ? .62 : 0.;');
  };
  return mat;
}

function model(build,place,angle=0){
  const parts=[];
  const parliament=build===reichstagBody || build===dome || build===wallotRoof;
  function part(g,x,y,z,color){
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
      for(let i=0;i<normal.count;i++){
        c.toArray(surface,4*i);
        surface[4*i+3]=type;
      }
      geo.setAttribute('parliamentSurface',new THREE.BufferAttribute(surface,4));
    }
    parts.push(geo.translate(x,y,z));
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
  const steel='#dbdfdc';
  const ring=(r,y,t)=>add(new THREE.TorusGeometry(r,t,6,56).rotateX(Math.PI/2),0,y,0,steel);
  const base=28.1;
  add(new THREE.CylinderGeometry(20,21,1,48),0,base+.5,0,'#72797a');
  add(new THREE.CylinderGeometry(6,1,21,28),0,base+11,0,'#98adbb');
  for(let j=0;j<17;j++){
    const t=j*.085;
    ring(20*Math.cos(t),base+1+22.5*Math.sin(t),.18);
  }
  for(let i=0;i<24;i++){
    const angle=i*Math.PI/12;
    const points=Array.from({length:15},(_,j)=>{
      const t=j*.096,r=20*Math.cos(t);
      return new THREE.Vector3(r*Math.cos(angle),base+1+22.5*Math.sin(t),r*Math.sin(angle));
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.23,5),0,0,0,steel);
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

export function landmarks(scene){
  const reichstag=model(reichstagBody,places.reichstag,-.0292);
  const roof=model(dome,{x:0,z:0});
  const current=roof.geometry;
  const historic=model(wallotRoof,{x:0,z:0}).geometry;
  reichstag.add(roof);
  const tvTower=model(tower,places.tower);
  const meshes=[model(gate,places.gate,.087),reichstag,tvTower];
  scene.add(...meshes);
  const physical=parliamentMaterial();
  return (camera,historical=false,textured=false)=>{
    roof.material.sunlit=reichstag.material.sunlit=textured ? physical : null;
    roof.geometry=historical ? historic : current;
    for(const m of meshes)m.visible=!(historical && m===tvTower) && camera.position.distanceToSquared(m.position)<12000**2;
  };
}
