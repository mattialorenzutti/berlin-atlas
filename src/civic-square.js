import {surface} from './street.js';
import {plantGrove,lawnTexture} from './grove.js';
import {steps,treadEdge} from './hall-exterior.js';
import * as THREE from 'three';

// Speculative civic reuse, in local metres. See docs/civic-square.md.
// Leave the hall forecourt, both central crossings and the 1938 river clear.
export const lawns=[
  [[-201,204],[-94,204],[-60,254],[-60,265],[-201,265]],
  [[69,204],[179,204],[179,265],[47,265]],
  [[-201,296],[-54,296],[-115,377],[-201,377]],
  [[-37,310],[-19,310],[-19,377],[-90,377]],
  [[23,304],[104,304],[148,377],[23,377]],
  [[116,299],[180,299],[180,377],[161,377]]
];
export const groves=[];
for(const x of [-191,-177,-163,145,159,173]){
  for(const z of [215,229,243,257,309,323,337,351,365]){
    if(z>300 && ((x===145 && z>323) || (x===159 && z>337)))continue;

    groves.push([x,z]);
  }
}
for(const x of [-123,-107,92,108])for(const z of [216,232,248])groves.push([x,z]);
for(const x of [36,52,68,84,100])for(const z of [357,371])groves.push([x,z]);
for(const x of [-140,-126,-112])for(const z of [308,323,338])groves.push([x,z]);

export function civicSquare(){
  const group=new THREE.Group(),trees=new THREE.Group();
  group.visible=false;
  group.add(trees);
  const boxes=[],boards=[],beds=[],roofs=[],people=[];
  const stone='#d9cbb0',wood='#b47644',metal='#364545';
  const box=(...args)=>(args[6]===wood ? boards : boxes).push(args);
  const grass=lawnTexture(),lawnsMesh=[];
  // Low limestone edges with flush gaps across the pedestrian routes.
  for(const [i,points] of lawns.entries()){
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const turf=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:i%2?'#92ac66':'#849f61'}));
    const cover=new THREE.MeshBasicMaterial({color:i%2?'#94b465':'#83a55f',map:grass});
    cover.sunlit=new THREE.MeshStandardMaterial({color:cover.color,map:grass,roughness:1});
    // Break up the 18 m repeat at city scale with a second, oblique
    // sample. Keep fine grass grain in the pedestrian view.
    cover.sunlit.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        vec2 st=vMapUv;
        vec2 warped=st+.12*sin(st.yx*1.33)+.067*sin(st.xy*3.14);
        vec3 blades=texture2D(map,warped).rgb;
        vec3 field=texture2D(map,mat2(.29,-.19,.19,.29)*st).rgb;
        float scale=smoothstep(.002,.023,length(fwidth(st)));
        diffuseColor.rgb*=mix(blades,field,.24+.39*scale);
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
  box(-14,.52,281,420,.04,19,'#d5cbb7');
  for(const z of [273,289])box(-14,.55,z,420,.025,.35,'#82766a');
  for(let x=-215;x<195;x+=5)box(x,.545,281,.055,.01,18.9,'#ab9f89');
  // A dry fountain east of the central events space. Its water is independent of the river.
  box(35,.54,235,21,.08,33,'#729da0');
  for(let x=29;x<=41;x+=3)for(let z=223;z<=247;z+=3){
    const h=.45+.9*Math.abs(Math.sin(x+z*.33));
    box(x,.58+h/2,z,.13,h,.13,'#d4eff1');
  }
  function seat(x,z,w){
    for(const side of [-1,1]){
      box(x+side*w*.37,.79,z,.42,.52,1.15,'#aea492');
      box(x,.93,z+side*.39,w-.32,.16,.095,metal);
    }
    if(w>5)for(const dx of [-3.5,0,3.5]){
      for(const sign of [-1,1])box(x+dx,1.19,z+sign*.38,.07,.4,.08,metal);
      box(x+dx,1.4,z,.085,.075,.84,metal);
    }
    for(let i=-2;i<=2;i++)box(x,1.06,z+i*.22,w,.11,.19,wood);
  }
  for(const x of [-184,-162,-129,-103,104,130,156,174]){
    for(const z of [267,294])seat(x,z,9);
  }
  // Interpretive steel stands along the western garden, facing the walk.
  for(const z of [215,227,239,251,310,322,334,346,358]){
    box(-207,1.56,z,.21,2.1,3.4,metal);
    box(-207.13,1.65,z,.05,1.55,3,'#e1dacc');
    box(-207.17,1.74,z-.72,.04,1.09,1.18,'#806f60');
    for(let i=0;i<6;i++)box(-207.17,2.13-i*.14,z+.66,.04,.048,1.14,metal);
  }
  // Temporary market on one side of the crossing. A clear aisle separates rows.
  for(const x of [39,48,57,66,75,84,93])for(const z of [292.5,300.5]){
    roofs.push([x,4,z,3.85,2.1,3.85,x%2?'#b3573a':'#fff0c8',Math.PI/4]);
    for(const a of [-2.5,2.5])for(const b of [-2.5,2.5])
      box(x+a,1.75,z+b,.1,2.5,.1,metal);
    box(x,1.05,z,4.9,1,1.05,wood);
    for(let i=-2;i<=2;i++)box(x+i*.88,1.66,z,.78,.21,.8,['#75814b','#af4e30','#ebc166'][Math.abs(i)]);
  }
  // Communal tables beneath the canopy. No purchase required.
  for(const x of [-184,-170,152,166])for(const z of [222,236,250,316,330]){
    if(x===152 && z===330)continue;
    seat(x,z-1.26,4);
    seat(x,z+1.26,4);
    for(let j=-2;j<=2;j++)box(x,1.35,z+.22*j,4,.14,.207,wood);
    for(const a of [-1.4,1.4])box(x+a,.91,z,.2,.78,.74,metal);
  }
  // Scale figures in small groups show everyday use of the shared surfaces.
  function visitor(x,z,i,base=.54){
    const h=1.66+.15*Math.sin(i);
    const jacket=['#a64b34','#ddab54','#f3e5cc','#394455','#456d76'][i%5];
    for(const side of [-1,1])people.push([x+side*.101,base+h*.235,z+side*.072,.083,h*.245,.094,metal]);
    people.push([x,base+h*.635,z,.246,h*.246,.17,jacket,i],
      [x,base+h*.937,z,.126,.157,.127,i%2?'#815743':'#be855e']);
  }
  for(let i=0;i<36;i++){
    const x=-196+i*10.8+3*Math.sin(i*2);
    const z=281+6*Math.sin(i*8);
    visitor(x,z,i);
    if(i%3)visitor(x+1,z+.57,i+2);
  }
  for(let i=0;i<26;i++){
    visitor(37+i*2.28,296.5+.95*Math.cos(i*3),i);
    visitor(35+12*Math.sin(i*1.8),235+18*Math.cos(i*1.8),i+3);
    visitor(-76+i*6,184+6*Math.cos(i),i+1);
  }
  for(let i=0;i<18;i++){
    visitor(9*Math.sin(i*2),207+i*8,i);
    visitor(-209.5+.6*Math.sin(i),i<9?215+i*5:310+(i-9)*6,i+4);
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
    parent.add(mesh);
    return mesh;
  }
  batch(group,new THREE.BoxGeometry(),boxes);
  const slats=batch(group,new THREE.BoxGeometry(),boards);
  const plain=slats.material;
  const timber=new THREE.MeshBasicMaterial({map:surface('wood'),vertexColors:true,color:'#ffeed4'});
  timber.sunlit=new THREE.MeshStandardMaterial({map:timber.map,roughness:.68});
  batch(group,new THREE.ConeGeometry(1,1,4),roofs);
  batch(group,new THREE.IcosahedronGeometry(1,1),people);
  const plants=new THREE.Group();
  trees.add(plants);
  batch(trees,new THREE.BoxGeometry(),beds);
  const grove=plantGrove(plants,groves);
  const local=new THREE.Vector3();
  function updateTrees(camera){
    if(!group.visible || !trees.visible)return false;
    plants.worldToLocal(local.copy(camera.position));
    return grove.update(local);
  }
  function setMaterials(enabled){
    for(const {turf,plain,cover} of lawnsMesh)turf.material=enabled ? cover : plain;
    grove.setMaterials(enabled);
    slats.material=enabled ? timber : plain;
  }
  return {group,trees,updateTrees,wind:grove.wind,setMaterials};
}
