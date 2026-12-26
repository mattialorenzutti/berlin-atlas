import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {stoneUV,limestone} from './architectural-finishes.js';
import {entrance} from './square.js';

// Historical entrance, local to the hall. The reconstruction in the reference
// shows five closed spans. Swing the middle and pedestrian leaves out to preserve through access.
const z=405;
const piers=[-entrance+1,-29,-13,13,29,entrance-1];
export const gateBarriers=piers.map(x=>({x,z,w:2.1,d:2.1}));
for(const side of [-1,1]){
  gateBarriers.push({x:side*21,z,w:16,d:.22},{x:side*12,z:z+6,w:.32,d:12});
  for(const u of [30,42])gateBarriers.push({x:side*u,z:z+3,w:.32,d:6});
}

export function plazaGate(){
  const stone=[],metal=[];
  for(const x of piers){
    for(const [y,h,w] of [[.95,1,2.1],[4,5.1,1.67],[6.62,.32,1.92],[6.98,.44,2.12],[7.32,.26,1.61]]){
      stone.push(new THREE.BoxGeometry(w,h,w).translate(x,y,z));
    }
    metal.push(new THREE.CylinderGeometry(.14,.62,.52,4).rotateY(Math.PI/4).translate(x,7.71,z));
    metal.push(new THREE.SphereGeometry(.18,10,6).translate(x,8.08,z));
    for(const side of [-1,1]){
      stone.push(new THREE.BoxGeometry(1.18,3.42,.15).translate(x,4.18,z+side*.825));
      stone.push(new THREE.BoxGeometry(.91,3.13,.12).translate(x,4.18,z+side*.908));
    }
  }
  function span(x,angle,length,leaves){
    const n=2*Math.round(length/1.02);
    const top=u=>5.66+.8*(leaves===1?(1-u)**2:(2*u-1)**2);
    const place=(g,u,y)=>metal.push(g.translate(u,y,0).rotateY(angle).translate(x,0,z));
    const bar=(a,b,y,h=.1)=>place(new THREE.BoxGeometry(b-a,h,.16),(a+b)/2,y);
    for(const y of [.85,1.26,2.86,4.3])bar(0,length,y);
    for(let i=0;i<=n;i++){
      const t=i/n,u=length*t,h=top(t);
      const weight=i===0||i===n||leaves===2&&i===n/2?.18:.072;
      place(new THREE.BoxGeometry(weight,h-.58,weight),u,(h+.58)/2);
      place(new THREE.CylinderGeometry(0,.105,.34,6),u,h+.17);
      if(i===n)continue;
      const rise=top((i+1)/n)-h,run=length/n;
      place(new THREE.BoxGeometry(Math.hypot(rise,run)+.02,.115,.15)
        .rotateZ(Math.atan2(rise,run)),u+run/2,h+rise/2);
    }
    const count=Math.round(length/1.9);
    for(let i=0;i<count;i++){
      const u=length*(i+.5)/count;
      for(const sign of [-1,1]){
        place(new THREE.BoxGeometry(Math.hypot(length/count,1.57),.084,.11)
          .rotateZ(sign*Math.atan2(1.57,length/count)),u,2.06);
        const scroll=[];
        for(let j=0;j<=18;j++){
          const t=j/18,angle=sign*(Math.PI*.35+1.55*Math.PI*t),radius=.33-.275*t;
          scroll.push(new THREE.Vector3(sign*.31+radius*Math.cos(angle),radius*Math.sin(angle)+sign*.17,0));
        }
        place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(scroll),18,.033,5),u,3.57);
      }
      place(new THREE.TorusGeometry(.142,.032,5,12),u,3.57);
    }
  }
  for(const i of [1,3])span(piers[i]+.8,0,piers[i+1]-piers[i]-1.6,2);
  for(const s of [-1,1]){
    span(s*12,-Math.PI/2,12,1);
    for(const u of [30,42])span(s*u,-Math.PI/2,6,1);
  }
  const group=new THREE.Group();
  group.name='Großer Platz · south gate';
  for(const [list,color] of [[stone,0xcabcaa],[metal,0x342f29]]){
    const mesh=new THREE.Mesh(mergeGeometries(list),new THREE.MeshBasicMaterial({color}));
    mesh.name=list===stone?'Gate piers':'Wrought iron';
    if(list===stone){
      stoneUV(mesh.geometry);
      mesh.material.sunlit=new THREE.MeshStandardMaterial({color,map:limestone(),roughness:.82});
    }else{
      mesh.material.sunlit=new THREE.MeshStandardMaterial({color,metalness:.64,roughness:.38});
    }
    group.add(mesh);
  }
  return group;
}
