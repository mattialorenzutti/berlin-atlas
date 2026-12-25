import {pool,reflectingPool} from './reflecting-pool.js';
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
export const fountain={x:35,z:235,w:21,d:33};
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

export function civicSquare(compact=false){
  const group=new THREE.Group(),trees=new THREE.Group();
  group.visible=false;
  const water=reflectingPool();
  group.add(trees,water);
  const boxes=[],boards=[],beds=[],roofs=[],people=[];
  const stone='#d9cbb0',wood='#b47644',metal='#364545';
  const box=(...args)=>(args[6]===wood ? boards : boxes).push(args);
  const grass=lawnTexture(),lawnsMesh=[];
  const blades=grassTufts(group,lawns,groves,compact,grass);
  // Low limestone edges with flush gaps across the pedestrian routes.
  for(const [i,points] of lawns.entries()){
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const turf=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:i%2?'#92ac66':'#849f61'}));
    const cover=new THREE.MeshBasicMaterial({map:grass});
    cover.userData.lawn=true;
    cover.sunlit=new THREE.MeshStandardMaterial({color:cover.color,map:grass,roughness:1});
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
  const paving=[[fountain.x,.54,fountain.z,fountain.w,.08,fountain.d,'#729da0']];
  for(const z of [273,289])paving.push([-14,.55,z,420,.025,.35,'#82766a']);
  for(let x=-215;x<195;x+=5)paving.push([x,.545,281,.055,.01,18.9,'#ab9f89']);
  // A dry fountain east of the central events space.
  for(let x=29;x<=41;x+=3)for(let z=223;z<=247;z+=3){
    const h=.45+.9*Math.abs(Math.sin(x+z*.33));
    box(x,.58+h/2,z,.13,h,.13,'#d4eff1');
  }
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
  const setLighting=berlinColumns(group);
  const signs=berlinSigns(group,lawns);
  // Temporary market on one side of the crossing. A clear aisle separates rows.
  for(const x of [39,48,57,66,75,84,93])for(const z of [294,302]){
    roofs.push([x,4,z,3.85,2.1,3.85,x%2?'#b3573a':'#fff0c8',Math.PI/4]);
    for(const a of [-2.5,2.5])for(const b of [-2.5,2.5])
      box(x+a,1.75,z+b,.1,2.5,.1,metal);
    box(x,1.05,z,4.9,1,1.05,wood);
    for(let i=-2;i<=2;i++)box(x+i*.88,1.66,z,.78,.21,.8,['#75814b','#af4e30','#ebc166'][Math.abs(i)]);
  }
  function visitor(x,z,angle,pose='walk'){
    people.push({x,z,angle,pose,base:Math.abs(z-281)<9.5?.54:.52});
  }
  for(let i=0;i<36;i++){
    const x=-196+i*10.8+3*Math.sin(i*2),z=281+6*Math.sin(i*8);
    const facing=(i%2?1:-1)*Math.PI/2+.25*Math.sin(i);
    const talking=i%4===0 && i%3!==0;
    visitor(x,z,talking?.87:facing,talking?'talk':'walk');
    if(i%3)visitor(x+1,z+.57,talking?-2.17:facing+.14,talking?'stand':'walk');
  }
  for(let i=0;i<26;i++){
    // Customers wait beside the stalls, leaving a central passing lane.
    const browsing=i%3!==0;
    const offset=browsing?(i%2?1.12:-1.12):.7*Math.cos(i*3);
    visitor(37+i*2.28,298+offset,browsing?(i%2?0:Math.PI):1.56,browsing?'stand':'walk');
    const angle=i*2.4;
    const dx=Math.sin(angle),dz=Math.cos(angle);
    const radius=1/Math.max(Math.abs(dx)/12.5,Math.abs(dz)/18.5);
    visitor(35+radius*dx,235+radius*dz,angle+Math.PI,i%4?'stand':'phone');
    visitor(-76+i*6,186+5*Math.cos(i),i%3?Math.PI:1.55,i%4===1?'phone':i%3?'stand':'walk');
  }
  for(let i=0;i<18;i++){
    const z=207+i*8;
    const beside=Math.abs(z-pool.z)<pool.d/2+1;
    visitor(beside?(i%2?1:-1)*(pool.w/2+1.7+.55*Math.sin(i)):9*Math.sin(i*2),z,i%2?0:Math.PI);
    visitor(-209.5+.6*Math.sin(i),i<9?215+i*5:310+(i-9)*6,1.57,i%3?'stand':'phone');
  }
  // Each terrace spans exactly three treads. Keep the centre and side runs clear.
  for(const x of [-66,-36,36,66])for(let i=0;i<steps.count;i+=3){
    const y=steps.floor+(i+3)*steps.rise,z=treadEdge(i+1.5);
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
  batch(group,new THREE.ConeGeometry(1,1,4),roofs);
  const updateVisitors=visitors(group,people,compact);
  const plants=new THREE.Group();
  trees.add(plants);
  batch(trees,new THREE.BoxGeometry(),beds);
  const borders=plantBorders(trees,lawns,groves);
  const grove=plantGrove(plants,groves);
  const local=new THREE.Vector3();
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
  const crossingBounds=new THREE.Box3(new THREE.Vector3(-202,0,191),new THREE.Vector3(186,2.5,306));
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
  return {group,trees,setLighting,updateTrees,wind:grove.wind,setMaterials,crossingMaterial:dressed,water,reflectors};
}
