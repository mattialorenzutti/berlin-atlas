import {HALL_Z} from './alignment.js';
import {canopyWidth,canopyDepth,marketBays,marketPosts,marketAisle} from './market-plan.js';
import {visitors} from './visitors.js';
import {berlinColumns} from './berlin-columns.js';
import {berlinSigns} from './berlin-signs.js';
import {plantBorders} from './garden-borders.js';
import {surface} from './street.js';
import {granite} from './granite.js';
import {lawnTexture,grassTufts} from './turf.js';
import {plantGrove} from './grove.js';
import {steps,treadEdge} from './hall-exterior.js';
import * as THREE from 'three';

// Speculative civic reuse, in local metres. See docs/civic-square.md.
// Leave the hall forecourt, both central crossings and the 1938 river clear.
export const crossing={x:-14,z:281,w:420,d:19};
// Study A. The four 133 × 62 m lawns frame a 104 m axial opening.
export const lawns=[-185,52].flatMap(x=>[202,309].map(z=>
  [[x,z],[x+133,z],[x+133,z+62],[x,z+62]]
));

// Retain the exact tree locations from the approved preview.
export const groves=[
  [-149, 254], [-152, 239], [-161, 243], [-131, 248], [-135, 228],
  [-159, 231], [-165, 254], [-139, 219], [-163, 221], [-177, 246],
  [-153, 217], [-171, 234], [-178, 219], [-142, 234], [-99, 256],
  [-96, 245], [-89, 253], [-79, 253], [-118, 241], [-109, 249],
  [-175, 323], [-168, 343], [-161, 352], [-155, 332], [-149, 365],
  [-139, 326], [-157, 316], [-130, 350], [-141, 345], [-178, 332],
  [-135, 337], [-178, 357], [-168, 332], [-151, 354], [-94, 318],
  [-85, 320], [-85, 331], [-111, 316], [-108, 326], [-118, 331],
  [178, 236], [177, 208], [154, 218], [161, 241], [136, 224],
  [144, 248], [163, 227], [175, 252], [174, 226], [130, 249],
  [136, 240], [149, 257], [151, 237], [149, 228], [95, 248],
  [118, 253], [87, 253], [104, 255], [113, 243], [81, 245],
  [144, 341], [174, 355], [152, 329], [165, 339], [171, 330],
  [150, 349], [152, 358], [131, 340], [160, 351], [161, 317],
  [130, 365], [165, 359], [135, 324], [136, 358], [118, 317],
  [83, 315], [92, 330], [82, 325], [105, 319], [101, 331],
];

// Lawn, edge, length and relative offset in the spare length.
export const seatRuns=lawns.flatMap((_,i)=>{
  const front=i%2===0 ? 2 : 0;
  const outer=i<2 ? 3 : 1;
  return [[i,front,21,.11],[i,front,21,.83],[i,outer,17,.48],[i,4-outer,14,.5]];
});

function lawnSurface([[left,top],,[right,bottom]],index){
  const geometry=new THREE.PlaneGeometry(right-left,bottom-top,20,10)
    .rotateX(-Math.PI/2).translate((left+right)/2,0,(top+bottom)/2);
  const {position,uv}=geometry.attributes;
  const colors=new Float32Array(position.count*3);
  const damp=new THREE.Color('#a6b48b'),dry=new THREE.Color('#fff3d4');
  const tint=new THREE.Color();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),phase=index*1.7;
    uv.setXY(i,x,-z);
    // Patches track soil moisture at roughly ten to twenty metres, so
    // mown lawns keep depth even when blades and texture detail disappear.
    const moisture=.51+.19*Math.sin(x*.137+phase)*Math.cos(z*.092-phase)
      +.11*Math.sin(x*.092+z*.21+phase);
    tint.lerpColors(damp,dry,moisture).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return geometry;
}

export function civicSquare(compact=false){
  const group=new THREE.Group(),trees=new THREE.Group();
  group.visible=false;
  group.add(trees);
  const boxes=[],boards=[],beds=[],roofs=[],marketLeds=[],people=[];
  const stone='#d9cbb0',wood='#b47644',metal='#364545';
  const box=(...args)=>(args[6]===wood ? boards : boxes).push(args);
  const grass=lawnTexture(),lawnsMesh=[];
  const blades=grassTufts(group,lawns,groves,compact,grass);
  // Low limestone edges with flush gaps across the pedestrian routes.
  for(const [i,points] of lawns.entries()){
    const turf=new THREE.Mesh(lawnSurface(points,i),
      new THREE.MeshBasicMaterial({color:i%2?'#9ab872':'#91ae66',vertexColors:true}));
    turf.name='Civic lawn '+(i+1);
    const cover=new THREE.MeshBasicMaterial({map:grass,vertexColors:true});
    cover.userData.lawn=true;
    cover.sunlit=new THREE.MeshStandardMaterial({map:grass,roughness:1,vertexColors:true});
    // Sample at three scales and blend the direction of the cut grass.
    cover.sunlit.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 st=vMapUv;
        vec2 warp=.2*sin(st.yx*1.4)+.095*sin(st*2.1+st.yx);
        vec3 sod=texture2D(map,st+warp).rgb;
        vec3 fieldTone=texture2D(map,mat2(.31,-.19,.19,.31)*st).rgb;
        vec3 grain=texture2D(map,st*5.3).rgb;
        float stripe=sin(st.x*5.7+.06*sin(st.y*4.));
        float mowing=1.+.042*smoothstep(-.13,.13,stripe);
        diffuseColor.rgb*=mix(mix(sod,fieldTone,.49),grain,.29)*mowing;
      `);
    };
    lawnsMesh.push({turf,plain:turf.material,cover});
    turf.position.y=.55;
    group.add(turf);
    points.forEach(([x,z],j)=>{
      const [a,b]=points[(j+1)%points.length];
      box((x+a)/2,.565,(z+b)/2,Math.hypot(a-x,b-z),.13,.48,stone,Math.atan2(z-b,a-x));
    });
  }
  // A transverse stone promenade between the palace and Reichstag.
  // Flush slabs receive the sun shadow. Casting from their undersides
  // creates stripes at grazing angles when a shadow texel spans metres.
  const deck=new THREE.BoxGeometry(crossing.w,.04,crossing.d);
  const {position,uv}=deck.attributes;
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,position.getX(i)+crossing.x,position.getZ(i)+crossing.d/2);
  }
  const bare=new THREE.MeshBasicMaterial({color:'#d5cbb7'});
  const path=new THREE.Mesh(deck,bare);
  path.name='Großer Platz · transverse walk';
  path.position.set(crossing.x,.52,crossing.z);
  path.userData.noSunCast=true;
  group.add(path);
  const flags=granite({crossing:true});
  const dressed=flags({color:'#f7e9ce'});
  const paving=[];
  for(const z of [273,289])paving.push([-14,.55,z,420,.025,.35,'#82766a']);
  for(let x=-215;x<195;x+=5)paving.push([x,.545,281,.055,.01,18.9,'#ab9f89']);
  // A stone seat wall straddles the kerb. Timber strips are divided into
  // replaceable sections, with occasional backs facing the paved paths.
  for(const [islandId,edge,length,offset] of seatRuns){
    const points=lawns[islandId];
    const [x,z]=points[edge],[a,b]=points[(edge+1)%points.length];
    const span=Math.hypot(a-x,b-z),dx=(a-x)/span,dz=(b-z)/span;
    const start=(span-length)*offset;
    function strip(u,y,v,w,h,d,color){
      box(x+(start+u)*dx-v*dz,y,z+(start+u)*dz+v*dx,w,h,d,color,Math.atan2(-dz,dx));
    }
    strip(length/2,.70,0,length,.36,.76,'#b6ab98');
    strip(length/2,.89,0,length+.04,.12,.92,stone);
    // Seated figures face outwards. The feet meet the paving beyond the lip.
    function sitter(u){
      people.push({x:x+(start+u)*dx+.10*dz,z:z+(start+u)*dz-.10*dx,
        base:.52,angle:Math.atan2(dz,-dx),pose:'sit'});
    }
    if(length>=15)sitter(3.1);
    if(length>=19)sitter(4.02);
    const sections=Math.ceil(length/2.6),width=length/sections;
    for(let j=0;j<sections;j++){
      const u=(j+.5)*width;
      for(let k=-2;k<=2;k++)strip(u,.99,.14*k,width-.026,.08,.124,wood);
      if(j%5===1 || j%5===2){
        for(const sign of [-1,1])strip(u+sign*width*.38,1.26,.35,.064,.55,.07,metal);
        for(const y of [1.23,1.39,1.55])strip(u,y,.284,width-.026,.134,.075,wood);
      }
    }
  }
  const lightColumns=berlinColumns(group);
  const signs=berlinSigns(group,lawns);
  for(const {x,z,side} of marketBays){
    for(const [dx,dz] of marketPosts)box(x+dx,1.94,z+dz,.14,2.8,.14,metal);
    for(const dx of [-2.55,2.55])box(x+dx,3.3,z,.18,.14,4.25,wood);
    for(const dz of [-1.8,1.8])box(x,3.3,z+dz,5.28,.16,.13,metal);
    for(const dz of [-2.15,-.72,.72,2.15])box(x,3.45,z+dz,canopyWidth,.08,.045,metal);
    roofs.push([x,3.46,z,canopyWidth,.035,canopyDepth,'#e9dfc5']);
    marketLeds.push([x,3.214,z-side*1.8,4.9,.04,.055,'#ffe1ae']);
    const counter=z+side*.45;
    box(x,.98,counter,4.7,.88,.98,wood);
    box(x,1.44,counter,4.8,.075,1.05,wood);
    for(let i=-2;i<=2;i++){
      box(x+i*.85,1.56,counter,.68,.16,.64,'#78624d');
      const tint=['#73834f','#ac6148','#ddb46b'][Math.abs(i)];
      box(x+i*.85,1.67,counter,.62,.10,.58,tint);
    }
  }
  function visitor(x,z,angle,pose='walk'){
    people.push({x,z,angle,pose,base:Math.abs(z-281)<9.5?.54:.52});
  }
  for(const side of [-1,1])for(let i=0;i<10;i++){
    const z=5+11*i;
    visitor(side*(48+2*Math.sin(i)),z,side*1.6,'stand');
    if(i%3===0)visitor(side*49,z+1.5,-1.7,'talk');
    visitor(side*(6+i%4),z,side>0?0:Math.PI,'walk');
  }
  for(let i=0;i<36;i++){
    const x=-196+i*10.8+3*Math.sin(i*2),z=marketAisle+2.4*Math.sin(i*8);
    const facing=(i%2?1:-1)*Math.PI/2+.25*Math.sin(i);
    const talking=i%4===0 && i%3!==0;
    visitor(x,z,talking?.87:facing,talking?'talk':'walk');
    if(i%3)visitor(x+1,z+.57,talking?-2.17:facing+.14,talking?'stand':'walk');
  }
  for(let i=0;i<26;i++){
    visitor((i%2?1:-1)*(18+6*Math.cos(i)),210+i*1.9,i%2?0:Math.PI,i%4?'walk':'phone');
    visitor(-76+i*6,186+5*Math.cos(i),i%3?Math.PI:1.55,i%4===1?'phone':i%3?'stand':'walk');
  }
  for(const [i,{x,z,side}] of marketBays.entries()){
    visitor(x+.58,z-side*1.42,side>0?0:Math.PI,i%4===0?'phone':'stand');
    if(i%3===0)visitor(x-.72,z+side*1.55,side>0?Math.PI:0,'stand');
  }
  for(let i=0;i<18;i++){
    const z=207+i*8;
    visitor(9*Math.sin(i*2),z,i%2?0:Math.PI);
    visitor(-209.5+.6*Math.sin(i),i<9?215+i*5:310+(i-9)*6,1.57,i%3?'stand':'phone');
  }
  // Each terrace spans exactly three treads. Keep the centre and side runs clear.
  for(const x of [-66,-36,36,66])for(let i=0;i<steps.count;i+=3){
    const y=steps.floor+(i+3)*steps.rise,z=HALL_Z+treadEdge(i+1.5);
    box(x,y-.24,z,18,.51,steps.run*3,stone);
    for(let j=-2;j<=2;j++)box(x,y+.057,z+j*.21,18,.085,.196,wood);
  }
  for(const [x,z] of groves){
    beds.push([x,.551,z,1.78,.032,1.78,'#625039']);
    if(Math.abs(z-281)>31)continue;
    for(const side of [-1,1]){
      beds.push([x+side*.87,.58,z,.09,.09,1.83,metal]);
      beds.push([x,.58,z+side*.87,1.68,.09,.09,metal]);
      for(let j=-6;j<=6;j++){
        const gap=Math.abs(j)<3 ? .36 : 0;
        beds.push([x+j*.13,.585,z+side*(.42+gap/2),.055,.05,.84-gap,metal]);
      }
    }
  }
  // Group repeated details by geometry and bake gentle shading for Original.
  function batch(parent,geometry,items){
    const n=geometry.attributes.normal;
    const colors=new Float32Array(3*n.count);
    for(let i=0;i<n.count;i++)colors.fill(.68+.32*n.getY(i)-.13*n.getX(i),3*i,3*i+3);
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true}),items.length);
    const m=new THREE.Matrix4(),scale=new THREE.Vector3(),color=new THREE.Color();
    items.forEach(([x,y,z,w,h,d,tint,angle=0],i)=>{
      mesh.setMatrixAt(i,m.makeRotationY(angle).scale(scale.set(w,h,d)).setPosition(x,y,z));
      mesh.setColorAt(i,color.set(tint));
    });
    mesh.userData.lampCaster=parent===group;
    parent.add(mesh);
    return mesh;
  }
  const fixtures=batch(group,new THREE.BoxGeometry(),boxes);
  const pavement=batch(group,new THREE.BoxGeometry(),paving);
  pavement.userData.noSunCast=true;
  pavement.userData.lampCaster=false;
  const slats=batch(group,new THREE.BoxGeometry(),boards);
  const plain=slats.material;
  const timber=new THREE.MeshBasicMaterial({map:surface('wood'),vertexColors:true,color:'#ffeed4'});
  timber.sunlit=new THREE.MeshStandardMaterial({map:timber.map,roughness:.68});
  const canopy=batch(group,new THREE.BoxGeometry(),roofs);
  canopy.name='Wochenmarkt · translucent canopies';
  canopy.userData.lampCaster=false;
  canopy.userData.noSunCast=true;
  canopy.material.setValues({transparent:true,opacity:.73,depthWrite:false});
  const leds=batch(group,new THREE.BoxGeometry(),marketLeds);
  leds.name='Wochenmarkt · integrated LEDs';
  leds.userData.lampCaster=false;
  leds.userData.receiveOnly=true;
  const ledFinish=leds.material;
  ledFinish.sunlit=new THREE.MeshStandardMaterial({emissive:0xffc889,emissiveIntensity:0});
  ledFinish.color.set(0xa69d8f);

  // Broad, feathered pools beneath the strips. One instanced draw, with
  // the illumination baked into the vertices so both renderers share it.
  const lightField=new THREE.PlaneGeometry(5.8,4.9,8,8).rotateX(-Math.PI/2);
  const lightPositions=lightField.attributes.position;
  const lightColors=new Float32Array(lightPositions.count*3);
  for(let i=0;i<lightPositions.count;i++){
    const x=lightPositions.getX(i)/2.9,z=lightPositions.getZ(i)/2.45;
    const gain=Math.max(0,1-x*x)*Math.max(0,1-z*z);
    lightColors.set([gain,gain*.66,gain*.32],i*3);
  }
  lightField.setAttribute('color',new THREE.BufferAttribute(lightColors,3));
  const spill=new THREE.InstancedMesh(lightField,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,
  }),marketBays.length);
  const transform=new THREE.Matrix4();
  for(const [i,{x,z,side}] of marketBays.entries())
    spill.setMatrixAt(i,transform.makeTranslation(x,.552,z-side*.5));
  spill.name='Wochenmarkt · warm light on paving';
  spill.userData.noSunCast=true;
  spill.visible=false;
  group.add(spill);
  function setLighting(setting){
    lightColumns(setting);
    const night=setting==='night';
    spill.visible=night||setting==='late';
    spill.material.opacity=night?.24:.11;
    ledFinish.color.set(spill.visible?0xffe1ae:0xa69d8f);
    ledFinish.sunlit.emissiveIntensity=night?2.25:spill.visible?1.1:0;
  }
  const updateVisitors=visitors(group,people,compact,undefined,compact);
  const plants=new THREE.Group();
  trees.add(plants);
  batch(trees,new THREE.BoxGeometry(),beds);
  const borders=plantBorders(trees,lawns,groves);
  const grove=plantGrove(plants,groves);
  const local=new THREE.Vector3();
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
  const crossingBounds=new THREE.Box3(new THREE.Vector3(-224,0,191),new THREE.Vector3(196,3.5,306));
  const crowd=group.getObjectByName('Großer Platz · visitors');
  function updateTrees(camera,time,night=false){
    if(!group.visible)return false;
    group.worldToLocal(local.copy(camera.position));
    if(time!==undefined){
      camera.updateMatrixWorld();
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
      frustum.setFromProjectionMatrix(projection);
    }
    group.userData.walkers=updateVisitors(local,time,night,frustum);
    group.userData.closestWalker=crowd.userData.closestWalker;
    group.userData.flowInView=time!==undefined && crossingBounds.distanceToPoint(local)<100 &&
      frustum.intersectsBox(crossingBounds);
    signs.update(local);
    blades.update(local);
    if(!trees.visible)return false;
    borders(local);
    return grove.update(local);
  }
  function setMaterials(enabled){
    path.material=enabled ? dressed : bare;
    for(const {turf,plain,cover} of lawnsMesh)turf.material=enabled ? cover : plain;
    signs.setMaterials(enabled);
    blades.enabled=enabled;
    grove.setMaterials(enabled);
    slats.material=enabled ? timber : plain;
  }
  const reflectors=[fixtures,slats,crowd,...plants.children];
  return {group,trees,setLighting,updateTrees,wind:grove.wind,setMaterials,crossingMaterial:dressed,reflectors};
}
