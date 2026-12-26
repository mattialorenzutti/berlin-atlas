// Speculative 2026 entrance. Local metres in the same frame as the plaza.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {limestone,stoneUV} from './architectural-finishes.js';

import {forecourt} from './square.js';

// Unroll the annulus into radius and station. Stations increase southward,
// measured in metres on the walking line through the middle of the stair.
const radius=15.8;
export function museumPoint(r,station){
  const angle=(station-58)/radius;
  return {x:r*Math.cos(angle),z:forecourt.z+r*Math.sin(angle),angle};
}
function coordinates(x,z){
  const dz=z-forecourt.z;
  return [Math.hypot(x,dz),58+radius*Math.atan2(dz,Math.abs(x))];
}
function arc(r,start,end){
  const n=Math.ceil(Math.abs(end-start)/.3);
  return Array.from({length:n+1},(_,i)=>{
    const {x,z}=museumPoint(r,start+(end-start)*i/n);
    return [x,z];
  });
}
const eastOpening=[...arc(13,69,46),...arc(22,46,58),...arc(18.6,58,69)];
export const museumOpenings=[eastOpening,eastOpening.map(([x,z])=>[-x,z]).reverse()];
const grade=.54,rise=.16,run=.35,count=16,landing=1.8;
export const atriumLevel=grade-2*count*rise;
const second=69-count*run-landing,foot=second-count*run;
export function museumFloor(u,v){
  const [x,z]=coordinates(u,v);
  if(x<13||z<46||z>69||x>(z<=58?22:18.6))return null;
  if(z<=foot)return atriumLevel;
  const steps=z>second?Math.min(count,Math.ceil((69-z)/run)):count+Math.ceil((second-z)/run);
  return grade-steps*rise;
}
export function museumBlocked(u,v){
  const [x,z]=coordinates(u,v);
  if(z<45.6||z>69.45||x<12.6||x>22.4)return false;
  return x<13.4 || z<46.55 ||
    (x>21.6 && z<58.35) || (x>18.24 && x<18.96 && z>54.65) ||
    (x>18.24 && z>54.65 && z<58.35);
}
export function liftStop(u,v){
  const [x,z]=coordinates(u,v);
  if(Math.abs(x-20.3)>1.18)return null;
  if(z>=58.35 && z<60.6)return 'surface';
  if(z<=54.65 && z>52.4)return 'atrium';
  return null;
}

// Lettering is baked once, including the inset silhouettes on the foyer wall.
function sign(parent,x,y,z,w,h,title,subtitle='',back=false){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=Math.round(1024*h/w);
  const c=canvas.getContext('2d'),H=canvas.height;
  c.fillStyle='#162c2c';c.fillRect(0,0,1024,H);
  c.fillStyle='#eac38a';c.fillRect(0,H-6,1024,6);
  c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#fff4d5';c.font='bold '+Math.min(112,H*.51)+'px Arial';
  c.fillText(title,512,subtitle?H*.37:H*.5,930);
  if(subtitle){
    c.fillStyle='#efd2a7';c.font='bold '+Math.min(43,H*.19)+'px Arial';
    c.fillText(subtitle,512,H*.75,920);
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,toneMapped:false}));
  const p=museumPoint(x,z);
  panel.position.set(p.x,y,p.z);
  panel.rotation.y=(back?Math.PI:0)-p.angle;
  panel.name='Museum · '+title;
  panel.userData.lettering=true;
  parent.add(panel);
}

export function museumEntrance(parent){
  const pair=new T.Group();pair.name='Stadtmuseum · entrances';parent.add(pair);
  const group=new T.Group();group.name='Stadtmuseum · east';pair.add(group);
  const stone=[],metal=[],wood=[],glass=[],light=[];
  function box(list,x,y,z,w,h,d,tilt=0){
    const geometry=new T.BoxGeometry(w,h,d,1,1,Math.ceil(d/.3)).rotateX(tilt).translate(x,y,z);
    const vertices=geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const p=museumPoint(vertices.getX(i),vertices.getZ(i));
      vertices.setXYZ(i,p.x,vertices.getY(i),p.z);
    }
    geometry.computeVertexNormals();
    list.push(geometry);
  }
  // Two curved flights with a level rest. Nosings and handrails follow
  // the same pitch and landing as the walking surface.
  for(const [z,top] of [[69,grade],[second,grade-count*rise]]){
    for(let i=0;i<count;i++){
      const y=top-(i+1)*rise,v=z-(i+.5)*run;
      box(stone,15.8,y-.13,v,5.6,.26,run);
      box(metal,15.8,y+.004,v-run/2+.04,5.31,.012,.074);
      if(i%2===0)box(light,15.8,y+.105,v+run/2+.006,5.19,.025,.025);
    }
    for(const x of [13.27,18.33]){
      box(wood,x,top+.92-count*rise/2,z-count*run/2,.085,.085,count*Math.hypot(rise,run),-Math.atan2(rise,run));
      for(let i=0;i<=count;i+=4)box(metal,x,top+.395-rise*i,z-i*run,.045,1.05,.045);
    }
  }
  box(stone,15.8,grade-count*rise-.12,second+landing/2,5.6,.24,landing);
  for(const x of [13.27,18.33])box(wood,x,grade-count*rise+.92,second+landing/2,.085,.085,landing);
  box(stone,17.5,atriumLevel-.14,50.5,9,.28,9);
  box(stone,15.8,atriumLevel-.14,(55+foot)/2,5.6,.28,foot-55);
  const mid=(grade+atriumLevel)/2;
  for(const [x,z,w,d] of [[13,57.5,.2,23],[18.6,62,.2,14],[22,52,.2,12],[17.5,46,9,.2]]){
    box(stone,x,mid,z,w,grade-atriumLevel,d);
    box(metal,x,grade+.08,z,w,.16,d);
    const vertical=w<d;
    box(glass,x,grade+.64,z,vertical?.04:w,1.05,vertical?d:.04);
    box(wood,x,grade+1.2,z,vertical?.09:w,.085,vertical?d:.09);
    const n=Math.ceil(Math.max(w,d)/2);
    for(let i=0;i<=n;i++)box(metal,x+(vertical?0:w*(i/n-.5)),grade+.65,z+(vertical?d*(i/n-.5):0),.046,1.1,.046);
  }
  // The west wall of the lift also closes the side of the stair.
  for(const x of [18.65,21.95]){
    box(glass,x,-.08,56.5,.06,9,2.95);
    for(const z of [55,58])box(metal,x,-.08,z,.15,9,.15);
  }
  for(const y of [atriumLevel+.12,-1.4,grade,3.4,4.38])box(metal,20.3,y,56.5,3.44,.16,3.14);
  for(const z of [55,58]){
    box(glass,20.3,-.08,z,3.22,8.84,.055);
    const y=z===58?grade:atriumLevel;
    for(const dx of [-.94,0,.94])box(metal,20.3+dx,y+1.24,z,.066,2.48,.15);
    box(light,20.3,y+2.5,z,1.93,.055,.19);
    sign(group,20.3,y+2.86,z+(z===58?.1:-.1),2.44,.49,z===58?'↓   LIFT   −1':'↑   LIFT   0','',z===55);
  }
  // Patinated metal portal with an oak soffit and a warm reveal.
  for(const x of [13,18.6]){
    box(metal,x,2.48,68.95,.26,3.88,.95);
    for(let j=0;j<5;j++)box(wood,x-.1+j*.05,2.25,69.44,.033,3.42,.06);
  }
  box(metal,15.8,4.19,68.75,6.13,.81,1.66);
  box(wood,15.8,3.755,68.75,5.34,.075,1.54);
  box(light,15.8,3.705,69.21,5.22,.05,.076);
  sign(group,15.8,4.19,69.59,5.98,.78,'↓   STADTMUSEUM   −1');
  sign(group,15.8,4.19,67.90,5.98,.78,'↑   AUSGANG   0','',true);
  // Slatted backdrop and glazed threshold for a future exhibition.
  for(let j=0;j<58;j++)box(wood,13.22+j*.15,mid,46.17,.086,4.96,.13);
  box(metal,17.5,atriumLevel+1.56,46.31,4.54,3.12,.19);
  box(glass,17.5,atriumLevel+1.38,46.43,4.32,2.74,.04);
  for(const x of [16.45,17.5,18.55])box(wood,x,atriumLevel+1.38,46.49,.06,2.76,.07);
  box(light,17.5,atriumLevel+2.86,46.44,4.44,.045,.08);
  sign(group,17.5,atriumLevel+3.73,46.39,6.62,1.05,'B E R L I N','STADTGESCHICHTE   /   CITY HISTORY');
  for(const x of [13.13,21.87])box(light,x,atriumLevel+.14,50.52,.05,.068,8.7);

  function finish(list,name,color,roughness,metalness,fill){
    const g=mergeGeometries(list).toNonIndexed();
    const plain=new T.MeshBasicMaterial({color});
    if(list===glass)plain.setValues({transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
    else if(list===light)plain.setValues({transparent:true,toneMapped:false});
    else{
      if(list===stone){stoneUV(g);plain.map=limestone()}
      plain.sunlit=new T.MeshStandardMaterial({color,map:plain.map,roughness,metalness,
        emissive:color,emissiveIntensity:fill});
    }
    const mesh=new T.Mesh(g,plain);mesh.name='Museum · '+name;group.add(mesh);
  }
  finish(stone,'limestone',0xc4b69e,.8,0,.19);
  finish(metal,'patinated frames',0x254546,.35,.5,.16);
  finish(wood,'oak',0xbc7140,.58,0,.23);
  finish(glass,'glass',0x79bed2);
  finish(light,'step lighting',0xffdea0);
  // Share the meshes and canvas textures. Undo the reflection on the
  // lettering in each panel's own frame, preserving its outward normal.
  const west=group.clone();
  west.name='Stadtmuseum · west';
  west.scale.x=-1;
  for(const child of west.children)if(child.userData.lettering)child.scale.x=-1;
  pair.add(west);
  return pair;
}
