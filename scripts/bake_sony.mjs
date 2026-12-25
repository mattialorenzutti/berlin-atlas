// Run after bake_potsdamer.mjs. Input images and data in public/licenses/sony-center.txt.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {Vector3 as V,Color} from 'three';
import {photoMaterial,quad,clip} from './facade-tools.mjs';
const require=createRequire(new URL('../raw/pots-photos/bake.cjs',import.meta.url));
const sharp=require('sharp');
const {Document,NodeIO}=require('@gltf-transform/core');
const io=new NodeIO(),src=await io.read('raw/potsdamer-lod2.glb');
const towers=await io.read('public/data/potsdamer-towers.glb');
const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene('Sony Center');
doc.getRoot().setDefaultScene(scene);
scene.setExtras({origin:[389700,5818900],crs:'EPSG:25833',axes:'east, up, south in metres, local ground',
  sources:['Land Berlin LoD2 · dl-de/zero-2-0','Perituss / Wikimedia Commons · CC0','Greg Zaal / Poly Haven · CC0'],
  method:'Surveyed buildings and roof sector joints. Reconstructed cable net, fabric, glazing and paving. Repeated photo samples.'});

function solid(name,color,opacity=1){
  const m=doc.createMaterial(name).setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(.88)
    .setBaseColorFactor([...new Color(color).toArray(),opacity]);
  return opacity<1?m.setAlphaMode('BLEND'):m;
}
function sample(name){
  const tex=towers.getRoot().listTextures().find(t=>t.getName()===name);
  return solid(name,0xffffff).setBaseColorTexture(doc.createTexture(name).setImage(tex.getImage()).setMimeType(tex.getMimeType()));
}
const curtain=sample('BahnTower'),lobby=sample('BahnTower-lobby');
const photo=await sharp('raw/sony/cupola.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
if(photo.info.width!==5184)throw Error('Unexpected Forum photograph');
const material=photoMaterial(doc,sharp,'raw/sony/');
const facade=await material('Forum',photo,392,268,quad(200,2440,[987,596],[1364,735],[930,863],[1310,1003]),1.75,'BahnTower');
const cloth=await material('PTFE',photo,116,512,quad(0,0,[1133,574],[1180,678],[330,1093],[433,1215]),1.48);
// Bleached fabric transmits diffuse daylight even on its shaded side.
cloth.setEmissiveFactor([.23,.24,.245]);
const fold=solid('Fabric shade',0xc0c4cd).setEmissiveFactor([.135,.145,.155]).setBaseColorTexture(cloth.getBaseColorTexture());
const steel=solid('Truss',0x616870),wire=solid('Cables',0x424851),rim=solid('Ring',0x979fa4);
const glass=solid('Glass',0x95b5c4,.38),roof=solid('Roof',0x85878a);
const stone=solid('Paving',0xb4aea4),joint=solid('Joints',0x918e89);
const groups=new Map();
function face(points,mat,uv){
  if(points.length<3)return;
  if(!groups.has(mat))groups.set(mat,{pos:[],tex:[],idx:[],norm:[]});
  const g=groups.get(mat),start=g.pos.length/3;
  const [a,b,c]=points;
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  points.forEach((p,i)=>{
    g.pos.push(...p.toArray());g.norm.push(...n.toArray());
    if(uv)g.tex.push(...uv(p,i));
    if(i>=2)g.idx.push(start,start+i-1,start+i);
  });
}
function flush(name,extras){
  const mesh=doc.createMesh(name);
  scene.addChild(doc.createNode(name).setMesh(mesh).setExtras(extras));
  for(const [mat,g] of groups){
    const attr=(type,values)=>doc.createAccessor().setType(type).setArray(values).setBuffer(buffer);
    const prim=doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',new Float32Array(g.pos)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(g.norm)))
      .setIndices(attr('SCALAR',g.pos.length/3>=65535?new Uint32Array(g.idx):new Uint16Array(g.idx)));
    if(g.tex.length)prim.setAttribute('TEXCOORD_0',attr('VEC2',new Float32Array(g.tex)));
    mesh.addPrimitive(prim);
  }
  groups.clear();
}
const center=new V(-86.25,0,-97.7),up=new V(0,1,0);
const blocks=new Map(Object.entries({
  DEBE01YYK0002MZY:'East',DEBE01YYK0002LXT:'West',DEBE01YYK0002Kau:'South',DEBE01YYK0002Lgg:'North',
  DEBE00YYTf0000CZ:'East screen',DEBE00YYTf0000DU:'West core',DEBE00YYTf0000DG:'North core 1',DEBE00YYTf0000DI:'North core 2'
}));
const keys=[],sectors=[];
for(const node of src.getRoot().listNodes()){
  const id=node.getName(),name=blocks.get(id);
  if(!name && !id.startsWith('DEBE00YYTi'))continue;
  const prim=node.getMesh().listPrimitives()[0],verts=prim.getAttribute('POSITION'),idx=prim.getIndices();
  const min=verts.getMin([]),max=verts.getMax([]);
  const mid=k=>(Math.round(min[k]*10)+Math.round(max[k]*10))/20;
  // The CityGML coordinate at a half-decimetre rounds down in the
  // atlas tiles but up after the float32 glTF conversion.
  const east=id==='DEBE00YYTi0000C9'?-1398.3:mid(0)-1300;
  keys.push([east,mid(2)+1100,name?'wall':'roof']);
  const read=i=>new V().fromArray(verts.getElement(idx?idx.getScalar(i):i,[]));
  const count=idx?.getCount()??verts.getCount();
  if(!name){
    const points=new Map(),avg=new V();
    for(let i=0;i<count;i++){
      const p=read(i).setY(0);
      points.set(p.x+','+p.z,p);
      avg.add(p);
    }
    avg.divideScalar(count).sub(center);
    sectors.push({id,points,angle:Math.atan2(avg.z,avg.x)});
    continue;
  }
  // The roof scan is duplicated on the underlying LoD2 blocks. Trim
  // the intersecting roof spikes just below the bottom steel chord.
  const limit=name==='East screen'?44.8:42.3;
  for(let i=0;i<count;i+=3){
    const tri=[0,1,2].map(j=>{
      const p=read(i+j);
      p.y=Math.min(limit,p.y-min[1]);
      return p;
    });
    const [a,b,c]=tri,n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if(Math.abs(n.y)>.03){face(tri,roof);continue}
    const along=p=>p.x*n.z-p.z*n.x;
    const inner=(name==='South'||name==='North') && a.clone().sub(new V(-101,0,-106)).dot(n)<-8;
    face(clip(tri,6.8,false),lobby,p=>[along(p)/4,.998-.996*p.y/6.8]);
    face(clip(tri,6.8,true),inner?facade:curtain,
      p=>inner?[along(p)/10.8,(40-p.y)/7.4]:[along(p)/9.2,(40-p.y)/45]);
    // Slightly projecting spandrels continue across the faceted courtyard.
    if(inner){
      for(let y=6.8;y<41;y+=3.7){
        const slice=clip(clip(tri,y,true),y+.17,false);
        face(slice.map(p=>p.addScaledVector(n,.09)),rim);
      }
    }
  }
  flush(name,{cityGML:id});
}
if(sectors.length!==24 || keys.length!==32)throw Error('Check Sony Center record selection');
// Adjacent municipal roof wedges share an inner and an outer vertex.
// The farthest common vertex gives a surveyed point on the compression ring.
sectors.sort((a,b)=>a.angle-b.angle);
const ring=sectors.map(({points},i)=>{
  const common=[...points].filter(([key])=>sectors[(i+23)%24].points.has(key)).map(([,p])=>p);
  const p=common.sort((a,b)=>b.distanceTo(center)-a.distanceTo(center))[0];
  if(!p || p.distanceTo(center)<35)throw Error('Missing ring joint');
  return p.clone().setY(47.6);
});
function beam(a,b,r,mat=steel){
  const dir=b.clone().sub(a).normalize();
  const u=dir.clone().cross(Math.abs(dir.y)>.98?new V(1,0,0):up).normalize().multiplyScalar(r);
  const v=dir.clone().cross(u);
  const offsets=[u,v,u.clone().negate(),v.clone().negate()];
  // Crossed strips for thin stays and glazing bars.
  const count=r<.085?2:4;
  for(let i=0;i<count;i++){
    const h=offsets[i],k=offsets[(i+(count===2?2:1))%4];
    face([a.clone().add(h),b.clone().add(h),b.clone().add(k),a.clone().add(k)],mat);
  }
}
function perimeter(i){
  const j=(i+24)%24,f=Math.floor(j);
  return ring[f].clone().lerp(ring[(f+1)%24],j-f);
}
const mast=height=>center.clone().setY(height);
const hub=(i,r,y)=>perimeter(i).setY(0).sub(center).setLength(r).add(mast(y));
const heel=mast(31.6);
beam(heel,mast(47),.73);
for(let k=0;k<4;k++){
  const leg=(j,h)=>hub(j*6,.66+(h-47)*.043,h);
  for(let h=47;h<68;h+=3){
    beam(leg(k,h),leg(k,h+3),.16);
    beam(leg(k,h),leg(k+1,h+3),.085);
    beam(leg(k,h),leg(k+1,h),.09);
  }
}
for(let i=0;i<24;i++){
  const bottom=perimeter(i).setY(42.6),next=perimeter(i+1).setY(42.6);
  const peak=perimeter(i+.32),right=perimeter(i+.68);
  beam(bottom,next,.35,rim);
  beam(perimeter(i-.32),peak,.16,rim);
  beam(bottom,peak,.22);beam(peak,right,.22);beam(right,next,.22);
  beam(bottom,right,.13);beam(peak,next,.13);
  // Only land bearings over a high roof, never over the open entrances.
  if(![8,11,12,13,17,18].includes(i))beam(bottom,perimeter(i).setY(37.2),.38,rim);
  beam(heel,hub(i,2.1,33.8),.21);
  beam(hub(i,2.1,33.8),bottom,.045,wire);
  beam(hub(i,4.9,68),hub(i+1,4.9,68),.23);
  beam(hub(i,4.9,68),mast(68),.12);
  face([mast(68),hub(i,4.9,68),hub(i+1,4.9,68)],glass);
  // Two fabric panels meet at a low cable. The high cables frame a
  // continuous strip of glazing, widening to a glazed central crown.
  const point=(s,t)=>{
    const p=hub(i+s,4.9,68).lerp(perimeter(i+s),t);
    p.y-=3.1*t*(1-t)+Math.max(0,1-Math.abs(s)/.32)*5*t;
    return p;
  };
  const rows=22,start=5;
  for(let j=0;j<rows;j++){
    const t=j/rows,u=(j+1)/rows;
    for(const s of [-.32,0,.32])beam(point(s,t),point(s,u),s===0?.073:.098,wire);
    const spans=j<start?[[-.32,0],[0,.32],[.32,.68]]:[[.32,.68]];
    for(const [l,r] of spans){
      face([point(l,t),point(r,t),point(r,u),point(l,u)],glass);
      beam(point(l,t),point(r,t),.047,steel);
    }
    if(j===start)beam(point(-.32,t),point(.32,t),.055);
    if(j<start)continue;
    for(const side of [-1,1]){
      const row=(j-start)/(rows-start),end=(j-start+1)/(rows-start);
      face([point(0,t),point(side*.32,t),point(side*.32,u),point(0,u)],side===1?cloth:fold,
        (_,k)=>[k===1||k===2?.99:.01,k<2?row:end]);
      if(j%3===0)beam(point(0,t),point(side*.32,t),.023,rim);
    }
  }
}
flush('Forum canopy',{sectors:sectors.map(s=>s.id),panels:48,reconstructed:true});
// Paving follows the same eccentric plan. Keep the southeast passage open.
const paving=(i,t)=>new V(-100,.244,-106).lerp(perimeter(i).setY(.244),t);
for(let i=0;i<48;i++){
  const a=i/2,b=(i+1)/2;
  face([paving(a,0),paving(a,1),paving(b,1)],stone);
  for(const t of [.19,.205,.55,.79]){
    const strip=[paving(a,t),paving(b,t),paving(b,t+.005),paving(a,t+.005)];
    face(strip.map(p=>p.setY(.255)),joint);
  }
}
flush('Forum paving',{reconstructed:true});
await io.write('public/data/sony-center.glb',doc);
writeFileSync('src/sony-records.js',[
  '// Generated by scripts/bake_sony.mjs from the same rounded bounds as the LoD2 tiles.',
  'export const sonyRecords=new Map([',
  ...keys.map(([x,z,type])=>"  ['"+x+','+z+"','"+type+"'],"),
  ']);',''
].join('\n'));
