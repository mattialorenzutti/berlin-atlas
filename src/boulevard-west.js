import * as THREE from 'three';
import {boulevardBlocks,bx,bz} from './boulevard-plan.js';
import {boulevardFronts,boulevardProfile} from './boulevard-fronts.js';
import {openingFronts} from './boulevard-openings.js';
import {eastPavilions,rimplFront} from './boulevard-squares.js';

// Edge numbers follow the February trace. Roof dimensions use the trace's
// original u,v coordinates, so each volume can be compared with its courts.
// Roof rows give [left, north, right, south, rise, cap].
const designs={
  W01:{edges:[0,1,2,3],order:'paired',datum:.55,tone:1.16,
    roofs:[[258,153,274,176,10,'hip'],[255,184,258,243,3,'saw'],[260,233,271,236,2.1,'flat']]},
  W02:{edges:[0,2,3],order:'belt',datum:.31,tone:1.07,
    roofs:[[240,265,255,288,9,'hip'],[261,269,274,273,5,'hip'],[257,277,259,330,3.8,'ridge'],[249,334,272,336,3,'flat']]},
  W03:{edges:[0,1,2],order:'piers',datum:.57,tone:1.19,
    roofs:[[245,350,248,373,5.1,'saw'],[272,351,276,379,6.2,'hip']]},
  W04:{edges:[1,2,4,5,6,8,9],order:'pilasters',datum:.72,tone:1.13,
    roofs:[[228,392,237,417,8.3,'flat'],[267,392,275,415,5.4,'flat'],[267,453,275,472,5.4,'flat'],[239,425,243,442,2.9,'saw']]},
  W05:{edges:[2,4,6,10],order:'rustic',datum:.36,tone:1.14,
    roofs:[[231,495,258,505,6.8,'flat'],[254,534,260,543,5,'hip'],[225,535,231,553,8.8,'hip']]},
  W06:{edges:[1,2,5,8,10],order:'paired',datum:.52,tone:1.18,
    roofs:[[242,560,257,572,4,'flat'],[266,567,275,579,7.3,'hip'],[266,645,275,657,7.3,'hip'],[231,622,255,626,3.8,'saw']]},
  W07:{edges:[3,4,5,6],order:'fins',datum:.4,tone:1.04,
    roofs:[[224,730,246,752,8.5,'saw'],[193,686,222,691,5,'ridge'],[198,725,218,735,4,'saw'],[251,745,260,752,3.6,'flat'],[263,695,266,750,4.5,'ridge']]},
  W08:{edges:[0,1,5,6,7],order:'canopy',datum:.41,tone:1.2,
    roofs:[[171,755,195,780,7.8,'saw'],[220,760,271,763,4.8,'ridge'],[271,766,275,789,6.1,'flat']]},
  W09:{edges:[1,2,3,4,5],order:'arcades',datum:.32,tone:1.13,
    roofs:[[165,835,177,850,10,'hip'],[178,830,194,836,4,'hip'],[172,809,175,824,3.1,'flat']]},
  W10:{edges:[0,1,2,5],order:'rustic',datum:.58,tone:1.16,
    roofs:[[221,802,274,805,4.2,'ridge'],[272,811,275,849,4.9,'flat'],[249,856,257,870,4,'flat']]},
  W11:{edges:[0,1,4,5,6,7],order:'loggia',datum:.28,tone:1.11,
    roofs:[[175,921,185,930,5.4,'flat'],[197,935,201,969,4.7,'hip'],[162,935,164,964,3.6,'ridge']]},
  W12:{edges:[0,1,2,3],order:'pilasters',datum:.68,tone:1.17,
    roofs:[[247,902,257,917,4.1,'flat'],[251,935,255,964,3.2,'ridge'],[218,963,271,968,3.4,'hip']]},
  W13:{edges:[0,5,6,7],order:'returns',datum:.46,tone:1.12,
    roofs:[[168,1008,218,1012,3.5,'ridge'],[195,989,215,1006,6.4,'hip'],[251,980,255,1006,4.8,'flat']]}
};

function localSurface(x,z,angle,add,metal,glass){
  const s=Math.sin(angle),c=Math.cos(angle);
  const place=(geometry,u,y,offset,tone,sink=add)=>{
    sink(geometry.rotateY(angle),x+c*u+s*offset,y,z-s*u+c*offset,tone);
  };
  const box=(u,y,offset,w,h,d,tone,sink)=>{
    place(new THREE.BoxGeometry(w,h,d),u,y,offset,tone,sink);
  };
  const drum=(u,y,offset,r,h,tone)=>{
    place(new THREE.CylinderGeometry(r*.86,r,h,10),u,y,offset,tone);
  };
  return {place,box,drum,metal,glass};
}

function frontage(block,face,design,sinks,relief){
  const {x,z,angle,length,h,role,entry}=face;
  if(length<9)return;
  const {box,place,metal}=localSurface(x,z,angle,sinks.add,sinks.metal,sinks.glass);
  const {box:course,drum:shaft}=localSurface(x,z,angle,relief.add,relief.metal,relief.glass);
  const {order,datum,tone}=design;
  const profile=boulevardProfile(block);
  const floors=Math.max(3,Math.round((h-10)/5));
  const scale=h/(10+5*floors);
  const inset=Math.min(1.5,length*.15);
  const run=length-2*inset;
  const pitch=profile==='public'?6.6:6;
  let count=Math.max(1,Math.round(run/pitch));
  if(entry && count%2===0)count++;
  const step=run/count;

  // The shaft intervals coincide with the stone between the existing bays.
  // The horizontal bands pass through the spandrels, above or below glazing.
  course(0,h-5.03*scale,.51,length-.9,datum,1.1,tone);
  course(0,h+1.58,.14,length-.85,.42,1.94,tone);
  if(order==='belt' || order==='rustic' || order==='canopy'){
    for(let i=0;i<floors-1;i++){
      box(0,(10+5*i)*scale,.39,length-.85,datum*.7,.8,tone);
    }
  }
  if(order==='rustic'){
    for(const y of [1.57,2.26,2.98]){
      for(const side of [-1,1]){
        const opening=entry?2.8:0;
        const width=(length-.9)/2-opening;
        box(side*(opening+width/2),y,.17,width,.19,.36,.85);
      }
    }
  }
  if(order==='canopy'){
    course(0,8.82*scale,.84,run*.84,.63,2,tone);
    course(0,9.19*scale,.84,run*.84,.18,2.12,.98);
    for(let i=1;i<count;i+=2)box((i-count/2)*step,8.22*scale,.77,.43,.76,1.75,1.07);
  }
  if(order==='arcades'){
    // An archivolt over each existing ground-storey opening, preserving
    // its closed glazing and the taller entrance bay.
    for(let i=0;i<count;i++){
      if(entry && i===(count-1)/2)continue;
      const u=(i-(count-1)/2)*step;
      const r=Math.min(1.5,step*.235);
      place(new THREE.TorusGeometry(r,.16,5,10,Math.PI),u,6.7*scale,.63,tone);
      box(u,6.75*scale+r,.74,.34,.48,.41,tone);
    }
  }
  for(let i=1;i<count;i++){
    const u=(i-count/2)*step;
    if(order==='paired' && i%3===0){
      for(const side of [-1,1]){
        const q=u+side*Math.min(.38,step*.065);
        shaft(q,18.9*scale,.86,.25,17.8*scale,tone);
        box(q,9.74*scale,.78,.52,.48,1.08,tone);
        box(q,28.05*scale,.78,.57,.62,1.16,tone);
      }
    }
    if(order==='pilasters' || order==='piers' || order==='fins' || order==='loggia'){
      const thin=order==='fins';
      const tall=order==='pilasters';
      const low=order==='loggia';
      const start=low?1.45:9.65*scale;
      const end=low?8.62*scale:tall?h-3.5:h-5;
      const width=Math.min(thin?.37:tall?1.02:.81,step*.16);
      if(low)shaft(u,(start+end)/2,.9,width*.53,end-start,tone);
      else course(u,(start+end)/2,.4+width/3,width,end-start,width+.23,tone);
      if(!thin){
        const depth=low?1.9:1.2;
        box(u,start,.62,width+.25,.43,depth,.98);
        box(u,end,.66,width+.46,.52,depth,tone);
      }
    }
    if(order==='returns' && (i===1 || i===count-1)){
      for(const y of [8.5,13.5,18.5,23.5])box(u,y*scale,.69,1.32,3.95*scale,1.18,tone);
    }
    if(i%3===0 && (order==='piers' || order==='fins' || order==='rustic')){
      box(u,h-1.92,.74,.65,.88,.28,.82,metal);
    }
  }
}

function taperedRoof(w,h,d,topWidth,topDepth){
  const geometry=new THREE.BoxGeometry(w,h,d);
  const vertices=geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
    if(vertices.getY(i)>0)vertices.setXYZ(i,vertices.getX(i)*topWidth,h/2,vertices.getZ(i)*topDepth);
  }
  const roof=geometry.toNonIndexed();
  roof.computeVertexNormals();
  return roof;
}

function roofRange(row,h,tone,{add,box,metal,glass}){
  const [left,north,right,south,rise,cap]=row;
  const x=(bx(left)+bx(right))/2,z=(bz(north)+bz(south))/2;
  const w=bx(right)-bx(left),d=bz(south)-bz(north);
  const mainHeight=rise*(cap==='flat'?1:.58);
  const y=h+mainHeight;
  box(x,(h+y)/2,z,w,mainHeight,d,tone*.91);
  if(cap==='flat'){
    box(x,y+.17,z,w,.34,d,tone);
    const long=w>d;
    const count=Math.min(12,Math.max(1,Math.round((long?w:d)/4.5)));
    for(const side of [-1,1]){
      const angle=long?(side===1?0:Math.PI):side*Math.PI/2;
      const face=localSurface(x+(long?0:side*w/2),z+(long?side*d/2:0),angle,add,metal,glass);
      for(let i=0;i<count;i++){
        const u=(i-(count-1)/2)*(long?w:d)/count;
        face.box(u,h+mainHeight*.52,.015,Math.min(1.9,(long?w:d)/count*.52),mainHeight*.45,.06,.25,glass);
        face.box(u,h+mainHeight*.31,.13,2,.15,.26,tone);
      }
    }
    metal(new THREE.BoxGeometry(w*.88,.18,d*.82),x,y+.42,z,.63);
    return;
  }
  const crown=rise-mainHeight;
  if(cap==='saw'){
    const long=w>d;
    const count=Math.min(6,Math.max(2,Math.round((long?w:d)/8)));
    const along=(long?w:d)/count;
    const across=long?d:w;
    const profile=new THREE.Shape();
    profile.moveTo(-along/2,0);
    profile.lineTo(along/2,0);
    profile.lineTo(along/2,crown);
    profile.closePath();
    for(let i=0;i<count;i++){
      const u=(i-(count-1)/2)*along;
      const roof=new THREE.ExtrudeGeometry(profile,{depth:across,bevelEnabled:false}).translate(0,0,-across/2);
      if(!long)roof.rotateY(-Math.PI/2);
      metal(roof,x+(long?u:0),y,z+(long?0:u),.68);
      for(const side of [-1,1]){
        const bayWidth=across*.36;
        const transom=new THREE.BoxGeometry(.055,crown*.48,bayWidth);
        if(!long)transom.rotateY(-Math.PI/2);
        glass(transom,x+(long?u+along/2+.025:side*across*.23),y+crown*.4,
          z+(long?side*across*.23:u+along/2+.025),.33);
      }
    }
    return;
  }
  const long=w>d;
  const taper=cap==='hip'?.68:.93;
  metal(taperedRoof(w,crown,d,long?taper:.17,long?.17:taper),x,y+crown/2,z,cap==='hip'?.57:.72);
  for(let i=0;i<Math.min(11,Math.floor(Math.max(w,d)/6));i++){
    const u=(i+.5)*6-Math.max(w,d)/2;
    metal(new THREE.BoxGeometry(long?.18:w*.12,.085,long?d*.12:.18),
      x+(long?u:0),h+rise+.037,z+(long?0:u),.86);
  }
}

// These are arrangements of yards already open in the trace. The index
// selects one documented void per block and the motif sets out its paving.
const yardStudies={
  W01:[2,'service'], W02:[2,'service'], W03:[0,'cross'],
  W04:[0,'quadrants'], W05:[1,'axial'], W06:[2,'cross'],
  W07:[0,'beds'], W08:[2,'service'], W09:[0,'quadrants'],
  W10:[1,'axial'], W11:[1,'quadrants'], W12:[0,'beds'], W13:[0,'axial']
};

function fitYard(block,box,drum){
  const [index,motif]=yardStudies[block.name];
  const ring=block.holes[index];
  const xs=ring.map(point=>point[0]),zs=ring.map(point=>point[1]);
  const [left,right]=[Math.min(...xs),Math.max(...xs)];
  const [north,south]=[Math.min(...zs),Math.max(...zs)];
  const x=(left+right)/2,z=(north+south)/2;
  const w=right-left,d=south-north;
  // Each selected hole is rectangular. Leave a service walk around the
  // new paving and keep the relief well below the courtyard windows.
  if(motif==='service'){
    for(let i=-2;i<=2;i++)box(x+i*w*.126,.535,z,w*.11,.08,d*.62,.81);
    return;
  }
  if(motif==='cross'){
    box(x,.55,z,w*.68,.1,2.1,.92);
    box(x,.557,z,2.1,.1,d*.69,.92);
    drum(x,.64,z,Math.min(w,d)*.12,.22,.94,16);
    drum(x,.775,z,Math.min(w,d)*.108,.08,.65,16);
    return;
  }
  if(motif==='axial'){
    for(const side of [-1,1])box(x+side*w*.18,.535,z,1.3,.08,d*.64,.9);
    for(let i=-1;i<=1;i++)box(x,.562,z+i*d*.2,w*.28,.13,d*.11,.77);
    return;
  }
  const rows=motif==='quadrants'?[-1,1]:[0];
  for(const side of [-1,1])for(const row of rows){
    const cx=x+side*w*.206,cz=z+row*d*.208;
    const depth=rows.length===2?d*.285:d*.6;
    box(cx,.62,cz,w*.304,.26,depth,.86);
    box(cx,.776,cz,w*.275,.052,depth-1,.43);
  }
}

function gatePavilions({add,metal,glass},structure){
  for(const {name,start,end} of eastPavilions){
    const {h}=boulevardBlocks.find(block=>block.name===name);
    const z=bz((start+end)/2),w=bz(end)-bz(start);
    const edge=bx(277),d=bx(277)-bx(259),x=edge-d/2;
    const {box:panel,place}=localSurface(edge,z,Math.PI/2,add,metal,glass);
    const pitch=(w-3)/9;
    for(let i=-4;i<=4;i++){
      const u=i*pitch;
      const r=pitch*.35;
      const path=new THREE.Shape();
      path.moveTo(-r,0);path.lineTo(r,0);path.absarc(0,4.4,r,0,Math.PI);path.closePath();
      place(new THREE.ShapeGeometry(path,8),u,.5,.16,.28,glass);
      panel(u,3,.31,.15,5,.27,.94);
      panel(u,4.8,.28,2*r,.19,.22,1.06);
      for(let level=0;level<5;level++){
        const y=10.48+level*(h-11)/5;
        panel(u,y,.14,2.54,3.74,.36,1.12);
        panel(u,y,.36,1.85,3,.15,.32,glass);
        panel(u,y,.46,.12,3.1,.17,.98);
        panel(u,y-1.67,.43,2.78,.24,.7,1.13);
      }
    }
    for(const y of [7.67,h-2.95,h+.36])panel(0,y,.36,w,.82,1.5,1.12);
    for(const s of [-1,1])panel(s*(w/2-.87),h/2,.43,1.48,h,1.06,1.07);
    // A tall arcaded attic, a separate projecting cornice and a low hip.
    structure.box(x,h+4.2,z,d-.86,8.4,w-.86,1.04);
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const wide=Math.abs(Math.sin(a))>.5;
      const run=(wide?w:d)-.86,offset=((wide?d:w)-.86)/2;
      const face=localSurface(x+Math.sin(a)*offset,z+Math.cos(a)*offset,a,add,metal,glass);
      for(let j=-4;j<=4;j++){
        const u=j*(run-3)/9;
        face.box(u,h+4,.1,2.04,4.95,.29,.32,glass);
        face.box(u,h+1.5,.24,2.54,.38,.58,1.1);
      }
      for(const y of [h+1,h+7.72,h+8.48])face.box(0,y,.1,run+.7,.43,1.12,1.12,structure.add);
    }
    structure.metal(taperedRoof(d-.32,4.85,w-.32,.13,.18),x,h+11.1,z,.65);
    for(const s of [-1,1])for(const t of [-1,1]){
      const u=x+s*(d/2-1.6),v=z+t*(w/2-1.6);
      structure.box(u,h+9.4,v,1.53,2.85,1.53,1.15);
      structure.metal(new THREE.CylinderGeometry(.12,.23,7,8),u,h+14.14,v,.66);
    }
  }
}

export function buildWest({add,box,drum,metal=add,glass=add,structure,relief}){
  const sinks={add,box,drum,metal,glass};
  gatePavilions(relief??sinks,structure??sinks);
  for(const block of boulevardBlocks){
    const design=designs[block.name];
    if(!design)continue;
    fitYard(block,box,drum);
    for(const roof of design.roofs)roofRange(roof,block.h,design.tone,structure??sinks);
    const generic=boulevardFronts(block);
    for(const index of design.edges){
      if(rimplFront(block.name,index) || openingFronts.some(front=>front.name===block.name && front.edge===index))continue;
      const [x,z]=block.outer[index],[u,v]=block.outer[(index+1)%block.outer.length];
      const face=generic.find(f=>f.role!=='court' && Math.hypot(f.x-(x+u)/2,f.z-(z+v)/2)<.005);
      if(face)frontage(block,face,design,sinks,relief??sinks);
    }
  }
}
