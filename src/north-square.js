import * as T from 'three';
import {glows} from './forecourt.js';
import {northStation} from './north-plan.js';

const step=(2.4-.375)/12;
const lamps=[-185,-145,-105,-65,-28,28,65,105,145,185];
const shelters=[-134,-68,68,134];
export function stationFloor(x,z,modern){
  const u=Math.abs(x);
  if(z> -1256 || z< -1610 || u>464)return null;
  if(u<16 && z<=-1280 && z>=-1294)
    return .375+step*Math.min(12,1+Math.floor((-1280-z)*2));
  if(modern && u>=16 && u<=21 && z>=-1294)
    return .375+Math.min(1,(-1256-z)/32)*2.025;
  if(u<=311.5 && z>=-1310)return .375;
  return Math.abs(u-347)<9.5?.235:.16;
}
export function stationBarriers(modern){
  const rects=[northStation,{x:0,z:-1301.75,w:32,d:16.5}];
  for(const x of [-8.05,-2.52,2.52,8.05])rects.push({x,z:-1290.28,w:.91,d:1.44});
  for(const x of lamps)rects.push({x,z:-1263,w:.65,d:.65});
  if(modern)for(const x of shelters){
    rects.push({x,z:-1281,w:18,d:1.2});
    for(const k of [-1,1])rects.push({x:x+11*k,z:-1282,w:.42,d:.42});
  }
  return rects;
}
export function stationSquare(parent){
  const historic=new T.Group(),current=new T.Group();
  parent.add(historic,current);
  const stone=0xc7bfae,metal=0x384546;
  const groups=new Map();
  function box(group,x,y,z,w,h,d,color,angle=0){
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push([x,y,z,w,h,d,color,angle]);
  }
  box(parent,0,.28,-1298,623,.19,24,0xaba797);
  for(let i=1;i<=12;i++){
    const h=.375+i*step;
    box(parent,0,h/2,-1279.75-i*.5,32,h,.5,stone);
  }
  box(parent,0,1.2,-1290,32,2.4,8,stone);
  for(const side of [-1,1]){
    box(current,side*18.5,1.338,-1272,5,.1,Math.hypot(32,2.025),stone,Math.atan2(2.025,32));
    box(current,side*18.5,1.2,-1291,5,2.4,6,stone);
    for(const x of [16.1,20.9]){
      box(current,side*x,2.4,-1272,.085,.085,32,metal,Math.atan2(2.025,32));
      for(let i=0;i<=16;i++)box(current,side*x,.88+i*2.025/16,-1256-2*i,.07,1.04,.07,metal);
    }
    for(let i=0;i<18;i++)box(parent,side*(25+i*10),.389,-1283,.15,.022,52,0x897f71);
    for(const z of [-1259,-1298])box(parent,side*110,.398,z,171,.03,.32,stone);
  }
  for(const x of lamps){
    box(parent,x,4.4,-1263,.24,8,.24,metal);
    box(parent,x,1.1,-1263,.65,1.46,.65,metal);
    box(historic,x,8.19,-1263,1.24,.25,1.24,metal);
    box(historic,x,9.42,-1263,1.36,.29,1.36,metal);
    box(current,x,9.39,-1263,.92,.15,2.6,metal);
  }
  for(const x of shelters){
    for(const sign of [-1,1])box(current,x+11*sign,2.69,-1282,.42,4.64,.42,metal);
    box(current,x,5,-1282,28,.28,8,metal);
    for(let j=-8;j<=8;j++)box(current,x+j*1.56,5.19,-1282,1.46,.1,7.7,0x49696e);
    box(current,x,.65,-1281,18,.56,1.2,0x93683e);
    box(current,x,1.27,-1281.54,18,.68,.16,0xa5794a);
  }
  for(const [group,parts] of groups){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),parts.length);
    mesh.name='Nordbahnhof · forecourt';
    parts.forEach(([x,y,z,w,h,d,color,a],i)=>{
      mesh.setMatrixAt(i,new T.Matrix4().makeRotationX(a).scale(new T.Vector3(w,h,d)).setPosition(x,y,z));
      mesh.setColorAt(i,new T.Color(color));
    });
    group.add(mesh);
  }
  const lights=glows(parent,lamps.map(x=>[x,-1263,8.8,22,.65]),.375);
  return (modern,light)=>{
    historic.visible=!modern;current.visible=modern;
    lights.setLight(light==='night',light==='late');
  };
}
