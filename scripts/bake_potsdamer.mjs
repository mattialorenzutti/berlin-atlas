import {photoMaterial,quad,clip} from './facade-tools.mjs';
// Run after export_potsdamer.py. Sources and build steps in docs/south-approach.md.
import {createRequire} from 'node:module';
import {Vector3} from 'three';
const require=createRequire(new URL('../raw/pots-photos/bake.cjs',import.meta.url));
const sharp=require('sharp');
const {Document,NodeIO}=require('@gltf-transform/core');
const io=new NodeIO(),src=await io.read('raw/potsdamer-lod2.glb');
const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene('Potsdamer Platz');
doc.getRoot().setDefaultScene(scene);
scene.setExtras({origin:[389700,5818900],crs:'EPSG:25833',axes:'east, up, south in metres, local ground',
  sources:['Berlin LoD2 · dl-de/zero-2-0','Greg Zaal / Poly Haven · CC0','Gravitatas / Wikimedia Commons · CC0'],
  method:'Rectified facade photos with muted tones and reduced glass reflections. Repeated bays in hidden sections. Illustrative ground floors.'});
const root='raw/pots-photos/';
const pano=await sharp(root+'pano.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
const photo=await sharp(root+'towers.jpg').removeAlpha().raw().toBuffer({resolveWithObject:true});
if(photo.info.width!==5184||pano.info.width!==8192)throw Error('Check source photo revision');

const material=photoMaterial(doc,sharp,root);
const brick=await material('Kollhoff',photo,352,576,quad(1820,820,[236,239],[575,305],[220,893],[563,940]),1.56);
const cornice=await material('Kollhoff-crown',photo,336,186,quad(1820,820,[242,51],[579,121],[237,239],[575,305]),1.48);
const terra=await material('Piano-ceramic',photo,164,196,quad(2350,1220,[659,296],[822,291],[657,507],[820,501]),1.1);
const clay=await material('Piano-spandrel',photo,144,236,quad(2350,1220,[450,62],[597,55],[446,265],[594,259]));
// For a vertical wall, interpolate rays in the horizontal plane using the
// distance implied by the elevation of each end of the common roof edge.
function panorama(left,right,bottom){
  const r=4096/Math.PI;
  function ray([x,y]){
    const d=Math.tan(y/r);
    return [Math.cos(x/r)*d,Math.sin(x/r)*d];
  }
  const [a,b]=ray(left),[c,d]=ray(right);
  return (u,v)=>{
    const x=a*(1-u)+c*u,z=b*(1-u)+d*u;
    return [Math.atan2(z,x)*r,2048-Math.atan2(1-v*(1-bottom),Math.hypot(x,z))*r];
  };
}
const screen=await material('Piano-glass',pano,592,1024,panorama([3450,887],[3975,1196],.13),1.08);
// Horizontal rails on the curved glass elevation of the BahnTower.
const rails=[24,56,91,128,169,214,263,316,375,438,508,584,665];
const curtain=await material('BahnTower',pano,216,624,(u,v)=>{
  const i=Math.floor(v*12),t=v*12-i;
  const x=88-4*v+u*(216+2*v);
  return [5980+x,680+rails[i]*(1-t)+rails[i+1]*t+(12+2*v)*((x-265)/175)**2];
},1.15);
const roof=doc.createMaterial('Roof').setDoubleSided(true).setBaseColorFactor([.22,.23,.24,1]);
const arcade=await material('Kollhoff-portico',pano,118,320,quad(4170,1740,[291,38],[394,68],[291,370],[394,365]),1.57);
const lobby=await material('BahnTower-lobby',pano,96,176,quad(5600,1740,[384,220],[470,219],[384,362],[470,363]),1.5);
const base=await material('Piano-lobby',pano,105,92,quad(3430,1740,[562,219],[660,232],[562,320],[660,316]),1.75);
const ids={DEBE01YYK0002KM6:'Kollhoff-Tower',DEBE01YYK0002KPB:'Alte Potsdamer Straße 1',DEBE01YYK0002KhX:'BahnTower'};
for(const model of src.getRoot().listNodes()){
  const id=model.getName(),name=ids[id];
  if(!name)continue;
  const mesh=doc.createMesh(name);
  const node=doc.createNode(name).setMesh(mesh).setExtras({cityGML:id});
  scene.addChild(node);
  const groups=new Map();
  function add(points,mat,uv=()=>[0,0]){
    if(points.length<3)return;
    if(!groups.has(mat))groups.set(mat,{pos:[],tex:[],normal:[]});
    const group=groups.get(mat);
    for(let j=2;j<points.length;j++){
      const a=points[0],b=points[j-1],c=points[j];
      const n=b.clone().sub(a).cross(c.clone().sub(a));
      if(n.lengthSq()<1e-10)continue;
      n.normalize();
      for(const p of [a,b,c]){
        group.pos.push(p.x,p.y,p.z);group.tex.push(...uv(p));group.normal.push(...n.toArray());
      }
    }
  }
  const input=model.getMesh().listPrimitives()[0],verts=input.getAttribute('POSITION'),index=input.getIndices();
  const ground=verts.getMin([])[1];
  for(let i=0;i<(index?.getCount()??verts.getCount());i+=3){
    const tri=[0,1,2].map(j=>{
      const p=new Vector3().fromArray(verts.getElement(index?index.getScalar(i+j):i+j,[]));
      p.y-=ground;
      return p;
    });
    const [a,b,c]=tri,n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if(Math.abs(n.y)>.03){add(tri,roof);continue}
    const along=p=>p.x*n.z-p.z*n.x;
    const curve=p=>37*Math.atan2(p.x-18,p.z+92);
    const isBahn=name==='BahnTower',isKollhoff=name==='Kollhoff-Tower';
    // Preserve the existing shop soffit height on Alte Potsdamer Straße.
    const shops=!isBahn && Math.abs(n.x*.813-n.z*.583)<.075;
    const sill=shops?3.72:isBahn?8.7:7.45;
    const wall=clip(tri,sill,true);
    const curved=isBahn && tri.some(p=>p.z> -67);
    add(clip(tri,sill,false),isKollhoff?arcade:isBahn?lobby:base,
      p=>[(curved?curve(p):along(p))/(isKollhoff?3.3:4),.998-.996*p.y/sill]);
    if(name==='Kollhoff-Tower'){
      add(clip(wall,87.8,false),brick,p=>[along(p)/13.7,(87.8-p.y)/25.45]);
      add(clip(wall,87.8,true),cornice,p=>[along(p)/13.7,Math.max(.01,(95.45-p.y)/7.7)]);
    }else if(name==='BahnTower'){
      add(wall,curtain,p=>[(curved?curve(p):along(p))/9.2,(94-p.y)/45]);
    }else{
      // Two converging street elevations. The east photo supplies the
      // opposite glass face as well. Short returns use the ceramic samples.
      const east=tri.every(p=>Math.abs((p.x-78.025)*.941+(p.z-5.794)*.337)<.22);
      const west=tri.every(p=>Math.abs((p.x-78.025)*.583+(p.z-5.794)*.813)<.22);
      if(east||west){
        const length=east?36.8:46.2;
        add(wall,screen,p=>{
          const d=Math.hypot(p.x-78.025,p.z-5.794)/length;
          return [east?d:1-d,(69.56-p.y)/66];
        });
      }else if(Math.abs(n.x)>.86 && a.x>44){
        add(wall,clay,p=>[along(p)/5,(74-p.y)/8]);
      }else add(wall,terra,p=>[along(p)/5.9,(74-p.y)/7.15]);
    }
  }
  for(const [mat,g] of groups){
    const attr=(type,values)=>doc.createAccessor().setType(type).setArray(new Float32Array(values)).setBuffer(buffer);
    mesh.addPrimitive(doc.createPrimitive().setMaterial(mat)
      .setAttribute('POSITION',attr('VEC3',g.pos)).setAttribute('NORMAL',attr('VEC3',g.normal))
      .setAttribute('TEXCOORD_0',attr('VEC2',g.tex)));
    console.log(name,mat.getName(),g.pos.length/9);
  }
}
if(scene.listChildren().length!==3)throw Error('Tower selection changed');
await io.write('public/data/potsdamer-towers.glb',doc);
