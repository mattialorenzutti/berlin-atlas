import * as THREE from 'three';

// Local LoD2 bounding centres and illustrative floor/bay spacing in metres.
// Restrict each treatment to its own cadastral record near Alexanderplatz.
const profiles=[
  [1328.15,-367.65,3.1,2.8,'#476170'],
  [1573.6,-396.55,3.7,3.2,'#394d56'],
  [1551.9,-192.55,3.5,3.6,'#354552'],
  [1287.05,-36.7,3.6,3.2,'#414e58'],
  [1664.5,-311.05,3.4,2.9,'#435560']
];

// Group vertical triangles by their two plan endpoints. Only panel continuous
// walls, keeping the common height range where the base or parapet steps.
export function facadeWalls(points,east,north,cx,cz,spacing=null){
  const profile=spacing??profiles.find(([x,z])=>Math.abs(cx-x)<.05 && Math.abs(cz-z)<.05);
  if(!profile)return [];
  const [,,floor,bay,glass]=profile;
  const groups=new Map();
  for(let i=0;i<points.length;i+=9){
    const ends=new Map();
    for(let j=i;j<i+9;j+=3){
      const x=east+points[j]/10,z=north+points[j+2]/10,y=points[j+1]/10;
      const key=x+','+z;
      if(!ends.has(key))ends.set(key,{x,z,ys:[]});
      ends.get(key).ys.push(y);
    }
    if(ends.size!==2)continue;
    const [a,b]=[...ends.values()].sort((p,q)=>p.x-q.x||p.z-q.z);
    const key=[a.x,a.z,b.x,b.z].join(',');
    if(!groups.has(key))groups.set(key,{a,b,height:0});
    const group=groups.get(key);
    const pair=a.ys.length===2?a.ys:b.ys;
    group.height+=Math.abs(pair[1]-pair[0])/2;
    if(group.a!==a){
      group.a.ys.push(...a.ys);
      group.b.ys.push(...b.ys);
    }
  }
  const walls=[];
  for(const {a,b,height} of groups.values()){
    const width=Math.hypot(b.x-a.x,b.z-a.z);
    const lowA=Math.min(...a.ys),lowB=Math.min(...b.ys);
    const highA=Math.max(...a.ys),highB=Math.max(...b.ys);
    const bottom=Math.max(lowA,lowB),top=Math.min(highA,highB);
    if(width<(spacing?3.8:7) || top-bottom<7 || Math.abs(height-(highA+highB-lowA-lowB)/2)>.01)continue;
    walls.push({a,b,width,bottom,top,floor,bay,glass,cx,cz});
  }
  const entry=walls.filter(w=>w.bottom<.2).sort((a,b)=>b.width-a.width)[0];
  if(entry)entry.entry=true;
  return walls;
}

// Panels straddle the source wall, so triangle winding cannot hide a façade.
// One draw call for the whole group, including raised sills and entry canopies.
export function facadeMesh(walls,material){
  const panels=[];
  for(const {a,b,width,bottom,top,floor,bay,glass,entry,shop} of walls){
    const rows=Math.round((top-bottom)/floor),cols=Math.max(1,Math.floor((width-.6)/bay));
    const h=(top-bottom)/rows,w=(width-.6)/cols;
    const dx=(b.x-a.x)/width,dz=(b.z-a.z)/width;
    function panel(u,y,length,height,depth,color){
      const matrix=new THREE.Matrix4().makeRotationY(-Math.atan2(dz,dx));
      matrix.scale(new THREE.Vector3(length,height,depth));
      matrix.setPosition(a.x+dx*u,y,a.z+dz*u);
      panels.push([matrix,new THREE.Color(color)]);
    }
    for(let r=shop?1:0;r<rows;r++){
      const y=bottom+r*h;
      panel(width/2,y+h-.18,width-.2,.16,.42,'#91918c');
      for(let c=0;c<cols;c++){
        const u=.3+(c+.5)*w;
        const door=entry && !r && c===Math.floor(cols/2);
        panel(u,y+h*(door ? .39 : .53),w*.81,h*(door ? .78 : .59),.18,glass);
        panel(u,y+h*(door ? .39 : .53),.09,h*(door ? .78 : .59),.26,'#858885');
        if(door)panel(u,y+h*.81,w*1.4,.18,3,'#b6b4aa');
      }
    }
  }
  const box=new THREE.BoxGeometry();
  const colors=new Float32Array(box.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3){
    const n=box.attributes.normal;
    colors.fill(.72+.24*n.getY(i/3)+.12*n.getZ(i/3),i,i+3);
  }
  box.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const mesh=new THREE.InstancedMesh(box,material,panels.length);
  panels.forEach(([matrix,color],i)=>{
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,color);
  });
  return mesh;
}
