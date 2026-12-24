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
  const boxes=[],trunks=[],leaves=[],roofs=[],people=[];
  const stone='#d9cbb0',wood='#b47644',metal='#364545';
  const box=(...args)=>boxes.push(args);
  // Low limestone edges with flush gaps across the pedestrian routes.
  for(const [i,points] of lawns.entries()){
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    const turf=new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({color:i%2?'#92ac66':'#849f61'}));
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
    box(x,.77,z,w,.5,1.15,'#aea492');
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
    box(x,1.35,z,4,.14,1.1,wood);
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
  // Timber seating over parts of the six massing steps. Clear approaches between islands.
  for(const x of [-66,-36,36,66])for(let i=0;i<5;i++){
    for(let j=0;j<2;j++){
      const h=i+.5+j*.5;
      box(x,.55+h/2,178.5-2*i-j,18,h,.99,wood);
      box(x,h+.59,178.5-2*i-j,18,.14,1,stone);
    }
  }
  // The hall becomes a public foyer behind the original order.
  for(let i=-4;i<=4;i++){
    const x=i*16;
    box(x,16,159.16,8.96,19.9,.08,'#41616b');
    for(let k=-2;k<=2;k++)box(x+k*2,16,159.26,.095,20,.16,metal);
    for(let y=10;y<=26;y+=4)box(x,y,159.26,9,.13,.17,metal);
    for(const s of [-1,1])box(x+2*s,8,159.32,3.75,3.85,.13,'#a0babe');
  }
  for(const [i,[x,z]] of groves.entries()){
    const h=7+Math.sin(i*17)*1.4;
    trunks.push([x,.55+h/2,z,.28,h,.28,'#665340']);
    for(let j=0;j<5;j++){
      const angle=j*1.57+i;
      const offset=j===4?0:2.05;
      const r=2.9+.53*Math.cos(i*3+j);
      leaves.push([x+Math.cos(angle)*offset,h+(j===4?3.1:1),z+Math.sin(angle)*offset,
        r,r*1.24,r,['#577745','#779349','#608651','#849e58'][(i+j)%4],angle]);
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
  }
  batch(group,new THREE.BoxGeometry(),boxes);
  batch(group,new THREE.ConeGeometry(1,1,4),roofs);
  batch(group,new THREE.IcosahedronGeometry(1,1),people);
  batch(trees,new THREE.CylinderGeometry(.76,1,1,8),trunks);
  batch(trees,new THREE.IcosahedronGeometry(1,1),leaves);
  return {group,trees};
}
