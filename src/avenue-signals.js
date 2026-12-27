import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {crossings} from './prachtallee-plan.js';
import {phaseAt} from './avenue-clock.js';
import {visitors} from './visitors.js';

const sides=[-1,1],zebras=[-10,10],ground=.53;
const stopOffset=13.5;
const steel=0x56676a,base=0x707b79,casework=0x222b2d,visor=0x141918;
const tints={red:0xff3425,amber:0xffaf24,green:0x41f3a2};
const housing=new T.MeshBasicMaterial({vertexColors:true});
housing.sunlit=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.71});
const lensMaterials=Object.fromEntries(Object.entries(tints).map(([phase,color])=>{
  const source=new T.MeshBasicMaterial({color});
  source.sunlit=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.3,roughness:.48});
  return [phase,source];
}));

const box=new T.BoxGeometry();
const shaft=new T.CylinderGeometry(.5,.5,1,10);
const plate=new T.CylinderGeometry(.5,.5,1,20).rotateX(Math.PI/2);
const ring=new T.RingGeometry(.37,.5,16);
const color=new T.Color();

function polesAt(z){
  const poles=[];
  for(const side of sides){
    for(const type of ['motor','bike']){
      poles.push({type,x:side*(type==='motor'?28.15:33.35),z:z+side*stopOffset,
        angle:side>0?0:Math.PI});
    }
    for(const offset of zebras)for(const edge of sides){
      poles.push({type:'pedestrian',x:side*(edge<0?18.85:33.35),z:z+offset+Math.sign(offset)*2.65,
        angle:-side*edge*Math.PI/2});
    }
  }
  return poles;
}

export const signalBarriers=crossings.flatMap(z=>polesAt(z).map(p=>({x:p.x,z:p.z,w:.32,d:.32})));

function piece(list,shape,x,y,z,w,h,d,tint,roll=0){
  const part=shape.clone().scale(w,h,d).rotateZ(roll).translate(x,y,z);
  if(tint!==undefined){
    color.setHex(tint);
    const rgb=new Float32Array(part.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    part.setAttribute('color',new T.BufferAttribute(rgb,3));
  }
  list.push(part);
}

function mesh(parent,parts,material,name){
  const geometry=mergeGeometries(parts);
  for(const part of parts)part.dispose();
  const result=new T.Mesh(geometry,material);
  result.name=name;
  parent.add(result);
  return result;
}

function symbol(parts,type,phase,y,z){
  const line=(x1,y1,x2,y2,w)=>{
    const dx=x2-x1,dy=y2-y1;
    piece(parts,box,(x1+x2)/2,y+(y1+y2)/2,z,w,Math.hypot(dx,dy)+w*.45,.009,undefined,Math.atan2(-dx,dy));
  };
  const dot=(x,dy,w)=>piece(parts,plate,x,y+dy,z,w,w,.012);
  if(type==='bike'){
    for(const x of [-.053,.053])piece(parts,ring,x,y-.024,z,.068,.068,1);
    line(-.053,-.024,-.021,.027,.009);
    line(-.021,.027,.019,-.024,.009);
    line(.019,-.024,-.053,-.024,.009);
    line(.019,-.024,.037,.037,.009);
    line(.037,.037,.053,-.024,.009);
    line(.037,.037,.052,.04,.009);
    line(-.033,.034,-.011,.034,.009);
  }else{
    dot(.01,.082,.042);
    if(phase==='red'){
      line(-.041,.052,.059,.052,.019);
      line(.008,.051,.008,-.039,.039);
      line(-.007,-.018,-.024,-.081,.022);
      line(.026,-.018,.045,-.081,.022);
    }else{
      line(.013,.05,-.013,-.023,.026);
      line(.004,.035,.053,.005,.016);
      line(.053,.005,.076,.039,.016);
      line(.002,.036,-.052,.001,.016);
      line(-.013,-.019,.04,-.04,.022);
      line(.04,-.04,.047,-.081,.022);
      line(-.013,-.019,-.043,-.063,.022);
      line(-.043,-.063,-.067,-.08,.022);
    }
  }
}

function signal(pole,solid,lights){
  const {type,x,z,angle}=pole;
  const pedestrian=type==='pedestrian',motor=type==='motor';
  const height=motor?4.7:pedestrian?3.18:3.46;
  const size=motor?.35:.27,pitch=motor?.35:.27;
  const phases=pedestrian?['red','green']:['red','amber','green'];
  const centre=height-(phases.length-1)*pitch/2;
  const parts=[];
  piece(parts,shaft,0,.075,0,.28,.15,.28,base);
  piece(parts,shaft,0,height/2,0,.115,height,.115,steel);
  piece(parts,box,0,centre,.098,.16,.14,.20,steel);
  piece(parts,box,0,centre,.203,size+.13,pitch*phases.length+.065,.17,casework);
  piece(parts,box,0,.71,.055,.073,.23,.026,base);
  if(pedestrian){
    piece(parts,box,0,1.05,.086,.11,.18,.10,0xd99125);
    piece(parts,plate,0,1.06,.142,.056,.056,.018,casework);
  }
  const place=part=>part.rotateY(angle).translate(x,ground,z);
  for(const [row,phase] of phases.entries()){
    const y=height-row*pitch;
    piece(parts,plate,0,y,.299,size*.93,size*.93,.037,visor);
    piece(parts,plate,0,y,.32,size*.77,size*.77,.016,0x344342);
    piece(parts,box,0,y+size*.41,.345,size*.87,.04,.12,casework);
    const lit=[];
    if(motor)piece(lit,plate,0,y,.333,size*.76,size*.76,.013);
    else symbol(lit,type,phase,y,.334);
    (pedestrian?lights.pedestrian:lights.vehicle)[phase].push(...lit.map(place));
  }
  solid.push(...parts.map(place));
}

function walkersAt(parent,z){
  const people=[],routes=[];
  for(const side of sides)for(const offset of zebras)for(const direction of sides){
    const out=direction>0;
    const person={x:side*(out?18:34),z:z+offset+direction*.66,base:.57,
      angle:side*direction*Math.PI/2,pose:'walk'};
    const id=people.length;
    const start=41.5+id%4*.16,end=56-id%3*.18;
    people.push(person);
    const route={id,x:person.x,z:person.z,base:person.base,angle:person.angle,
      speed:0,phase:0,stride:1.18+id%3*.06,group:{members:[]}};
    routes.push({person,route,start,end,direction:side*direction});
  }
  const byPerson=new Map(routes.map(({person,route})=>[person,route]));
  const update=visitors(parent,people,true,{byPerson,advance(){}},true);
  const crowd=parent.children.at(-1);
  crowd.name='Prachtallee · crossing pedestrians';
  crowd.userData.noSunCast=true;
  return (seconds,phase,eye)=>{
    if(phase<41.5 || phase>56 || Math.hypot(eye.x,eye.y,eye.z-z)>130){
      crowd.visible=false;
      return;
    }
    for(const {person,route,start,end,direction} of routes){
      const t=T.MathUtils.clamp((phase-start)/(end-start),0,1);
      // Keep near-constant pace, easing over the first and last metre.
      const distance=16*(t-.075*Math.sin(2*Math.PI*t));
      route.x=person.x+direction*distance;
      route.speed=t>0 && t<1?16*(1-.15*Math.PI*Math.cos(2*Math.PI*t))/(end-start):0;
      route.phase=distance/route.stride*2*Math.PI;
    }
    update(eye,seconds);
    crowd.visible=crowd.geometry.drawRange.count>0;
  };
}

function junction(root,z){
  const group=new T.Group();
  group.name='Prachtallee · signalized junction';
  group.visible=false;
  root.add(group);
  const solid=[],lights={vehicle:{red:[],amber:[],green:[]},pedestrian:{red:[],green:[]}};
  for(const pole of polesAt(z))signal(pole,solid,lights);
  for(const side of sides)for(const [x,w] of [[23.5,6.86],[31,2.86]]){
    piece(solid,box,side*x,.575,z+side*stopOffset,w,.01,.36,0xece7d6);
  }
  mesh(group,solid,housing,'Prachtallee · signals and stop lines');
  const heads=Object.entries(lights).map(([type,phases])=>[type,Object.entries(phases).map(([phase,parts])=>{
    const head=mesh(group,parts,lensMaterials[phase],'Prachtallee · '+type+' '+phase);
    head.userData.noSunCast=true;
    return [phase,head];
  })]);
  const walk=walkersAt(group,z);
  return (seconds,eye)=>{
    group.visible=Math.hypot(eye.x,eye.y,eye.z-z)<230;
    if(!group.visible)return;
    const phase=phaseAt(seconds,z);
    const vehicle=phase<27?'green':phase<30?'amber':'red';
    const pedestrian=phase>=41 && phase<57?'green':'red';
    for(const [type,entries] of heads)for(const [state,head] of entries){
      head.visible=state===(type==='vehicle'?vehicle:pedestrian);
    }
    walk(seconds,phase,eye);
  };
}

export function avenueSignals(root){
  const update=crossings.map(z=>junction(root,z));
  return (seconds,light,eye)=>{
    for(const material of Object.values(lensMaterials)){
      material.sunlit.emissiveIntensity=light==='night'?2.2:light==='late'?1.6:1.2;
    }
    for(const draw of update)draw(seconds,eye);
  };
}
