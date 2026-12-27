import {aggregate} from './road-finish.js';
import {relief} from './plaza-light.js';
import {stations,bins,plates} from './berlin-furniture.js';
import * as THREE from 'three';

// Seamless deterministic swatches. One repeat per slab, plank or metal panel.
export function surface(kind){
  const asphalt=kind==='asphalt',n=asphalt?512:128;
  const pixels=asphalt?aggregate(n):new Uint8Array(n*n*4);
  let seed=47;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const wave=x=>Math.sin(2*Math.PI*x);
  const sample={
    stone:(u,v,g)=>225+g*34+7*wave(u+wave(v))+5*wave(3*v+2*u)+5*wave(9*u+wave(7*v)),
    metal:(u,v,g)=>221+g*13+14*wave(2*u)+6*wave(43*v),
    wood:(u,v,g)=>218+12*g+20*wave(8*u+wave(v)*.45)+9*wave(29*u+wave(v)),
    glass:(u,v)=>210+25*wave(u+v)+12*wave(2*u+v)
  }[kind];
  if(!asphalt)for(let i=0;i<n*n;i++){
    const value=sample(i%n/n,Math.floor(i/n)/n,noise());
    pixels.fill(Math.min(255,Math.round(value)),4*i,4*i+3);
    pixels[4*i+3]=255;
  }
  return repeatMap(pixels,n);
}

function repeatMap(pixels,n){
  const texture=new THREE.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=4;
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  return texture;
}

let finish;
export function roadFinish(){
  if(!finish){
    const map=surface('asphalt');
    map.repeat.set(1/16,1/16);
    finish=new THREE.MeshBasicMaterial({map,color:0x808084});
    // Leave headroom for the reflected sky so lane paint stays legible.
    finish.sunlit=new THREE.MeshStandardMaterial({
      color:0x737376,map,metalness:0,roughness:.93,...relief(map,.033)
    });
    finish.sunlit.userData.asphalt=true;
  }
  return finish;
}

// A four metre repeat with 1 × 0.5 m slabs. Shift the stone grain for each
// cut, with a narrow recessed joint and a lighter arris on either side.
function sidewalkMaps(grain){
  const n=512,pixels=new Uint8Array(n*n*4);
  const {width,data}=grain.image;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const row=y>>6,u=(x+64*(row%2))%n;
    const id=4*row+(u>>7);
    const i=(x+43*id)%width,j=(y+17*id)%width;
    const edge=Math.min(u%128,127-u%128,y%64,63-y%64);
    const joint=edge===0?-70:edge===1?-16:edge===2?6:0;
    const tone=data[(j*width+i)*4]+(id*23%15)-7+joint;
    const k=4*(y*n+x);
    pixels.fill(Math.min(tone,255),k,k+3);
    pixels[k+3]=255;
  }
  const map=repeatMap(pixels,n);
  map.repeat.set(.25,.25);
  return {map,...relief(map,.049,{roughness:false})};
}

let slabs;
export function sidewalkFinish(color,flatMap){
  slabs??=sidewalkMaps(flatMap);
  const basic=new THREE.MeshBasicMaterial({color,map:flatMap});
  basic.sunlit=new THREE.MeshLambertMaterial({color,...slabs});
  return basic;
}

// Each batch reuses a single unit cube with baked face shading.
function batch(parent,model,kind,items){
  const cube=new THREE.BoxGeometry();
  if(kind==='wood'){
    // Run the grain along the long axis of each slat on both exposed faces.
    const {uv,position,normal}=cube.attributes;
    for(let i=0;i<uv.count;i++)uv.setXY(i,
      (normal.getY(i) ? position.getX(i) : position.getY(i))+.5,position.getZ(i)+.5);
  }
  const tones=[];
  for(const level of [.77,.58,1,.38,.88,.64])
    for(let i=0;i<12;i++)tones.push(level);
  cube.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
  const finish=new THREE.MeshBasicMaterial({vertexColors:true,map:surface(kind)});
  if(kind==='glass')Object.assign(finish,{transparent:true,opacity:.38,depthWrite:false});
  const mesh=new THREE.InstancedMesh(cube,finish,items.length);
  mesh.userData.lampCaster=kind==='metal' || kind==='wood';
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  items.forEach(([x,y,z,w,h,d,tint],i)=>{
    if(kind==='wood' && w>d)matrix.makeRotationY(Math.PI/2).scale(new THREE.Vector3(d,h,w));
    else matrix.makeScale(w,h,d);
    mesh.setMatrixAt(i,matrix.setPosition(x,y,z));
    mesh.setColorAt(i,color.set(tint));
  });
  parent.add(mesh);
  const colors=mesh.instanceColor;
  return textured=>{
    mesh.material=textured ? finish : model;
    mesh.instanceColor=textured ? colors : null;
  };
}

// Soft contact under the street furniture, independent of scene lighting.
export function contact(parent,patches){
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const dx=(i%64-31.5)/32,dz=(Math.floor(i/64)-31.5)/32;
    pixels[4*i+3]=Math.round(105*Math.max(0,1-dx**4-dz**4)**2);
  }
  const map=new THREE.DataTexture(pixels,64,64);
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry().rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),patches.length);
  const matrix=new THREE.Matrix4();
  patches.forEach(([x,z,w,d],i)=>mesh.setMatrixAt(i,matrix.makeScale(w,1,d).setPosition(x,.652,z)));
  parent.add(mesh);
  mesh.raycast=()=>{};
  return enabled=>mesh.visible=enabled;
}

export function contemporary(parent,model){
  const metal=[],wood=[],glass=[],stone=[];
  const shadows=[[-34.65,451,1.48,.7],[-34.54,445,2.75,5.3],
    ...bins.map(([x,z])=>[x,z,.68,.68]),...plates.map(([x,z])=>[x,z,.32,.32])];
  const iron='#344149',steel='#9aa9ac',oak='#c08049',light='#f9ffff';
  // Route furniture follows the outer edge. Local +X points out of the walk.
  function station(x,z,turn=false,rackStart=3){
    shadows.push(turn ? [x,z,3.1,1.25] : [x,z,1.25,3.1]);
    const place=(list,u,y,v,w,h,d,color)=>list.push(turn
      ? [x+v,y,z-u,d,h,w,color] : [x+u,y,z+v,w,h,d,color]);
    for(const v of [-.83,.83]){
      place(metal,0,.87,v,.49,.44,.09,iron);
      place(metal,.24,1.33,v,.065,.59,.07,iron);
    }
    for(let i=0;i<5;i++)place(wood,-.22+i*.11,1.12,0,.095,.065,2.25,oak);
    for(let i=0;i<3;i++)place(wood,.206,1.31+i*.115,0,.06,.099,2.25,oak);
    for(let i=0;i<4;i++){
      const v=rackStart+i*.92;
      for(const u of [-.41,.41])place(metal,u,1.06,v,.055,.82,.055,steel);
      place(metal,0,1.47,v,.875,.055,.055,steel);
    }
  }
  for(const args of stations)station(...args);
  // Glazed waiting shelter with a shallow metal canopy.
  for(const z of [443,445,447]){
    metal.push([-33.65,1.95,z,.1,2.6,.1,iron]);
    if(z<447)glass.push([-33.65,1.95,z+1,.035,2.45,1.9,'#80c5d8']);
  }
  metal.push([-34.54,3.28,445,2.2,.16,4.5,iron],[-34.54,3.19,445,1.8,.03,4.3,light]);
  for(const z of [443,447])glass.push([-34.45,1.95,z,1.52,2.45,.04,'#80c5d8']);
  for(const z of [444,446])metal.push([-34.2,.87,z,.42,.44,.09,iron]);
  for(let i=0;i<4;i++)wood.push([-34.38+i*.12,1.12,445,.106,.07,2.8,oak]);
  // Ribbed inset strips and contrasting decision squares at the turns.
  const route=[[-37,473],[-37,395],[-228,395],[-228,282],[-254,282]];
  route.forEach(([x,z],i)=>{
    stone.push([x,.66,z,.66,.02,.66,'#ffce59']);
    if(!i)return;
    const [a,b]=route[i-1],dx=Math.abs(x-a),dz=Math.abs(z-b);
    const w=dx ? dx-.66 : .36,d=dz ? dz-.66 : .36;
    stone.push([(x+a)/2,.656,(z+b)/2,w,.012,d,'#626158']);
    for(let j=-2;j<=2;j++)stone.push([(x+a)/2+(dz?j*.069:0),.666,(z+b)/2+(dx?j*.069:0),
      dx?w:.038,.008,dz?d:.038,'#ffe1a0']);
  });
  const finishes=[contact(parent,shadows),batch(parent,model,'metal',metal),batch(parent,model,'wood',wood),
    batch(parent,model,'stone',stone),batch(parent,model,'glass',glass)];
  return enabled=>finishes.forEach(set=>set(enabled));
}
