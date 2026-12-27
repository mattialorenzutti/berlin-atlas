import * as T from 'three';
import {courtRim,districtPoint,districtWings} from './south-district-plan.js';

const profiles=[
  {spacing:8.2,floor:5.5,window:.51,trim:0xd5c7b1,base:0xa89e8d,roof:0x6f7470,rise:.065},
  {spacing:7.4,floor:4.8,window:.58,trim:0xdfd2bb,base:0xa69c89,roof:0x8b7569,rise:.14},
  {spacing:6.8,floor:4.65,window:.50,trim:0xc3bbab,base:0x999789,roof:0x7e8581,rise:.09},
];
const styleByLot={SW01:2,SW02:0,SW03:2,SW04:1,SW05:2,SW06:0,SW07:2,SW08:1,SW09:1,SW10:0,
  SE01:0,SE02:0,SE03:0,SE04:2,SE05:1};
const circularCourt=districtPoint(285,204);
const courtWings=districtWings.filter(({lot})=>lot==='SW06');
const faces=[[0,1],[1,0],[0,-1],[-1,0]];

const pi2=2*Math.PI;
const publicFronts=[
  ['SE01',464,172,0,'gallery'],['SE02',498,201,3,'gallery'],['SE03',463,237,2,'gallery'],
  ['SW04',149,243,0,'shops'],['SW04',180,243,0,'shops'],['SW06',245,244,0,'shops'],
  ['SW06',283,244,0,'shops'],['SW08',164,258,2,'shops'],['SW09',227,253,2,'shops'],
  ['SW10',284,253,2,'shops'],
].map(([lot,x,z,side,kind])=>({lot,...districtPoint(x,z),side,kind}));

function batch(){
  const positions=[],colors=[],indices=[];
  const color=new T.Color();

  function polygon(points,tint,shade=1){
    const start=positions.length/3;
    color.setHex(tint).multiplyScalar(shade);
    for(const point of points){
      positions.push(...point);
      colors.push(color.r,color.g,color.b);
    }
    for(let i=1;i<points.length-1;i++)indices.push(start,start+i,start+i+1);
  }

  function mesh(name,material){
    if(!indices.length)return null;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.receiveShadow=true;
    return mesh;
  }

  return {polygon,mesh};
}

function outline(x,z,w,d,y){
  return [[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]];
}

function mantle(batch,lower,upper,color){
  for(let i=0;i<lower.length;i++){
    const j=(i+1)%lower.length;
    const shade=.91+.09*Math.sin(pi2*(i+.25)/lower.length);
    const end=upper[i]===upper[j]?[upper[i]]:[upper[j],upper[i]];
    batch.polygon([lower[i],lower[j],...end],color,shade);
  }
}

function course(batch,x,z,w,d,y,h,color){
  const top=outline(x,z,w,d,y+h);
  mantle(batch,outline(x,z,w,d,y),top,color);
  batch.polygon(top,color,1.08);
}

function roof(build,wing,style,entry){
  const {x,z,w,d,h}=wing;
  course(build.shell,x,z,w+.68,d+.68,h-.57,.78,style.trim);
  const rise=Math.min(6.1,Math.min(w,d)*style.rise);
  const eaves=outline(x,z,w-.24,d-.24,h+.23);
  const ridgeY=h+.23+rise;
  const length=(Math.max(w,d)-Math.min(w,d)*.9)/2;
  const west=[x-length,ridgeY,z],east=[x+length,ridgeY,z];
  const north=[x,ridgeY,z-length],south=[x,ridgeY,z+length];
  const ridge=w>d?[west,west,east,east]:[north,south,south,north];
  mantle(build.shell,eaves,ridge,style.roof);

  // Civilian reuse keeps the original eaves. Set the new clerestories and
  // low-profile photovoltaic rows behind them on the broader front ranges.
  if(entry && Math.min(w,d)>19){
    const span=Math.min(12,Math.min(w,d)*.47);
    course(build.adaptations,x,z,span+1.3,span*.55+1,ridgeY-.7,1.55,0x718381);
    course(build.adaptations,x,z,span+1.6,span*.55+1.3,ridgeY+.85,.28,0x5c6969);
    for(let i=-2;i<=2;i++){
      course(build.adaptations,x+i*span*.164,z,span*.142,span*.47,ridgeY+1.13,.12,0x3e5669);
    }
  }
}

function pane(originX,originZ,nx,nz){
  return (batch,u,y,w,h,offset,color,shade)=>{
    const point=(v,k)=>[originX+nz*v+nx*offset,k,originZ-nx*v+nz*offset];
    const left=u-w/2,right=u+w/2,bottom=y-h/2,top=y+h/2;
    batch.polygon([point(left,bottom),point(right,bottom),point(right,top),point(left,top)],color,shade);
  };
}

function arch(batch,x,z,nx,nz,bottom,w,h,offset,color){
  const point=(u,y)=>[x+nz*u+nx*offset,y,z-nx*u+nz*offset];
  const r=w/2,spring=bottom+h-r;
  const points=[point(-r,bottom),point(r,bottom)];
  for(let i=0;i<=6;i++){
    const a=i*Math.PI/6;
    points.push(point(Math.cos(a)*r,spring+Math.sin(a)*r));
  }
  batch.polygon(points,color);
}

function contains(wing,x,z,y){
  if(wing.h<y)return false;
  const u=Math.abs(x-wing.x)/(wing.w/2),v=Math.abs(z-wing.z)/(wing.d/2);
  return wing.round?u*u+v*v<1:u<1 && v<1;
}

function facesCourt(x,z,nx,nz){
  const dx=circularCourt.x-x,dz=circularCourt.z-z;
  const distance=Math.hypot(dx,dz);
  if(distance>64 || dx*nx+dz*nz<distance*.50)return false;
  // Test the sightline through the traced, stepped court walls. Some nearby
  // wings face across a separate courtyard and should keep ordinary bays.
  for(let k=.05;k<.55;k+=.08){
    if(courtWings.some(wing=>contains(wing,x+k*dx,z+k*dz,3)))return false;
  }
  return true;
}

function publicBay(build,draw,wing,ox,oz,nx,nz,u,pitch,podium,width,column,count,feature,style){
  const px=ox+nz*u,pz=oz-nx*u;
  const gallery=feature==='gallery';
  const center=Math.abs(column+.5-count/2)<1.1;
  const base=gallery?0xb4a58d:style.base;
  const cap=gallery?0xe0d2b7:0xbeb098;
  const pilaster=(at,y,height,w,protrusion)=>{
    const x=ox+nz*at+nx*.08,z=oz-nx*at+nz*.08;
    course(build.frames,x,z,nx?protrusion:w,nx?w:protrusion,y,height,cap);
  };

  draw(build.frames,u,(podium-.42)/2,pitch,podium-.42,.039,base);
  draw(build.frames,u,.73,pitch,1.14,.073,0x8f8576);
  draw(build.frames,u,podium-.27,pitch,.53,.086,cap);
  draw(build.frames,u,podium-.86,pitch,.25,.12,0x8f8779);
  if(gallery && center){
    arch(build.frames,px,pz,nx,nz,1.02,pitch*.86,7.39,.083,cap);
    arch(build.occupied,px,pz,nx,nz,1.24,pitch*.66,6.9,.118,0x625d51);
    draw(build.detail,u,4.81,.14,6.38,.146,0x514a40);
    draw(build.detail,u,4.62,pitch*.66,.16,.146,0x514a40);
  }else if(gallery){
    draw(build.frames,u,4.56,pitch*.69,6.58,.082,cap);
    draw(column%4===0?build.occupied:build.panes,u,4.61,pitch*.51,5.89,.115,0x595f60);
    draw(build.detail,u,4.47,.12,5.6,.148,0x64594b);
    draw(build.detail,u,5.53,pitch*.51,.13,.148,0x64594b);
  }else{
    arch(build.frames,px,pz,nx,nz,1.13,width+.68,4.85,.082,cap);
    arch(build.panes,px,pz,nx,nz,1.36,width,4.31,.113,0x625e55);
  }

  if(gallery || column%2===0){
    pilaster(u-pitch/2+.03,.32,podium-.51,gallery?.94:.43,gallery?.71:.42);
    pilaster(u-pitch/2+.03,podium-.85,.57,gallery?1.28:.67,gallery?.89:.52);
  }
  if(gallery && (center || column%4===0)){
    pilaster(u-pitch/2+.03,podium+.38,wing.h-podium-3.1,.72,.47);
  }

  const glassWidth=pitch*(gallery?.63:.78);
  const modernHeight=gallery?5.15:4.65;
  const tint=column%3===0?0x5a8987:column%3===1?0x47737c:0x7d8f91;
  draw(build.adaptations,u,.68+modernHeight/2,glassWidth+.45,modernHeight+.35,.133,0x4d625e);
  draw(column%3===0?build.reusedGlazing:build.adaptations,
    u,.68+modernHeight/2,glassWidth,modernHeight,.163,tint);
  draw(build.adaptations,u,.68+modernHeight,glassWidth+.61,.37,.211,column%3===0?0x8a7158:0x6b9991);
  draw(build.adaptations,u,.69+modernHeight*.77,glassWidth,.15,.207,0x405b59);
  for(const sign of [-1,1]){
    draw(build.adaptations,u+sign*glassWidth*.167,.68+modernHeight/2,.12,modernHeight,.205,0x455a5a);
  }
}

function elevation(build,wing,neighbors,style,side,entry,index){
  const [nx,nz]=faces[side];
  const {x,z,w,d,h}=wing;
  const span=nx?d:w;
  const ox=x+nx*w/2,oz=z+nz*d/2;
  const draw=pane(ox,oz,nx,nz);
  const visible=(u,y)=>!neighbors.some(other=>contains(other,ox+nz*u+nx*.35,oz-nx*u+nz*.35,y));
  const count=Math.max(1,Math.round((span-2.8)/style.spacing));
  const pitch=(span-2.8)/count;
  if(pitch<1.4)return;
  const feature=publicFronts.find(site=>site.lot===wing.lot && site.side===side &&
    Math.abs((site.x-ox)*nx+(site.z-oz)*nz)<.03 &&
    Math.abs((site.x-ox)*nz-(site.z-oz)*nx)<span/2);
  const gallery=feature?.kind==='gallery';
  const podium=feature?(gallery?10.3:7.4):Math.min(6.5,h*.27);
  const floors=Math.max(1,Math.floor((h-podium-1.15)/style.floor));
  const floor=(h-podium-1.22)/floors;
  const facadeShade=.93+.07*nz-.06*nx;
  const width=pitch*style.window;
  const opening=Math.min(3.95,floor*.67);
  const entryWidth=Math.min(8.4,Math.max(3.0,pitch*1.52),span-1.1);
  const mainDoor=!feature && entry && nx===-Math.sign(x) && visible(0,2.2);

  if(mainDoor){
    draw(build.frames,0,2.34,entryWidth,4.68,.072,style.base,facadeShade);
    draw(build.panes,0,2.04,entryWidth*.72,3.92,.107,0x575451,facadeShade);
    draw(build.frames,0,4.42,entryWidth+.64,.58,.17,style.trim,facadeShade);
    for(const sign of [-1,1]){
      draw(build.frames,sign*entryWidth*.421,2.15,entryWidth*.13,4.3,.17,style.trim,facadeShade);
    }

    draw(build.reusedGlazing,0,2.09,entryWidth*.72,4.08,.205,0x5b7b7d);
    draw(build.adaptations,0,3.92,entryWidth*.72,.4,.235,0x6d9e9a);
    for(const sign of [-1,0,1]){
      draw(build.adaptations,sign*entryWidth*.175,2.09,.12,4.08,.24,0x39494c);
    }
    course(build.adaptations,ox+nx*.52,oz,1.16,entryWidth+.9,4.73,.28,0x517170);
  }

  for(let column=0;column<count;column++){
    const u=(column+.5-count/2)*pitch;
    if(feature && visible(u,1.6)){
      publicBay(build,draw,wing,ox,oz,nx,nz,u,pitch,podium,width,column,count,feature.kind,style);
    }else if(visible(u,1.6)){
      draw(build.frames,u,1.19,pitch,2.37,.035,style.base,facadeShade);
      draw(build.frames,u,podium-.42,pitch,.48,.054,style.trim,facadeShade);
      if(!mainDoor || Math.abs(u)>entryWidth*.5+width*.52){
        const tint=column%2?0x6a655b:0x595955;
        draw(build.panes,u,3.12,width,Math.min(2.8,podium*.48),.083,tint,facadeShade);
        if(mainDoor && column%3!==0){
          draw(column%2?build.adaptations:build.reusedGlazing,u,2.72,pitch*.72,3.47,.125,0x4d7378,facadeShade);
          draw(build.adaptations,u,4.52,pitch*.75,.23,.16,0x8fb3ab);
        }
      }
    }
    const bayX=ox+nz*u,bayZ=oz-nx*u;
    const arched=wing.lot==='SW06' && facesCourt(bayX,bayZ,nx,nz);
    const start=arched?2:0;
    if(arched){
      const bottom=podium+.6,height=floor*1.75;
      arch(build.frames,bayX,bayZ,nx,nz,bottom-.29,width+.66,height+.59,.067,style.trim);
      arch(column%4===0?build.occupied:build.panes,bayX,bayZ,nx,nz,bottom,width,height,.102,0x596767);
      draw(build.frames,u-pitch*.38,bottom+height*.49,.55,height+.71,.088,style.trim);
      draw(build.detail,u,bottom+height*.41,.12,height*.81,.146,0x786b56);
    }
    for(let row=start;row<floors;row++){
      const y=podium+(row+.48)*floor;
      if(!visible(u,y))continue;
      const spot=(index*23+side*19+column*53+row*31)%101;
      const tone=spot%3===0?1.12:spot%3===1?1:.85;
      const windowHeight=gallery?(row===0?floor*.74:row===floors-1?floor*.4:opening):opening;
      const windowWidth=gallery && row===0?width*1.11:width;
      if(mainDoor || feature || row===0){
        draw(build.frames,u,y,windowWidth+.29,windowHeight+.27,.044,style.trim,facadeShade);
      }
      draw(spot<28?build.occupied:build.panes,u,y,windowWidth,windowHeight,.079,0x58646a,tone*facadeShade);
      if(mainDoor || feature || row<2){
        draw(build.detail,u,y-windowHeight/2-.09,windowWidth+.55,.23,.11,style.trim,facadeShade);
        draw(build.detail,u,y,.085,windowHeight,.115,0x4f514b,facadeShade);
      }
    }
  }
}

// Curved return over the rectangular plan trace. Each chord carries a
// recessed arcade, two upper registers and a continuous stone fascia.
function circularReturn(build){
  const {x,z,inner,outer,gap}=courtRim;
  const n=36,step=(pi2-2*gap)/n;
  const point=(angle,r,y)=>[x+r*Math.cos(angle),y,z+r*Math.sin(angle)];
  for(let i=0;i<n;i++){
    const a=gap+i*step,b=a+step,m=(a+b)/2;
    const left=(r,h)=>point(a,r,h),right=(r,h)=>point(b,r,h);
    const face=(r,y,h,tint)=>build.shell.polygon([left(r,y),right(r,y),right(r,h),left(r,h)],tint);
    const ledge=(r,w,y,tint)=>build.shell.polygon([left(r,y),right(r,y),right(w,y),left(w,y)],tint);
    face(inner,0,36,0xcabdac);
    face(inner-.12,0,1,0x988b79);
    face(inner-.26,12,12.8,0xded2bf);
    face(inner-.55,34.4,36.3,0xe0d4c1);
    ledge(inner-.55,inner+1,36.3,0xd6cbb9);
    ledge(inner+1,outer,36.28,0x84867d);
    build.shell.polygon([right(outer,0),left(outer,0),left(outer,36.28),right(outer,36.28)],0xb6ab97);
    if(!i || i===n-1){
      const at=i?right:left;
      const cap=[at(inner,0),at(outer,0),at(outer,36.28),at(inner,36.28)];
      build.shell.polygon(i?cap.reverse():cap,0xc3b6a0);
    }
    const [u,,v]=point(m,inner*Math.cos(step/2),0),nx=-Math.cos(m),nz=-Math.sin(m);
    const draw=pane(u,v,nx,nz),glass=i%4?build.panes:build.occupied;
    arch(build.frames,u,v,nx,nz,.8,5.1,10.8,.055,0xf1e5d1);
    arch(glass,u,v,nx,nz,1,4.14,10.08,.09,0x485556);
    draw(build.detail,0,5.4,.14,8.8,.12,0x90866d);
    for(const y of [17.7,25.1,31.4]){
      draw(build.frames,0,y,3.6,5.05,.06,0xe4d9c4);
      draw(i%3?build.panes:build.occupied,0,y,3,4.48,.1,0x526168);
    }
  }
}

function finish(roughness,metalness=0){
  const material=new T.MeshBasicMaterial({vertexColors:true});
  material.sunlit=new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  return material;
}

// Keep the group detached until every zone is ready. Both the initial
// southern view and a later trip from the north use the same geometry.
function* elevationStages(parent){
  const root=new T.Group();
  root.name='Southern quarter · architectural detail';
  const stone=finish(.85),glass=finish(.41,.12),occupied=finish(.49,.08),modernFinish=finish(.65,.12);
  const frontage=new Map();
  const inner=wing=>Math.abs(wing.x)-wing.w/2;
  for(const wing of districtWings){
    if(wing.round || wing.d<8)continue;
    const current=frontage.get(wing.lot);
    if(!current || inner(wing)<inner(current)-.15 ||
      (Math.abs(inner(wing)-inner(current))<=.15 && wing.d>current.d))frontage.set(wing.lot,wing);
  }

  // Partition the district into independent culling bounds while batching
  // thousands of windows without per-window draws or scene objects.
  const zones=new Map();
  for(const [i,wing] of districtWings.entries()){
    const {x,z,w,d}=wing;
    const key=[Math.floor(x/380),Math.floor(z/440)].join('/');
    if(!zones.has(key))zones.set(key,{
      shell:batch(),frames:batch(),panes:batch(),occupied:batch(),detail:batch(),
      adaptations:batch(),reusedGlazing:batch(),
    });
    const build=zones.get(key);
    const style=profiles[styleByLot[wing.lot]??0];
    if(wing===courtWings[0])circularReturn(build);
    const entry=frontage.get(wing.lot)===wing;
    const neighbors=districtWings.filter(other=>other!==wing &&
      Math.abs(other.x-x)<(w+other.w)/2+1 && Math.abs(other.z-z)<(d+other.d)/2+1);
    roof(build,wing,style,entry);
    faces.forEach((_,side)=>elevation(build,wing,neighbors,style,side,entry,i));
    yield;
  }

  const meshes=[];
  const materials={shell:stone,frames:stone,panes:glass,occupied,detail:stone,adaptations:modernFinish,reusedGlazing:occupied};
  const ranges={shell:3700,frames:1500,panes:1900,occupied:1900,detail:290,adaptations:1250,reusedGlazing:1250};
  for(const [zone,build] of zones){
    for(const [kind,builder] of Object.entries(build)){
      const mesh=builder.mesh(`${root.name} · ${kind} · ${zone}`,materials[kind]);
      if(!mesh)continue;
      mesh.userData.noSunCast=kind!=='shell';
      if(mesh.userData.noSunCast)mesh.userData.receiveOnly=true;
      mesh.castShadow=kind==='shell';
      const modernOnly=kind==='adaptations' || kind==='reusedGlazing';
      if(!modernOnly)mesh.userData.warmRange=ranges[kind];
      mesh.visible=!modernOnly;
      root.add(mesh);
      meshes.push({range:ranges[kind],mesh,modernOnly});
      yield;
    }
  }

  const eye=new T.Vector3();
  let lastLight,lastModern;
  parent.add(root);
  return (modern,light,camera)=>{
    root.worldToLocal(camera.getWorldPosition(eye));
    for(const {range,mesh,modernOnly} of meshes){
      mesh.visible=(!modernOnly || modern) && mesh.geometry.boundingBox.distanceToPoint(eye)<range;
    }
    if(light===lastLight && modern===lastModern)return;
    lastLight=light;
    lastModern=modern;
    const intensity=light==='night'?1.26:light==='late'?.15:0;
    occupied.color.setHex(light==='night'?0xffdca9:0xffffff);
    occupied.sunlit.color.copy(occupied.color);
    occupied.sunlit.emissive.setHex(modern?0xffdda9:0xf2ac56);
    occupied.sunlit.emissiveIntensity=intensity;
  };
}

export function districtElevations(parent){
  const stages=elevationStages(parent);
  let result;
  do result=stages.next();while(!result.done);
  return result.value;
}

function scheduleSlice(run){
  if(typeof requestIdleCallback==='function')requestIdleCallback(run,{timeout:50});
  else setTimeout(run,16);
}

// A direct southern link must be complete on first paint. Crossing the
// avenue later should never build the whole quarter in a movement frame.
export function streamElevations(parent,redraw=()=>{},schedule=scheduleSlice){
  let initial=true,stages,update,modern,light,camera;
  function step(deadline){
    const budget=deadline && !deadline.didTimeout?Math.min(2,deadline.timeRemaining()-1):2;
    const end=performance.now()+budget;
    do{
      const result=stages.next();
      if(result.done){
        stages=null;
        update=result.value;
        update(modern,light,camera);
        redraw();
        return;
      }
    }while(performance.now()<end);
    schedule(step);
  }
  return (civic,setting,view)=>{
    if(update)return update(civic,setting,view);
    if(!stages && view.position.z<=1800){
      initial=false;
      return;
    }
    if(initial){
      update=districtElevations(parent);
      return update(civic,setting,view);
    }
    modern=civic;
    light=setting;
    camera=view;
    if(!stages){
      stages=elevationStages(parent);
      schedule(step);
    }
  };
}
