import * as T from 'three';
import {sideStreets} from './boulevard-public-realm.js';
import {bz} from './boulevard-plan.js';
import {lanes} from './prachtallee-plan.js';
import {phaseAt} from './avenue-clock.js';

const radius=10,arcLength=radius*Math.PI/2;
const junctions=[[-1,256],[1,256],[-1,484],[1,674]];
export const turns=junctions.map(([side,v])=>{
  const {z,d,w}=sideStreets.find(street=>Math.sign(street.x)===side && street.z===bz(v));
  return {side,z,d,outer:side*(60+w),stopZ:z+side*15};
});

export function turnLength({outer}){
  return arcLength+Math.abs(outer)-lanes.car-radius;
}

export function turnPose({side,z},distance){
  if(distance<=0)return [side*lanes.car,z+side*(radius-distance),side<0?0:Math.PI];
  const angle=Math.min(distance/radius,Math.PI/2);
  const x=lanes.car+radius*(1-Math.cos(angle))+Math.max(0,distance-arcLength);
  return [side*x,z+side*radius*(1-Math.sin(angle)),(side<0?0:Math.PI)-angle];
}

const steel=0x334146,stripe=0xe9e4ce;
const lensTints=[0xf84c38,0xffb52e,0x47dd8b];
const paving=new T.MeshBasicMaterial({color:0x626366,side:T.DoubleSide});
const marker=new T.MeshBasicMaterial();
const bulb=new T.CircleGeometry(.115,12);

function makeApproach(root,turn){
  const {side,z,d,stopZ}=turn;
  const vertices=[];
  // Widen the mouth along the swept path, then meet the original side street.
  for(let i=0;i<=16;i++){
    const [x,centre,yaw]=turnPose(turn,arcLength*i/16);
    for(const edge of [-1,1])
      vertices.push(x+edge*2.25*Math.cos(yaw),.546,centre-edge*2.25*Math.sin(yaw));
  }
  // The outer segment expands to the whole street only after the cycle track.
  const [x,centre,yaw]=turnPose(turn,arcLength);
  for(const edge of [-1,1])
    vertices.push(x+side*1.7+edge*2.25*Math.cos(yaw),.546,centre-edge*2.25*Math.sin(yaw));
  vertices.push(side*60,.546,z+side*(d/2-.5),side*60,.546,z-side*(d/2-.5));
  const geometry=new T.BufferGeometry(),indices=[];
  for(let i=2;i<vertices.length/3;i+=2)indices.push(i-2,i-1,i,i-1,i+1,i);
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  const asphalt=new T.Mesh(geometry,paving);
  asphalt.name='Prachtallee · local street asphalt';
  asphalt.userData.noSunCast=true;
  root.add(asphalt);

  const boxes=[
    [lanes.car,.567,z+side*10,3.14,.016,.33,stripe],
    [lanes.bus,.567,stopZ,3.14,.016,.33,stripe],
    [lanes.bike,.568,stopZ,2.65,.016,.28,stripe]
  ];
  // Carry cycle-track colour across the apron and mark the conflict edges.
  for(const x of [29.6,32.4]){
    boxes.push([x,.557,z,.19,.023,d-.6,0x466f67]);
    for(let offset=1-d/2;offset<d/2-.45;offset+=1.3)
      boxes.push([x,.577,z+offset,.16,.014,.66,stripe]);
  }

  const signals=new T.Group();
  signals.name='Prachtallee · protected local street signals';
  root.add(signals);
  const heads=[];
  for(const [x,height,turnOnly] of [[19.75,2.78,true],[19.75,3.7,false],[27.55,2.78,false],[33.38,1.71,false]]){
    const signalZ=z+side*(x===19.75?-5:-d/2-1);
    if(!turnOnly)boxes.push([x,(height+.53)/2,signalZ,.085,height-.53,.085,steel]);
    boxes.push([x,height-.20,signalZ,.37,turnOnly?.61:.84,.22,steel]);
    const colours=turnOnly?[0,2]:[0,1,2];
    const lamps=colours.map((colour,i)=>{
      const material=new T.MeshBasicMaterial({color:0x242929});
      let lens;
      if(turnOnly && colour===2){
        const arrow=new T.Shape();
        arrow.moveTo(-.106,-.026);arrow.lineTo(.001,-.026);arrow.lineTo(.001,-.086);
        arrow.lineTo(.107,0);arrow.lineTo(.001,.086);arrow.lineTo(.001,.026);
        arrow.lineTo(-.106,.026);arrow.closePath();
        lens=new T.Mesh(new T.ShapeGeometry(arrow),material);
      }else lens=new T.Mesh(bulb,material);
      lens.name=['red','amber',turnOnly?'green arrow':'green'][colour];
      lens.position.set(side*x,height+.045-i*.237,signalZ+side*.118);
      lens.rotation.y=side<0?Math.PI:0;
      signals.add(lens);
      return {colour,material};
    });
    heads.push({turnOnly,lamps});
  }

  const fixtures=new T.InstancedMesh(new T.BoxGeometry(),marker,boxes.length);
  fixtures.name='Prachtallee · local street markings and signal poles';
  const matrix=new T.Matrix4(),color=new T.Color();
  boxes.forEach(([x,y,v,w,h,depth,tint],i)=>{
    matrix.makeScale(w,h,depth).setPosition(side*x,y,v);
    fixtures.setMatrixAt(i,matrix);
    fixtures.setColorAt(i,color.setHex(tint));
  });
  root.add(fixtures);
  return {z,signals,heads};
}

export function avenueTurns(root){
  const approaches=turns.map(turn=>makeApproach(root,turn));
  return (seconds,light,eye)=>{
    const brightness=light==='night'?1.65:light==='late'?1.2:1;
    for(const {z,signals,heads} of approaches){
      signals.visible=!eye || Math.abs(z-eye.z)<250;
      if(!signals.visible)continue;
      const phase=phaseAt(seconds,z);
      for(const {turnOnly,lamps} of heads){
        const active=turnOnly?(phase>=40 && phase<50?2:0):(phase<24?2:phase<27?1:0);
        for(const {colour,material} of lamps){
          material.color.setHex(colour===active?lensTints[colour]:0x242929);
          if(colour===active)material.color.multiplyScalar(brightness);
        }
      }
    }
  };
}
