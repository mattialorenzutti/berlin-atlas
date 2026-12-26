import {marketBays,marketAisle,canopyWidth,canopyDepth} from './market-plan.js';
import {streetDetails} from './berlin-furniture.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {boulevardBlocks} from './boulevard-plan.js';
import {wings} from './precincts.js';
import {palaceBlocks} from './palace.js';
import {forecourt,hallOutlines} from './square.js';
import {HALL_Z,AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {reaches,waterOutline} from './north-plan.js';

// Local metres, +Z south. See docs/wayfinding.md for sources and assumptions.
export const stele={width:.81,height:2.42,depth:.16};
export const maps=[
  {x:-34.65,z:451,y:.65,angle:0,name:'Südzugang',en:'South entrance'},
  {x:191,z:269,y:.52,angle:-Math.PI/2,name:'Reichstag',en:'Reichstag building'}
];
const sites=[
  ['Große Halle','Great Hall',0,HALL_Z+179],
  ['Reichstag','Reichstag building',206,264],
  ['Ausstellung','Exhibition',-207,251],
  ['Wochenmarkt','Weekly market',56,marketAisle],
  ['Südzugang','South entrance',-34.65,451]
];
// Via the two open promenades. Arrows point to the next turn.
// Distances include the rest of the walk, rounded to ten metres.
export const posts=[
  {x:-42,z:268,routes:[
    [0,[-42,191]],[1,[191,268]],[2,[-211,268],[-211,251]],[4,[-42,392],[-37,397],[-37,451]]
  ]},
  {x:190,z:294,routes:[
    [1,[190,264]],[3,[182,294],[182,marketAisle]],[0,[190,190],[148,190]],[4,[190,385],[-37,385],[-37,451]]
  ]},
  {x:-31,z:387,routes:[
    [0,[-31,191]],[1,[-31,282],[191,282]],[2,[-210,387],[-210,251]],[3,[-31,marketAisle]]
  ]}
];
export function routeInfo(post,[index,...turns]){
  const [name,en,x,z]=sites[index];
  const points=[[post.x,post.z],...turns,[x,z]];
  const length=points.slice(1).reduce((n,[a,b],i)=>n+Math.hypot(a-points[i][0],b-points[i][1]),0);
  const [u,v]=points[1];
  return {name,en,points,metres:Math.round(length/10)*10,angle:Math.atan2(post.z-v,u-post.x)};
}

const blue='#153e78',ink='#1b3453',white='#ffffff',red='#c52c39';
function type(c,value,x,y,size,color=white,bold=false,align='left',max=1000){
  c.fillStyle=color;
  c.textAlign=align;
  c.font=(bold?'bold ':'')+size+'px Arial, sans-serif';
  c.fillText(value,x,y,max);
}
function rect(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}
function dot(c,x,y,r,color){
  c.fillStyle=color;
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
// Small drawn silhouette in the header, not the official Berlin wordmark.
function bear(c,x,y){
  c.save();c.translate(x,y);c.fillStyle=white;
  c.fill(new Path2D('M15 10L5 9L2 14L9 20L17 20L18 28L9 26L1 22L0 29L10 36L18 37L9 42L2 40L2 47L12 50L21 46L20 59L16 71L6 74L5 80L24 80L30 62L35 70L34 75L28 77L28 81L45 81L46 67L41 56Q48 46 36 28L30 13Q34 3 26 6L22 9L19 5Z'));
  c.restore();
}
function drawMap(c,site,lawns,left,top,w,radius){
  c.save();
  c.beginPath();c.rect(left,top,w,w);c.clip();
  rect(c,left,top,w,w,'#ecebe5');
  const k=w/(2*radius);
  c.translate(left+w/2,top+w/2);c.scale(k,k);c.translate(-site.x,-site.z);
  rect(c,-1080,480,990,490,'#c9dcb8');
  rect(c,-51,402,102,1000,white);
  rect(c,-forecourt.w/2,forecourt.z-forecourt.d/2,forecourt.w,forecourt.d,'#fffcf5');
  rect(c,-242,158,452,247,'#fffcf5');
  rect(c,-224,272,420,19,'#eae6da');
  for(const [[x,z],,[a,b]] of lawns)rect(c,x,z,a-x,b-z,'#a8ca86');
  for(const {x,z} of marketBays)
    rect(c,x-canopyWidth/2,z-canopyDepth/2,canopyWidth,canopyDepth,'#997757');
  c.save();c.rotate(AXIS_ANGLE);c.translate(-AXIS_ORIGIN.x,-AXIS_ORIGIN.z);
  for(const reach of reaches){
    c.beginPath();
    for(const [x,z] of waterOutline(reach))c.lineTo(x,z);
    c.closePath();c.fillStyle='#8fc9e0';c.fill();
  }
  c.restore();
  for(const {outer,holes} of boulevardBlocks){
    c.beginPath();
    for(const ring of [outer,...holes]){
      c.moveTo(...ring[0]);
      for(const [x,z] of ring.slice(1))c.lineTo(x,z);
      c.closePath();
    }
    c.fillStyle='#bac1c2';c.fill('evenodd');
  }
  for(const {x,z,w,d} of [...wings,...palaceBlocks])rect(c,x-w/2,z-d/2,w,d,'#bac1c2');
  for(const {x,z,w,d} of hallOutlines)rect(c,x-w/2,z-d/2,w,d,'#a1abb2');
  dot(c,0,HALL_Z,133,'#87979e');
  rect(c,-87,HALL_Z+155,174,24,'#c7cdcf');
  rect(c,228,194,96,138,'#9ca9ae');
  for(const z of [227,298])rect(c,250,z,52,23,'#edeae4');
  for(const x of [-86,44])rect(c,x,403,42,74,'#a1abb2');
  if(radius===500){
    type(c,'Große Halle',0,HALL_Z+126,22,ink,true,'center');
    type(c,'Großer Platz',-36,290,18,ink,true,'center');
    type(c,'Reichstag',276,270,18,ink,true,'center');
    type(c,'Tiergarten',-320,609,24,'#4b7043',false,'center');
    for(const [i,[,,x,z]] of sites.entries()){
      if(Math.hypot(site.x-x,site.z-z)<25)continue;
      dot(c,x,z,13,blue);type(c,String(i+1),x,z+6,17,white,true,'center');
    }
  }
  dot(c,site.x,site.z,13/k,white);
  dot(c,site.x,site.z,9/k,red);
  c.restore();
  rect(c,left+10,top+w-36,110,26,white);
  type(c,radius+' m',left+19,top+w-16,19,ink,true);
  type(c,'↑ N',left+w-13,top+31,21,ink,true,'right');
}
function locationFace(c,site,lawns){
  rect(c,0,0,810,2420,blue);
  bear(c,47,50);
  type(c,'Großer Platz',125,105,68,white,true);
  type(c,site.name+'  /  '+site.en,126,155,31);
  type(c,'i',737,136,112,white,true,'center');
  drawMap(c,site,lawns,40,219,730,500);
  dot(c,56,993,11,'#ff6464');
  type(c,'Ihr Standort   /   You are here',84,1004,29);
  rect(c,40,1040,730,1,'#aac5de');
  let row=0;
  for(const [i,[de,en]] of sites.entries()){
    if(de===site.name)continue;
    const y=1112+row++*99;
    dot(c,66,y-5,22,white);
    type(c,String(i+1),66,y+4,27,blue,true,'center');
    type(c,de,112,y,36,white,true);
    type(c,en,112,y+33,27,'#d9e8f2');
  }
  drawMap(c,site,lawns,40,1622,327,1000);
  type(c,'Übersicht',398,1676,36,white,true);
  type(c,'Overview',398,1716,29);
  type(c,'Berlin-Mitte',398,1832,38,white,true);
  type(c,'Großer Platz',398,1878,31);
  rect(c,40,2006,730,2,'#92b5da');
  type(c,'Berlin Atlas',43,2084,41,white,true);
  type(c,'Entwurf 2026   /   Design study',43,2130,30);
}
function bladeFace(c,info,reverse){
  rect(c,0,0,1024,144,blue);
  c.save();
  if(reverse){c.translate(1024,0);c.scale(-1,1)}
  c.fillStyle=white;
  c.fill(new Path2D('M888 63 H957 L930 36 L943 23 L992 72 L943 121 L930 108 L957 81 H888 Z'));
  c.restore();
  type(c,info.name,reverse?157:38,94,67,white,true,'left',555);
  type(c,info.metres+' m',reverse?982:847,94,56,white,false,'right');
}

// The temporary exhibition is an editorial proposal, separate from the TIS.
const chapters=[
  ['Planung','Planning','Wessen Stadt zeigt der Plan?','Whose city does the plan show?'],
  ['Abriss','Demolition','Welche Häuser mussten weichen?','Which homes had to go?'],
  ['Vertreibung','Displacement','Wer verlor sein Zuhause?','Who lost their home?'],
  ['Deportation','Deportation','Wo fehlen heute die Namen?','Whose names are missing today?'],
  ['Zwangsarbeit','Forced labour','Wer musste für die Pläne arbeiten?','Who was forced to work on the plans?'],
  ['Material','Materials','Woher kam der Stein?','Where did the stone come from?'],
  ['Spree','The river','Wie sollte sich der Fluss verändern?','How was the river to change?'],
  ['Erinnerung','Remembrance','Wie erinnern wir an die Opfer?','How do we remember the victims?'],
  ['Öffentlichkeit','Public space','Wem gehört der Platz heute?','Who owns the square today?']
];
function exhibition(c,i){
  const [de,en,q,t]=chapters[i];
  const brown='#893e2c';
  rect(c,0,0,960,480,'#eee9dd');
  rect(c,0,0,15,480,brown);
  type(c,'BERLIN ATLAS     /     STADT UND ERINNERUNG',52,57,22,brown,true);
  type(c,'0'+(i+1)+'   /   09',910,57,23,brown,true,'right');
  rect(c,51,81,859,2,brown);
  type(c,de,49,192,80,'#2a2f31',true);
  type(c,en,52,249,39,brown);
  type(c,q,52,364,34,'#2a2f31',true);
  type(c,t,52,411,29,'#414948');
}

export function berlinSigns(parent,lawns){
  const group=new THREE.Group(),graphics=new THREE.Group(),parts=[];
  group.name='Berlin · Orientierung 2026';
  group.add(graphics);
  parent.add(group);
  function solid(g,x,y,z,color,angle=0){
    const rgb=new THREE.Color(color),data=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<data.length;i+=3)rgb.toArray(data,i);
    g.setAttribute('color',new THREE.BufferAttribute(data,3));
    parts.push(g.rotateY(angle).translate(x,y,z));
  }
  const box=(x,y,z,w,h,d,color,angle)=>solid(new THREE.BoxGeometry(w,h,d),x,y,z,color,angle);
  function print(w,h,draw){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    draw(canvas.getContext('2d'));
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    return new THREE.MeshBasicMaterial({map,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  function face(material,x,y,z,w,h,angle,d){
    if(!material)return;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    mesh.position.set(x+d*Math.sin(angle),y,z+d*Math.cos(angle));
    mesh.rotation.y=angle;
    graphics.add(mesh);
  }
  streetDetails({solid,print,face,graphics});
  for(const site of maps){
    const {x,y,z,angle}=site,{width:w,height:h,depth:d}=stele;
    box(x,y+h/2,z,w,h,d,'#939da1',angle);
    const map=print(810,2420,c=>locationFace(c,site,lawns));
    for(const a of [angle,angle+Math.PI])face(map,x,y+h/2,z,w-.012,h-.012,a,d/2+.002);
    box(x,y+.027,z,w+.028,.054,d+.034,'#37444a',angle);
  }
  for(const post of posts){
    const {x,z}=post;
    solid(new THREE.CylinderGeometry(.055,.064,3.43,12),x,2.235,z,'#778288');
    solid(new THREE.CylinderGeometry(.082,.082,.06,12),x,3.97,z,'#394854');
    for(const [i,path] of post.routes.entries()){
      const info=routeInfo(post,path),a=info.angle,y=3.73-.255*i;
      const u=x+.879*Math.cos(a),v=z-.879*Math.sin(a);
      solid(new THREE.CylinderGeometry(.077,.077,.16,12),x,y,z,'#a2a8a6');
      box(u,y,v,1.62,.232,.038,blue,a);
      for(const reverse of [false,true]){
        const texture=print(768,108,c=>{c.scale(.75,.75);bladeFace(c,info,reverse)});
        face(texture,u,y,v,1.616,.228,a+(reverse?Math.PI:0),.021);
      }
    }
  }
  for(const [i,z] of [215,227,239,251,310,322,334,346,358].entries()){
    box(-207,1.56,z,.21,2.1,3.4,'#364545');
    face(print(960,480,c=>exhibition(c,i)),-207,1.65,z,3.06,1.53,-Math.PI/2,.11);
  }
  const body=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({vertexColors:true}));
  // Preserve component ranges for the local shadow bake after batching.
  let start=0;
  body.userData.lampCaster=parts.map(g=>{
    g.computeBoundingBox();
    const end=start+g.index.count;
    const part={start,end,bounds:g.boundingBox};
    start=end;
    return part;
  });
  group.add(body);
  let textured=true;
  return {
    setMaterials(enabled){textured=enabled;graphics.visible=enabled},
    update(local){
      group.visible=local.y<600 && Math.hypot(local.x,local.z-305)<760;
      graphics.visible=textured && local.y<130;
      for(const mesh of graphics.children)mesh.visible=local.distanceToSquared(mesh.position)<110**2;
    }
  };
}
