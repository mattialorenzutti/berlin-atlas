import * as THREE from 'three';
import {boulevardBlocks,bx,bz} from './boulevard-plan.js';
import {boulevardFronts,boulevardProfile} from './boulevard-fronts.js';

// Setbacks are in trace pixels. Each entry describes solid roof ranges only.
// E11 is the February block. The separately documented Tamms study replaces it.
export const eastStudies={
  E01:{fronts:[['north',205,347,'keel'],['west',343,226,'keel']],roofs:[
    ['hip',344.2,207,348.4,249,3.6],['attic',355.5,231,363,238,2.7]],courts:['stone','stone']},
  E02:{fronts:[['west',343,295,'ledge'],['east',411,301,'ledge']],roofs:[
    ['saw',344,264,347.7,334,2.6],['saw',372,283,404,287.5,2.2],['saw',372,315.5,404,320,2.2]],courts:['stone','stone','stone','lawn']},
  E03:{fronts:[['south',413,394,'loggia'],['west',343,388,'loggia']],roofs:[
    ['attic',363,365,414,372,4.1],['lantern',376,384.5,403,389.4,4.9],['attic',433.5,375,445.5,394,3.5]],courts:['stone','stone','stone','stone','stone','stone','stone','stone']},
  E04:{fronts:[['south',351,430,'pavilion']],roofs:[
    ['hip',422,338,439,350,8.2],['lantern',427,342,434,347,2.3,5.5]],courts:[]},
  E05:{fronts:[['west',343,474,'order'],['north',454,372,'order'],['south',495,373,'order']],roofs:[
    ['attic',364.2,458.2,379.8,490.8,6.2],['gable',365.5,460,379.5,490,4.1,6.2],['hip',344,461,348.7,488,4.5],['hip',400.4,461,406,489,4.5]],courts:['basin','basin']},
  E06:{fronts:[['west',343,563,'library'],['north',538,374,'library']],roofs:[
    ['lantern',364.6,544,378.3,584,6.2],['saw',345,543,364,550.4,3.4],['saw',379.5,543,404.5,550.4,3.4]],courts:['grid','grid']},
  E07:{fronts:[['north',635,374,'gallery'],['west',343,652,'gallery']],roofs:[
    ['gable',345,636,403,644.4,5],['attic',362,645,378,657,3.4],['lantern',365,646,375,656,1.9,3.4]],courts:['lawn','lawn']},
  E08:{fronts:[['west',343,736,'arcade'],['south',790,349,'arcade']],roofs:[
    ['hip',343.7,681,347.4,789,3.8],['attic',348,735,355,770,2.7],['hip',348.6,736,354.4,769,3.7,2.7]],courts:['stone']},
  E09:{fronts:[['north',679,383,'service'],['east',400,738,'service']],roofs:[
    ['hip',364.6,681,370.6,788.5,3.6],['saw',371,707,398.5,717.4,4.9],['saw',371,755,398.5,767.5,3.8]],courts:['grid','stone','grid','stone']},
  E10:{fronts:[['south',838,386,'stair'],['south',861,350,'stair'],['west',343,825,'stair']],roofs:[
    ['attic',344,803,394.5,836.5,4.1],['terrace',362,807,392,832,5.9,4.1],['lantern',366,814,388,825,7.2,10],['attic',344,838.5,373.8,846.8,3.2],['attic',344,849,356.5,859.5,2.3]],courts:[]},
  E11:{fronts:[['south',850,428,'forum'],['west',401,823,'forum']],roofs:[
    ['attic',393,845,419.8,849.3,4.5],['attic',442.2,845,459,849.3,4.5],['attic',420,839,442,849.3,5.4],['lantern',423,839.5,439,848.3,3.4,5.4],['hip',402.4,802.4,459.5,808.6,3.6]],courts:['basin']},
  E12:{fronts:[['south',870,487,'pylons'],['west',469,835,'pylons']],roofs:[
    ['attic',470.3,849,482.6,868.4,7.7],['attic',498.2,849,510.6,868.4,7.7],['hip',482.9,851,497.8,869,4.1]],courts:['lawn']},
  E13:{fronts:[['west',343,928,'spine'],['north',896,361,'spine']],roofs:[
    ['attic',357.6,897,365.4,912,8.1],['hip',343.8,908.5,348.5,952,4.1],['gable',361.6,916,367.5,951,5.1],['attic',354.2,959,369.7,973.8,2.9]],courts:['stone','lawn']},
  E14:{fronts:[['north',922,437,'arcade'],['west',393,945,'arcade']],roofs:[
    ['hip',394.4,923.1,484.5,928.4,3.8],['lantern',424.6,929,431.4,961.5,4.3],['lantern',452.6,929,459.4,961.5,4.3],['attic',394.4,962.6,484.5,967.5,2.7]],courts:['lawn','basin','lawn']},
  E15:{fronts:[['west',493,937,'sills'],['north',899,502,'sills']],roofs:[
    ['gable',493.7,900.5,497.6,971.5,3.9],['attic',499,901,510,912.5,5.7],['terrace',498,951,510,971.5,3.4]],courts:['grid']},
  E16:{fronts:[['west',376,1000,'gateway'],['north',984,390,'gateway'],['north',982,450,'gateway']],roofs:[
    ['hip',376.8,985,404.4,989.5,4.5],['attic',405.7,977,414.3,1015.8,6.3],['attic',428.8,983,461,989.4,4.8],['terrace',460.2,996,485.6,1015.8,3.5]],courts:['basin','stone']}
};

function roofMesh(w,d,h,hip){
  // The ridge runs along the longer axis. Four planar slopes avoid a
  // triangulated skirt along the recessed walls of the existing ranges.
  const across=Math.min(w,d),length=Math.max(w,d);
  const end=hip?Math.min(across*.46,length*.27):0;
  const points=[[-length/2,0,-across/2],[length/2,0,-across/2],
    [length/2,0,across/2],[-length/2,0,across/2],[-length/2+end,h,0],[length/2-end,h,0]];
  const triangles=[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0];
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(triangles.flatMap(i=>points[i]),3));
  mesh.computeVertexNormals();
  const uv=triangles.flatMap(i=>[points[i][0]/3,(points[i][2]+points[i][1])/3]);
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return w<d?mesh.rotateY(Math.PI/2):mesh;
}

function sawtooth(w,d,h){
  const a=[-w/2,0,-d/2],b=[w/2,0,-d/2];
  const c=[w/2,h,d/2],e=[-w/2,h,d/2];
  const baseRight=[w/2,0,d/2],baseLeft=[-w/2,0,d/2];
  const roof=new THREE.BufferGeometry();
  roof.setAttribute('position',new THREE.Float32BufferAttribute([
    ...a,...e,...b, ...b,...e,...c,
    ...a,...baseLeft,...e, ...b,...c,...baseRight
  ],3));
  roof.computeVertexNormals();
  return roof;
}

function buildRoof([kind,l,t,r,b,height,lift=0],base,{box,metal,glass}){
  const x=(bx(l)+bx(r))/2,z=(bz(t)+bz(b))/2;
  const w=bx(r)-bx(l),d=bz(b)-bz(t),y=base+lift;
  if(kind==='hip' || kind==='gable'){
    const hip=kind==='hip';
    const across=Math.min(w,d),span=Math.max(w,d);
    const ridge=span-(hip?2*Math.min(across*.46,span*.27):0)-.4;
    metal(roofMesh(w,d,height,hip),x,y,z,hip?.76:.89);
    metal(new THREE.BoxGeometry(w>=d?ridge:.25,.23,w>=d?.25:ridge),
      x,y+height-.02,z,hip?.95:1.04);
    box(x,y+.08,z,w,.15,d,.94);
    return;
  }
  const slab=(w,h,d,dy,tone)=>box(x,y+dy,z,w,h,d,tone);
  if(kind==='lantern'){
    slab(w,height*.23,d,height*.115,.9);
    const windowY=height*.23+height*.36;
    for(const side of [-1,1]){
      glass(new THREE.BoxGeometry(w*.95,height*.69,.14),x,y+windowY,z+side*d*.476,.43);
      glass(new THREE.BoxGeometry(.14,height*.69,d*.95),x+side*w*.476,y+windowY,z,.43);
      const count=Math.max(3,Math.ceil(Math.max(w,d)/5));
      const span=Math.max(w,d);
      for(let i=0;i<count;i++){
        const offset=(i/(count-1)-.5)*(span-.7);
        if(w>=d)box(x+offset,y+windowY,z+side*d*.488,.32,height*.74,.4,.75);
        else box(x+side*w*.488,y+windowY,z+offset,.4,height*.74,.32,.75);
      }
    }
    metal(roofMesh(w,d,Math.min(w,d)*.115,true),x,y+height*.92,z,.91);
    return;
  }
  if(kind==='saw'){
    const longX=w>=d;
    const span=longX?w:d;
    const count=Math.max(2,Math.round(span/9));
    const pitch=span/count;
    for(let i=0;i<count;i++){
      const shift=span*(i+.5-count/2)/count;
      const px=x+(longX?shift:0),pz=z+(longX?0:shift);
      const width=longX?d:w;
      const tallSide=pitch/2-.15;
      const angle=longX?Math.PI/2:0;
      const cap=sawtooth(width,pitch,height);
      metal(cap.rotateY(angle),px,y,pz,.8);
      const pane=new THREE.BoxGeometry(width*.94,height*.96,.12).rotateY(angle);
      glass(pane,px+(longX?tallSide:0),y+height*.48,pz+(longX?0:tallSide),.48);
      const frame=new THREE.BoxGeometry(width,.22,.3).rotateY(angle);
      metal(frame,px+(longX?tallSide:0),y+height*.93,pz+(longX?0:tallSide),.98);
    }
    return;
  }
  slab(w,height*.86,d,height*.43,kind==='terrace'?.75:.93);
  slab(w,height*.15,d,height*.93,1.12);
  if(kind==='terrace'){
    slab(w-1,.17,d-1,height+.07,.59);
    for(const side of [-1,1]){
      box(x,y+height+.48,z+side*(d/2-.24),w,.92,.48,.92);
      box(x+side*(w/2-.24),y+height+.48,z,.48,.92,d-.96,.92);
    }
    return;
  }
  const longX=w>=d;
  const pitches=Math.max(2,Math.floor(Math.max(w,d)/6.5));
  for(let i=1;i<pitches;i++){
    const offset=(i/pitches-.5)*Math.max(w,d);
    for(const side of [-1,1]){
      if(longX)glass(new THREE.BoxGeometry(1.15,height*.34,.1),x+offset,y+height*.49,z+side*(d/2+.04),.27);
      else glass(new THREE.BoxGeometry(.1,height*.34,1.15),x+side*(w/2+.04),y+height*.49,z+offset,.27);
    }
  }
}

const elevations={
  // span (bays), rhythm, shaft, clearance, projection, cornice height
  keel: [5,2,.85,9.5,1.12,2.15],
  ledge: [11,2,.62,9.6,.82,1.45],
  loggia: [9,1,.63,9.8,1.36,2.65],
  pavilion: [5,1,1.02,9.5,1.2,3.2],
  order: [9,1,.85,9.8,2.1,3.75],
  library: [11,1,.8,9.8,1.25,2.9],
  gallery: [13,2,.58,9.7,1.5,2.6],
  arcade: [13,1,.65,9.5,1.08,2.3],
  service: [7,3,.74,9.5,.71,1.5],
  stair: [9,2,1.08,9.6,1.47,3.1],
  forum: [13,1,.88,9.8,1.77,3.8],
  pylons: [9,2,.95,9.55,1.38,2.1],
  spine: [7,2,.76,9.5,1.12,1.8],
  sills: [9,3,.52,9.5,1.08,2],
  gateway: [7,1,.95,9.6,1.6,3.2]
};
const normals={north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]};

export function eastFacade(block,[side,line,along]){
  const [nx,nz]=normals[side];
  const [x,z]=nx?[bx(line),bz(along)]:[bx(along),bz(line)];
  return boulevardFronts(block).find(face=>{
    const sin=Math.sin(face.angle),cos=Math.cos(face.angle);
    return face.role!=='court' && nx*sin+nz*cos>.999
      && Math.abs((x-face.x)*sin+(z-face.z)*cos)<.01
      && Math.abs((x-face.x)*cos-(z-face.z)*sin)<face.length/2;
  });
}

function decorateFacade(block,face,kind,{add,bronze},relief){
  const {x,z,angle,length,h,role,entry}=face;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const profile=boulevardProfile(block);
  const inset=Math.min(1.5,length*.15);
  const run=length-2*inset;
  let count=Math.max(1,Math.round(run/(profile==='public'?6.6:5.7)));
  if(entry && count%2===0)count++;
  const step=run/count,storeys=Math.max(3,Math.round((h-10)/5));
  const scale=h/(10+5*storeys);
  const [bays,rhythm,shaft,clearance,depth,crown]=elevations[kind];
  const span=Math.min(count,bays)*step;
  const q0=(count-Math.min(count,bays)-(count>bays && (count-bays)%2?1:0))/2;
  const centre=(q0+(Math.min(count,bays)-count)/2)*step;
  const set=(geometry,u,y,offset,tone,finish=add)=>finish(geometry.rotateY(angle),
    x+cos*u+sin*offset,y,z-sin*u+cos*offset,tone);
  const trim=(u,y,offset,w,h,d,tone,finish)=>set(new THREE.BoxGeometry(w,h,d),u,y,offset,tone,finish);

  // The top lip stays above the original cornice. The lower string courses
  // run between the generic windows, which remain in the scene.
  trim(centre,h+1.12,.36,span+.6,.58,1.65,1.15,relief.add);
  trim(centre,h+1.65,.30,span,.72,.97,.9,relief.add);
  trim(centre,clearance*scale,depth*.27,span,kind==='ledge'?.93:.46,depth,1.12,relief.add);

  // An upper shadow joint and a contrasting plinth set off the approaches.
  // Keep both bands in the masonry above and below the ordinary windows.
  const lightStone=['keel','loggia','order','gallery','arcade'].includes(kind);
  const baseTone=lightStone?.86:.73;
  trim(centre,.67,.20,span,.30,.52,baseTone,relief.add);
  trim(centre,h+.56,.39,span,.29,1.02,lightStone?1.06:.84,relief.add);
  if(['ledge','sills','gallery','stair'].includes(kind)){
    for(let i=1;i<storeys;i++){
      trim(centre,(10+5*i)*scale,.25,span,.46,1.0,i%2?.92:1.1);
    }
  }

  const paired=['order','forum','gateway'].includes(kind);
  const pillared=paired || ['pavilion','loggia','library','gallery'].includes(kind);
  for(let j=q0;j<=q0+Math.min(count,bays);j+=rhythm){
    const u=(j-count/2)*step;
    // Keep the end pier inside the trimmed run, even on a short return.
    const width=Math.min(step*.27,shaft);
    const start=pillared?9.65*scale:.56;
    const top=h-.75;
    if(kind==='arcade'){
      trim(u,4.9*scale,.33,width,8.7*scale,1.0,.93,relief.add);
      trim(u,8.25*scale,.52,width*1.4,.59,1.26,1.1);
    }else if(pillared){
      const offset=depth*.52;
      set(new THREE.CylinderGeometry(width*.43,width*.53,top-start,9),u,(top+start)/2,offset,1.16,relief.add);
      trim(u,start+.23,offset,width*1.36,.46,depth*.76,1.12);
      trim(u,top+.1,offset,width*1.48,.47,depth*.75,1.12);
    }else{
      trim(u,(top+start)/2,.34,width,top-start,depth*.7,.94,relief.add);
      trim(u,top-.45,.42,width*1.42,.74,depth*.83,1.13);
    }
  }

  // Arched surrounds flank the ordinary lower panes. Starting the curve
  // above the lintel preserves both glazing and the lower entry transoms.
  if(kind==='arcade' || kind==='gallery'){
    for(let i=0;i<Math.min(count,bays);i+=kind==='arcade'?1:2){
      const u=centre+(i-(Math.min(count,bays)-1)/2)*step;
      if(entry && Math.abs(u)<step*.25)continue;
      const r=step*.33;
      const arch=new THREE.TorusGeometry(r,.11,4,10,Math.PI);
      arch.scale(1,(2.25*scale)/r,1.35);
      set(arch,u,7.06*scale,.54,1.14);
      trim(u,9.12*scale,.62,.32,.6,.41,1.18);
    }
  }

  if(kind==='order' || kind==='pavilion' || kind==='gateway'){
    const crestWidth=Math.min(span,kind==='order'?24:17);
    const profile=new THREE.Shape();
    profile.moveTo(-crestWidth/2,0);
    profile.lineTo(crestWidth/2,0);
    profile.lineTo(0,crown);
    profile.closePath();
    const g=new THREE.ExtrudeGeometry(profile,{depth:1.6,bevelEnabled:false});
    set(g,centre,h+1.95,-.72,1.05,relief.add);
    trim(centre,h+2.5,.92,crestWidth*.26,.31,.23,1.14);
    if(kind==='order'){
      trim(centre,h+3,.95,1.35,.9,.28,.8);
      for(const side of [-1,1])trim(centre+side*2.1,h+2.87,.94,1.45,.29,.18,1.2);
    }
    trim(centre,h+2.05,.28,crestWidth+.36,.45,1.95,1.14);
  }else if(kind==='stair' || kind==='pylons'){
    for(const side of [-1,1]){
      const u=centre+side*span*.36;
      const width=Math.min(8,span*.18);
      trim(u,h+2.24,.17,width,1.88,1.72,1.05,relief.add);
      trim(u,h+3.3,.18,width-.8,.53,1.8,1.15);
    }
  }else if(kind==='library' || kind==='forum' || kind==='loggia'){
    const width=Math.min(span*.61,34);
    trim(centre,h+1.75+crown/2,.22,width,crown,1.3,1.05,relief.add);
    trim(centre,h+1.8+crown,.31,width+.7,.48,1.72,1.17);
    for(let i=-2;i<=2;i++){
      const u=centre+i*width/6;
      const panelWidth=width*(kind==='library'?.13:.09);
      const panelHeight=crown*(kind==='loggia'?.60:.44);
      trim(u,h+1.85+crown/2,.95,panelWidth,panelHeight,.18,kind==='forum'?.89:.63,
        kind==='forum'?bronze:add);
    }
  }else if(kind==='arcade' && block.name==='E14'){
    // Break the square-front arcade into three ranges, recalling the three courts.
    const width=Math.min(span*.18,8);
    for(const side of [-1,0,1]){
      const u=centre+side*span*.30;
      trim(u,h+2.32,.23,width,1.3,1.32,1.04,relief.add);
      trim(u,h+3.06,.24,width+.36,.28,1.52,1.15,relief.add);
    }
  }else if(role==='street'){
    for(const side of [-1,1]){
      trim(centre+side*span*.31,h+2.1,.22,Math.min(5.5,span*.13),.75,1.15,1.08);
    }
  }
}

function innerCourt(ring,kind,{box,drum}){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
  const x=Math.min(...xs)+w/2,z=Math.min(...zs)+d/2;
  const width=w-3.2,depth=d-3.2;
  if(kind==='stone'){
    box(x,.53,z,width,.1,depth,.57);
    if(width>17 && depth>17)box(x,.60,z,width*.56,.06,depth*.56,.69);
    return;
  }
  if(kind==='basin'){
    box(x,.53,z,width,.1,depth,.67);
    const radius=Math.min(width,depth)*.26;
    drum(x,.71,z,radius,.36,.92,24);
    drum(x,.885,z,radius*.87,.045,.42,24);
    drum(x,1.18,z,radius*.09,.65,.97,12);
    return;
  }
  const grid=kind==='grid';
  for(const i of [-1,1])for(const j of [-1,1]){
    box(x+i*width*.257,.56,z+j*depth*.257,width*.42,.16,depth*.42,grid?.48:.34);
    if(grid || width<16 || depth<16)continue;
    drum(x+i*width*.3,.78,z+j*depth*.3,1.8,.48,.86,12);
  }
}

export function buildEast({add,box,drum,metal=add,bronze=metal,glass=add,tamms=false,structure,relief}){
  const render={add,box,drum,metal,bronze,glass};
  for(const block of boulevardBlocks){
    const study=eastStudies[block.name];
    if(!study || (tamms && block.name==='E11'))continue;
    for(const roof of study.roofs)buildRoof(roof,block.h,structure??render);
    for(const front of study.fronts){
      const face=eastFacade(block,front);
      if(face)decorateFacade(block,face,front[3],render,relief??render);
    }
    for(const [i,court] of block.holes.entries())innerCourt(court,study.courts[i],render);
  }
}
