import {bronzeMap,limestone as limestoneMap} from './architectural-finishes.js';
import {chariotFigure} from './bronze-figures.js';
import {quadriga} from './quadriga.js';
import {relief} from './plaza-light.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RUNDER_PLATZ} from './alignment.js';

// Inferred from the model photograph, constrained by the 51 m inner apron.
export const basinRadius=34;
const tau=2*Math.PI;
const waterRadius=basinRadius-4.76,waterLevel=.93;
const nozzles=Array.from({length:4},(_,i)=>{
  const angle=tau*(i+.5)/4;
  return [19*Math.sin(angle),19*Math.cos(angle)];
});
let stoneFinish,basinRipples;
export function apolloFountain(){
  const group=new T.Group(),limestone=[],bronze=[],gilt=[],spray=[],foam=[];
  group.position.z=RUNDER_PLATZ.z;
  group.name='Runder Platz · Apollo';
  function batch(name,list,color,roughness,metalness=0,map=null){
    const mat=new T.MeshBasicMaterial({color,map});
    mat.sunlit=new T.MeshStandardMaterial({color,roughness,metalness,map});
    const mesh=new T.Mesh(mergeGeometries(list),mat);
    // Thin spray should not stamp solid, flickering shadows on the basin.
    if(list===foam || list===spray)mesh.userData.noSunCast=true;
    mesh.name=name;
    group.add(mesh);
    return mat.sunlit;
  }
  function lathe(points,segments=120,x=0,z=0){
    const geometry=new T.LatheGeometry(points.map(pair=>new T.Vector2(...pair)),segments);
    const {position,uv}=geometry.attributes;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,uv.getX(i)*(segments===120?24:2),
        position.getY(i)*.62+Math.hypot(position.getX(i),position.getZ(i))*.25);
    }
    limestone.push(geometry.translate(x,0,z));
  }
  const r=basinRadius;
  const rim=[
    [r,.42],[r,.6],[r-.07,.67],[r-.94,.67],[r-1,.73],[r-1,.86],
    [r-1.06,.92],[r-1.94,.92],[r-2,.98],[r-2,1.1],[r-2.06,1.16],
    [r-2.94,1.16],[r-3,1.22],[r-3,1.43],[r-3.08,1.51],[r-4.72,1.51],
    [r-4.8,1.43],[r-4.8,1.06],[r-4.86,1.02],[r-4.8,.96],[r-4.8,.51]
  ];
  lathe(rim);
  lathe([[11,.58],[11,1.11],[10.91,1.2],[10,1.2],[10,1.62],[9.92,1.7],
    [9,1.7],[9,2.12],[8.92,2.2],[8,2.2],[8,2.61],[7.86,2.75],[0,2.75]]);
  basinRipples??=ripples();
  const water=batch('Water',[new T.CircleGeometry(waterRadius,120).rotateX(-Math.PI/2).translate(0,waterLevel,0)],
    0x73a4aa,.29,.15,basinRipples.map);
  Object.assign(water,basinRipples.detail);
  let dancer=0;
  for(const side of [-1,1])for(const angle of [-.69,0,.69]){
    const x=side*(r-4)*Math.sin(angle),z=side*(r-4)*Math.cos(angle);
    lathe([[1.61,1.35],[1.61,1.55],[1.54,1.63],[1.63,1.64],[1.63,1.78],
      [1.42,1.86],[1.23,2.59],[1.27,2.68],[1.39,2.73],[1.39,2.86],
      [1.19,2.9],[1.19,3.05],[0,3.05]],24,x,z);
    chariotFigure(bronze,gilt,x,3,z,Math.atan2(x,z),dancer++);
  }
  quadriga(bronze,gilt);
  nozzles.forEach(([x,z],j)=>{
    lathe([[1.4,.83],[1.4,1.02],[1.14,1.1],[.98,1.44],[1.06,1.48],
      [1.06,1.61],[.95,1.68],[0,1.68]],20,x,z);
    bronze.push(new T.CylinderGeometry(.64,.77,.16,16).translate(x,1.74,z));
    for(let k=0;k<9;k++){
      const angle=k*tau/9,h=18.3+1.9*Math.sin(2*angle+.43*j);
      const point=(d,y)=>new T.Vector3(x+d*Math.sin(angle),y,z+d*Math.cos(angle));
      const jet=new T.CatmullRomCurve3([point(.33,1.76),point(.37,h*.38),point(.51,h*.78),
        point(.86,h),point(1.32,h-.55)]);
      spray.push(new T.TubeGeometry(jet,17,.108,5));
      for(let i=0;i<8;i++){
        const t=(i+.5)/8,p=point(1.38+1.3*t,h-.65-7*t*t);
        foam.push(new T.SphereGeometry(.097-.047*t,5,3).scale(1,1.4+t,1).translate(...p));
      }
    }
    for(let k=0;k<12;k++){
      const dir=k*tau/12;
      const point=(d,y)=>new T.Vector3(x+d*Math.sin(dir),y,z+d*Math.cos(dir));
      const arc=new T.QuadraticBezierCurve3(point(.67,1.68),point(3.91,7.1+.55*Math.sin(3*dir+.77*j)),point(7.2,waterLevel));
      spray.push(new T.TubeGeometry(arc,12,.099,5,false));
      // Broken wakes read at walking height and avoid a stack of perfect white rings.
      const impact=point(7.16,waterLevel+.024);
      for(const [i,ring] of [.46,.84,1.23].entries()){
        foam.push(new T.TorusGeometry(ring,.066-i*.013,4,13,tau*(.57+.08*Math.sin(k+j+i)))
          .rotateZ(dir+1.71*i).rotateX(Math.PI/2).scale(1,.36,.8).translate(...impact));
      }
      foam.push(new T.SphereGeometry(.32,8,4).scale(1,.42,.85).translate(...impact));
    }
  });
  stoneFinish??=stoneMaterials();
  const stone=batch('Basin and plinths',limestone,0xded6c6,.91,0,stoneFinish.map);
  Object.assign(stone,stoneFinish.detail);
  const figures=batch('Chariot and six dancers',bronze,0x826044,.48,.4,bronzeMap());
  batch('Harness and inlays',gilt,0xc49348,.35,.56);
  const wakes=batch('Spray and impact rings',foam,0xe5f3ee,.28);
  const jets=batch('Four jet groups',spray,0xd5e8e9,.3);
  // No additional shadow passes. Submerged lamps pick out the splash
  // zones in the modern study, with a dimmer warm wash in the early one.
  water.emissiveMap=water.map;
  figures.emissiveMap=figures.map;
  stone.emissiveMap=stone.map;
  let mode,year;
  group.setLight=(setting,nextYear)=>{
    if(mode===setting && year===nextYear)return;
    mode=setting;
    year=nextYear;
    const modern=year===2026;
    const strength=setting==='night'?1:setting==='late'?.14:0;
    figures.color.setHex(modern?0x527269:0x826044);
    figures.roughness=modern?.63:.48;
    figures.metalness=modern?.27:.4;
    figures.emissive.setHex(modern?0x7b6750:0x926034).multiplyScalar(strength*.36);
    stone.emissive.setHex(0x957453).multiplyScalar(strength*(modern?.43:.22));
    for(const [mat,level] of [[jets,.76],[wakes,.58],[water,.18]]){
      mat.emissive.setHex(modern?0x98d7e2:0xf2c998).multiplyScalar(level*strength*(modern?1:.36));
    }
  };
  return group;
}

function stoneMaterials(){
  const map=limestoneMap();
  return {map,detail:relief(map,.022)};
}

// The water combines the four nozzle fields, shorter capillary waves and
// widening wakes around the lower arc impacts. UVs cover the complete basin.
function ripples(){
  const n=512,data=new Uint8ClampedArray(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(2*(i%n+.5)/n-1)*waterRadius;
    const z=(2*(Math.floor(i/n)+.5)/n-1)*waterRadius;
    const radius=Math.hypot(x,z);
    const smallWaves=Math.sin(x*6.8+Math.cos(z*5.8))+Math.cos(z*4.3+x*3.54);
    let waves=0,wake=0;
    for(const [cx,cz] of nozzles){
      const dx=x-cx,dz=z-cz,r=Math.hypot(dx,dz);
      const angle=Math.atan2(dx,dz);
      waves+=Math.sin(r*5.6+.46*smallWaves)/(1+r*.14);
      const arcImpact=Math.pow(Math.max(0,Math.cos(12*angle)),8);
      wake+=arcImpact*Math.exp(-((r-7.2)**2)*.7);
    }
    const shallow=26*Math.exp(-(((radius-waterRadius)*.61)**2));
    const t=194+7*smallWaves+14*waves+28*wake+shallow;
    data.set([t,t+7,t+10,255],i*4);
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),n,n);
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.anisotropy=4;
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  return {map,detail:relief(map,.044)};
}
