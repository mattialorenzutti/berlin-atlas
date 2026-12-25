import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HALL,AXIS_ANGLE} from './alignment.js';

// Dülffer describes the 1939 eagle and globe. This is a schematic finial,
// with estimated dimensions, separate from the 289 m architectural envelope.
export function lanternFinial(){
  const parts=[];
  function add(g){
    const geo=g.index?g.toNonIndexed():g;
    geo.deleteAttribute('uv');
    parts.push(geo);
  }
  function oval(x,y,z,a,b,c){
    add(new THREE.SphereGeometry(1,32,20).scale(a,b,c).translate(x,y,z));
  }
  function relief(points,z,depth){
    const outline=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
    add(new THREE.ExtrudeGeometry(outline,{depth,bevelSize:.06,bevelThickness:.06,bevelSegments:2}).translate(0,0,z));
  }
  add(new THREE.CylinderGeometry(2.1,3.6,1.2,40).translate(0,.6,0));
  oval(0,5,0,4.25,4.25,4.25);
  for(let i=0;i<6;i++)add(new THREE.TorusGeometry(4.25,.04,6,64).rotateY(i*Math.PI/6).translate(0,5,0));
  for(const h of [-2,0,2])add(new THREE.TorusGeometry(Math.sqrt(4.25**2-h*h),.045,6,64).rotateX(Math.PI/2).translate(0,5+h,0));
  for(const s of [-1,1]){
    const wing=(pts,z,d)=>relief(pts.map(([x,y])=>[x*s,y]),z,d);
    wing([[0,12],[2,15.6],[5,16],[14,16],[12,14],[5,12],[1,11]],-.55,1.1);
    for(let i=0;i<8;i++){
      const x=1.6+i*1.35;
      wing([[x,14.4],[x+1.5,14.4],[x+3.9,10.1+i*.69],[x+2.5,9.9+i*.69]],-.65,1.32);
    }
    oval(s*.97,10.1,0,.47,1.52,.58);
    oval(s*1.1,9.03,.32,.73,.35,.87);
  }
  oval(0,13,0,1.87,3.18,1.32);
  oval(-.49,16.1,0,1.21,1.38,1.05);
  relief([[-1,17.15],[-2.48,16.85],[-2.9,16.08],[-2.28,16.25],[-1,15.95]],-.48,.96);
  const bronze=new THREE.MeshBasicMaterial({color:0x725742});
  bronze.sunlit=new THREE.MeshStandardMaterial({color:0x886949,metalness:.64,roughness:.49});
  const mesh=new THREE.Mesh(mergeGeometries(parts),bronze);
  mesh.position.set(HALL.x,289,HALL.z);
  mesh.rotation.y=AXIS_ANGLE;
  mesh.name='1939 proposal · lantern finial';
  mesh.visible=false;
  return mesh;
}
