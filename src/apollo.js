import {bronzeMap} from './architectural-finishes.js';
import {chariotFigure} from './bronze-figures.js';
import {quadriga} from './quadriga.js';
import {relief} from './plaza-light.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RUNDER_PLATZ} from './alignment.js';

// Inferred from the model photograph, constrained by the 51 m inner apron.
export const basinRadius=34;
const tau=2*Math.PI;
export function apolloFountain(){
  const group=new T.Group(),limestone=[],bronze=[],gilt=[],spray=[],foam=[];
  group.position.z=RUNDER_PLATZ.z;
  group.name='Runder Platz · Apollo';
  function batch(name,list,color,roughness,metalness=0,map=null){
    const mat=new T.MeshBasicMaterial({color,map});
    mat.sunlit=new T.MeshStandardMaterial({color,roughness,metalness,map});
    const mesh=new T.Mesh(mergeGeometries(list),mat);
    mesh.name=name;
    group.add(mesh);
    return mat.sunlit;
  }
  function lathe(points){
    limestone.push(new T.LatheGeometry(points.map(pair=>new T.Vector2(...pair)),120));
  }
  const r=basinRadius;
  lathe([[r,.42],[r,.65],[r-1,.65],[r-1,.89],[r-2,.89],[r-2,1.13],[r-3,1.13],
    [r-3,1.51],[r-4.8,1.51],[r-4.8,.51]]);
  lathe([[11,.58],[11,1.2],[10,1.2],[10,1.7],[9,1.7],[9,2.2],[8,2.2],[8,2.75],[0,2.75]]);
  const water=batch('Water',[new T.CircleGeometry(r-4.76,120).rotateX(-Math.PI/2).translate(0,.93,0)],
    0x60939a,.19,.19,rippleField());
  const detail=relief(water.map,.054);
  water.normalMap=detail.normalMap;
  water.normalScale=detail.normalScale;
  let dancer=0;
  for(const side of [-1,1])for(const angle of [-.69,0,.69]){
    const x=side*(r-4)*Math.sin(angle),z=side*(r-4)*Math.cos(angle);
    limestone.push(new T.CylinderGeometry(1.25,1.56,1.7,16).translate(x,2,z));
    for(const [height,radius] of [[1.71,1.63],[2.81,1.39],[2.96,1.19]]){
      limestone.push(new T.CylinderGeometry(radius,radius,.18,20).translate(x,height,z));
    }
    chariotFigure(bronze,gilt,x,3,z,Math.atan2(x,z),dancer++);
  }
  quadriga(bronze,gilt);
  for(let j=0;j<4;j++){
    const a=tau*(j+.5)/4,x=19*Math.sin(a),z=19*Math.cos(a);
    limestone.push(new T.CylinderGeometry(.9,1.4,.85,16).translate(x,1.25,z));
    for(let k=0;k<9;k++){
      const angle=k*tau/9,h=18.3+1.9*Math.sin(2*angle+.43*j);
      const point=(d,y)=>new T.Vector3(x+d*Math.sin(angle),y,z+d*Math.cos(angle));
      const jet=new T.CatmullRomCurve3([point(.31,1.34),point(.21,h*.37),point(.33,h*.81),
        point(.52,h),point(.93,h-.82)]);
      spray.push(new T.TubeGeometry(jet,17,.108,5));
      for(let i=0;i<8;i++){
        const t=(i+.5)/8,p=point(1+1.23*t,h-.86-7*t*t);
        foam.push(new T.SphereGeometry(.097-.047*t,5,3).scale(1,1.4+t,1).translate(...p));
      }
    }
    for(let k=0;k<12;k++){
      const dir=k*tau/12;
      const point=(d,y)=>new T.Vector3(x+d*Math.sin(dir),y,z+d*Math.cos(dir));
      const arc=new T.QuadraticBezierCurve3(point(0,1.64),point(3.6,8),point(7.2,.91));
      spray.push(new T.TubeGeometry(arc,12,.099,5,false));
      const impact=point(7.13,.98);
      for(const ring of [.43,.79,1.29]){
        foam.push(new T.TorusGeometry(ring,.043,4,16).rotateX(Math.PI/2).translate(...impact));
      }
      foam.push(new T.SphereGeometry(.39,8,4).scale(1,.47,1).translate(...impact));
    }
  }
  batch('Basin and plinths',limestone,0xd2c8b6,.89);
  batch('Chariot and six dancers',bronze,0x826044,.48,.4,bronzeMap());
  batch('Harness and inlays',gilt,0xc49348,.35,.56);
  batch('Spray and impact rings',foam,0xe5f3ee,.28);
  batch('Four jet groups',spray,0xd5e8e9,.3);
  return group;
}

// At the scale of the whole basin the four nozzle clusters produce
// overlapping capillary ripples. CircleGeometry maps the full disc to [0,1]².
function rippleField(){
  const n=512,data=new Uint8ClampedArray(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n/n-.5)*58.48,z=(Math.floor(i/n)/n-.5)*58.48;
    const r=Math.hypot(Math.abs(x)-19/Math.SQRT2,Math.abs(z)-19/Math.SQRT2);
    const wave=Math.sin(x*7+Math.cos(z*6))+Math.cos(z*4.3+x*3.54);
    const t=207+9*wave+18*Math.sin(r*5+.52*wave)+24*Math.exp(-((r-7.12)**2));
    data.set([t,t+6,t+9,255],i*4);
  }
  const tex=new T.DataTexture(new Uint8Array(data.buffer),n,n);
  tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.colorSpace=T.SRGBColorSpace;
  tex.needsUpdate=true;
  return tex;
}
