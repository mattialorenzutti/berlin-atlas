import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {avenueLights} from './tiergarten-plan.js';
import {glows} from './forecourt.js';

// Interpretive street furniture. The two eras share positions and clearances.
export function parkLighting(parent,modern){
  const group=new T.Group(),parts=[],bulbs=[];
  const top=modern?7.1:8.4;
  group.name='Tiergarten · '+(modern?'2026':'1942');
  parent.add(group);
  function post(x,z,y,h,r,R=r){
    parts.push(new T.CylinderGeometry(r,R,h,10).translate(x,y,z));
  }
  for(const [x,z,dx,dz] of avenueLights){
    post(x,z,.74,.6,.28,.42);
    post(x,z,(top+1)/2,top-1,.095,.175);
    if(modern){
      parts.push(new T.BoxGeometry(dx?2.4:.22,.15,dz?2.4:.22).translate(x-dx,top,z-dz));
      post(x-dx*2,z-dz*2,top-.14,.16,.37);
      bulbs.push([x-dx*2,z-dz*2,top-.38,16,.36]);
    }else{
      post(x,z,top-.21,.45,.26,.16);
      post(x,z,top+.25,.22,.53,.32);
      post(x,z,top+1.37,.29,.2,.63);
      post(x,z,top+1.6,.25,.04,.15);
      bulbs.push([x,z,top+.79,19,.42]);
    }
  }
  group.add(new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({color:modern?0x475255:0x383936})));
  const panes=bulbs.map(([x,z,y])=>new T.CylinderGeometry(modern?.24:.42,modern?.24:.42,modern?.34:.86,12).translate(x,y,z));
  const daytime=new T.MeshBasicMaterial({color:0xe7dcc0});
  const luminous=new T.MeshBasicMaterial({color:0xffdda6,toneMapped:false});
  luminous.sunlit=new T.MeshStandardMaterial({color:0xffdda6,emissive:0xffdda6,emissiveIntensity:3});
  const glass=new T.Mesh(mergeGeometries(panes),daytime);
  group.add(glass);
  const light=glows(group,bulbs,.48,false);
  // Light pools and halos are overlays, never walking surfaces.
  light.traverse(o=>{if(o.isMesh)o.raycast=()=>{};});
  return {group,setLight(setting){
    glass.material=setting==='night'||setting==='late'?luminous:daytime;
    light.setLight(setting==='night',setting==='late');
  }};
}
