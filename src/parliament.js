import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {masonryUV} from './reichstag-stone.js';
import {courtRoofFinishes} from './court-roofs.js';
import {relief} from './plaza-light.js';
import {surface} from './street.js';
import {limestone,bronzeMap} from './architectural-finishes.js';
import {AXIS_ORIGIN,AXIS_ANGLE,WALLOT} from './alignment.js';
import {parliament,rotundaZ} from './square.js';

// Plate 8, Speer / Brinkmann 1940. The drawing runs from left to right
// along u (north to south here), with depth v measured from the west front.
const west=parliament.x-parliament.w/2,north=parliament.z-parliament.d/2;
const stone=0xd9cebb,trim=0xf0e5d1,base=0xb6a892,shadow=0x827763;
const bronze=0x735539,glass=0x354751,lead=0x667373,gold=0xc29b61;
const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);
const dx=WALLOT.x-AXIS_ORIGIN.x,dz=WALLOT.z-AXIS_ORIGIN.z;
export const wallotLocal={x:dx*cos-dz*sin,z:dx*sin+dz*cos,angle:WALLOT.angle-AXIS_ANGLE};
// The middle pavilion of Wallot's model projects to local Z = −67.5 m.
// Fit the end plane to that wall, including the small difference in rotation.
export const linkX=wallotLocal.x-Math.sin(wallotLocal.angle)*67.5-1;
export function linkEnd(x){
  return wallotLocal.z-67.5/Math.cos(wallotLocal.angle)-(x-wallotLocal.x)*Math.tan(wallotLocal.angle);
}
export const bays=[-1,1].flatMap(s=>Array.from({length:13},(_,j)=>103+s*(15.8+j*6.12)));

export function newReichstag(model=new T.MeshBasicMaterial({vertexColors:true})){
  const group=new T.Group(),shell=new T.Group(),plan=new T.Group();
  group.name='Großdeutscher Reichstag · 1940';
  shell.name='Envelope';plan.name='Principal floor · interpretive section';
  group.add(shell,plan);
  const map=limestone(),entries=[],roof=courtRoofFinishes();
  const textures={stone:map,bronze:bronzeMap(),lead:roof(1942,true).map,wood:surface('wood')};
  // Keep the facade's survey coordinates while assigning a finish to each
  // component. Lit rooms are selected once per opening, never per pixel.
  const materials=new Map();
  function finishFor(kind){
    if(materials.has(kind))return materials.get(kind);
    const pane=kind==='glass'||kind==='window'||kind==='link',metal=kind==='bronze'||kind==='lead';
    const ink=new T.MeshBasicMaterial({vertexColors:true,map:textures[kind]??null,
      side:pane?T.DoubleSide:T.FrontSide});
    ink.name='Reichstag 1940 · '+kind;
    ink.sunlit=new T.MeshStandardMaterial({vertexColors:true,map:ink.map,side:ink.side,
      roughness:pane ? .23 : metal ? (kind==='lead' ? .55 : .33) : .78,
      metalness:metal ? .65 : 0,...(kind==='stone'?relief(map,.043):{})});
    ink.sunlit.userData.nightKind=kind==='window'?'chamberWindow':kind==='link'?'wallotLink':'chamberExterior';
    materials.set(kind,ink);
    return ink;
  }
  const parts=new Map();
  function add(g,u,y,v,color,link=false){
    const part=g.index?g.toNonIndexed():g;
    part.translate(west+v,y,north+u);
    const rgb=new Float32Array(part.attributes.position.count*3),c=new T.Color(color);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    part.setAttribute('color',new T.BufferAttribute(rgb,3));
    let kind='stone';
    if(color===glass){
      const entry=Math.abs(u-103)<10 && v<4;
      const occupied=Math.sin(Math.round(u)*77+Math.round(y)*41+Math.round(v)*13)>.27;
      kind=link?'link':y>3 && (entry||occupied)?'window':'glass';
    }else if(color===bronze||color===gold)kind='bronze';
    else if(color===lead)kind='lead';
    else if(color===0x733829||color===0x573327)kind='wood';
    // Preserve the cylinder's angular parameter before merging. Rounding
    // to complete courses puts both ends of the rotunda on the same joint.
    if(kind==='stone'||kind==='lead'){
      const radius=g.type==='CylinderGeometry' ?
        (g.parameters.radiusTop+g.parameters.radiusBottom)/2:0;
      masonryUV(part,radius,kind==='lead'?10:8);
    }
    if(!parts.has(kind))parts.set(kind,[]);
    parts.get(kind).push(part);
  }
  function box(u,y,v,w,h,d,c=stone,angle=0){
    add(new T.BoxGeometry(d,h,w).rotateY(angle),u,y,v,c);
  }
  function drum(u,y,v,r,h,c=stone,n=24){
    add(new T.CylinderGeometry(r,r,h,n),u,y,v,c);
  }
  function batch(parent,name){
    const masonry=new T.Mesh(mergeGeometries(parts.get('stone')),finishFor('stone'));
    masonry.name=name;
    parent.add(masonry);
    entries.push({mesh:masonry,ink:masonry.material});
    for(const [kind,items] of parts){
      if(kind==='stone')continue;
      const ink=finishFor(kind);
      const mesh=new T.Mesh(mergeGeometries(items),ink);
      mesh.name=name+' · '+kind;
      masonry.add(mesh);
      entries.push({mesh,ink});
    }
    parts.clear();
  }
  function column(u,v,foot,top,r){
    const h=top-foot;
    box(u,foot+.26,v,2.65*r,.52,2.65*r,base);
    drum(u,foot+.62,v,1.19*r,.22,trim);
    add(new T.CylinderGeometry(.86*r,r,h-1.52,20),u,foot+.73+(h-1.52)/2,v,stone);
    drum(u,top-.76,v,.955*r,.15,bronze);
    add(new T.CylinderGeometry(1.2*r,.9*r,.36,20),u,top-.51,v,trim);
    box(u,top-.17,v,2.55*r,.34,2.55*r,trim);
  }

  // Main floor plate. A cut in the east elevation exposes the circular link.
  const spans=[[0,128,0,66],[128,166,0,14],[166,206,0,66],[128,166,27,39]];
  for(const [a,b,l,r] of spans){
    box((a+b)/2,1.85,(l+r)/2,b-a,2.7,r-l,base);
    box((a+b)/2,3.26,(l+r)/2,b-a,.12,r-l,trim);
  }
  drum(146,1.91,33,12,2.82,base,60);
  for(const u of bays){
    box(u,1.86,-.05,2.94,1.14,.17,shadow);
    box(u,1.86,-.15,2.51,.81,.1,glass);
    for(const k of [-1,0,1])box(u+k*.66,1.86,-.23,.08,.83,.1,bronze);
  }
  for(let i=0;i<18;i++){
    const h=(18-i)*.18;
    box(103,h/2+.12,-.16-i*.32,21.6,h,.32,trim);
  }
  batch(group,'Stylobate and central stair');

  // West elevation. Thirteen openings either side of the three-bay entrance.
  box(103,16,8.3,206,25.4,11.4);
  for(const u of bays){
    if(Math.abs(north+u-rotundaZ)<7)continue;
    for(const k of [-1,1]){
      box(u+k*1.95,8.87,2.11,.18,10.62,.73,trim);
      box(u+k*1.95,15.07,-.29,.36,.58,.82,trim);
    }
    box(u,13.9,2,3.92,.3,.79,trim);
    // Separate lintel and sill profiles from the window's dark reveal.
    box(u,14.09,1.73,4.17,.13,.97,base);
    box(u,3.56,1.94,3.88,.18,1.14,trim);
    box(u,8.9,2.45,3.96,10.65,.43,shadow);
    box(u,8.9,2.17,3.43,10.19,.24,glass);
    for(const k of [-1,0,1])box(u+k*1.26,8.9,2,.105,10.2,.13,bronze);
    for(const y of [5.6,11.9])box(u,y,1.99,3.48,.17,.19,bronze);
    for(const s of [-1,1])column(u+s*2.15,.96,3.32,14.45,.63);
    box(u,26.61,-.18,4.8,.54,.41,base);
    for(const y of [17.62,22.68]){
      box(u,y,-.07,3.18,4.18,.21,shadow);
      box(u,y,-.21,2.51,3.62,.12,glass);
      box(u,y,-.32,.13,3.67,.14,bronze);
      for(const s of [-1,1])box(u+s*1.51,y,-.26,.31,4.24,.54,trim);
      box(u,y-2.1,-.4,3.57,.24,.96,trim);
      box(u,y+2.08,-.25,3.49,.26,.56,stone);
    }
  }
  for(const s of [-1,1]){
    box(103+s*52,21.4,1.4,82,14.2,2.8);
    const u=103+s*97.4;
    box(u,15.56,.83,11.2,24.5,4.6);
    box(u,15.4,-1.51,7.75,20.1,.17,base);
    box(u,15.4,-1.64,6.8,19.21,.21,stone);
    for(const k of [-1,1])box(u+k*4.5,15.3,-1.68,.78,22,.55,trim);
    box(u,7.45,-1.82,4.2,4.2,.37,shadow);
    add(new T.CylinderGeometry(1.72,1.72,.32,32).rotateZ(Math.PI/2),u,7.46,-2.09,bronze);
    for(let j=0;j<8;j++){
      add(new T.BoxGeometry(.11,.095,3).rotateX(j*Math.PI/8),u,7.46,-2.31,gold);
    }
    add(new T.TorusGeometry(1.63,.075,6,32).rotateY(Math.PI/2),u,7.46,-2.32,gold);
    add(new T.SphereGeometry(.44,12,6),u,7.46,-2.34,bronze);
  }
  for(const y of [3.52,14.65,20.19,25.17,26.03,27.65,28.37]){
    const d=y>25?4.45:3.28;
    for(const s of [-1,1])box(103+s*57,y,2.58-d/2,92,y===14.65 ? .74 : .43,d,trim);
  }
  for(let j=0;j<3;j++){
    const u=103+(j-1)*6.45;
    box(u,13.97,2.42,5.71,21.21,.45,shadow);
    for(const s of [-1,1]){
      box(u+s*1.26,8.68,2.1,2.46,10.67,.42,bronze);
      for(const y of [6.35,10.91])box(u+s*1.26,y,1.85,1.96,3.98,.16,glass);
      box(u+s*.28,5.5,1.69,.12,1.53,.22,gold);
    }
    box(u,19.95,2.12,4.94,8.62,.21,glass);
    box(u,19.95,1.92,.24,8.68,.29,bronze);
  }
  for(const x of [-9.675,-3.225,3.225,9.675]){
    for(const [a,b] of [[3.32,14.48],[15.24,25.49]])column(103+x,-.74,a,b,.98);
  }
  for(const y of [14.86,25.9,27.9])box(103,y,.18,22.36,.83,5.46,trim);
  for(const y of [15.31,25.47,27.47])box(103,y,-2.5,22.15,.13,.29,base);
  for(let i=-9;i<=9;i++)box(103+i*1.14,27.42,-2.52,.47,.43,.48,trim);
  for(let j=-8;j<=8;j++){
    box(103+j*12.55,29.34,.36,1.24,1.72,1.83,stone);
    box(103+j*12.55,30.26,.36,1.67,.26,2.1,trim);
  }
  for(let i=-32;i<=32;i++)box(103+i*3.13,27.06,-.29,.76,.87,1.17,trim);
  // Vestibule at the transverse gallery, facing the rotunda.
  box(146,11.65,.52,11,16.66,1,shadow);
  for(let j=-2;j<=2;j++){
    box(146+j*2,9.4,-.08,1.86,12,.24,glass);
    box(146+j*2+.94,9.4,-.24,.1,12,.14,bronze);
  }
  box(146,15.66,-.24,11,.46,.44,trim);
  for(const s of [-1,1]){
    box(146+s*5.1,9.35,-.3,.38,12.1,.66,trim);
    box(146+s*1.05,5.05,-.33,.065,1.26,.12,gold);
  }
  for(let j=-2;j<=2;j++){
    for(const y of [3.65,7.25,13.8])box(146+j*2,y,-.25,1.91,.16,.18,bronze);
    box(146+j*2,4.11,-.26,1.78,.81,.12,bronze);
  }
  batch(shell,'West elevation · 13 + 3 + 13');

  // Envelope behind the street front. Secondary elevations are inferred.
  for(const [a,b,l,r] of [spans[0],spans[2]]){
    const u=(a+b)/2,w=b-a;
    box(u,16,40,w,25.4,52);
    for(const [y,h,over,c] of [[3.58,.48,.35,trim],[14.65,.73,.62,trim],[25.45,.73,.51,trim],
      [27.94,1.01,.89,trim],[28.85,.44,.92,trim],[29.22,.34,-.62,lead]]){
      box(u,y,33,w+over*2,h,66+over*2,c);
    }
    for(const side of [-1,1]){
      box(u,29.85,33+side*32.48,w,.99,1.04);
      box(u+side*(w/2-.48),29.85,33,1.05,.99,64);
    }
    for(const end of [a,b])for(let j=0;j<10;j++){
      const v=5.55+j*6.08;
      if(end===206 && Math.abs(west+v-linkX)<6.6)continue;
      for(const [y,h] of [[9,8.9],[17.6,3.58],[22.6,3.58]]){
        box(end,y,v,.24,h,2.7,glass);
        box(end,y,v,.45,h,.14,bronze);
        box(end,y-h/2-.18,v,.94,.33,3.17,trim);
      }
    }
    for(let i=0;i<=Math.floor(w/6);i++){
      const x=a+i*w/Math.floor(w/6);
      box(x,14.56,66.24,1.03,21.3,.54,stone);
      for(const y of [4,14,24.93])box(x,y,66.39,1.54,.43,.83,trim);
    }
    for(let i=0;i<Math.floor(w/6);i++){
      const x=a+(i+.5)*w/Math.floor(w/6);
      for(const [y,h] of [[9,9.1],[17.6,3.55],[22.64,3.55]]){
        box(x,y,66,2.83,h,.36,glass);
        box(x,y,66.21,.18,h,.17,bronze);
        box(x,y-h/2-.16,66.2,3.22,.31,.82,trim);
      }
    }
  }
  box(147,29,7,38,.84,14,lead);
  box(147,29.78,.55,38,1.1,1.1);
  box(147,16,33,38,25.4,12);
  box(147,29,33,38,.81,13,lead);
  drum(146,16,33,12,25.4,stone,64);
  for(const [y,r,h,c] of [[4,12.4,.64,trim],[24.7,12.52,.81,trim],[27,12.8,.75,trim],[28.8,12.75,.64,trim],[29.23,12.16,.25,lead],[29.9,6,.99,bronze]])drum(146,y,33,r,h,c,64);
  // Thin sheet folds on the two rear roofs stop inside the parapets.
  for(const [a,b] of [[0,128],[166,206]]){
    for(let u=a+2;u<b-1;u+=1.65)box(u,29.415,33,.055,.085,63.6,lead);
  }
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    if(Math.abs(Math.cos(a))<.54)continue;
    const u=146+12*Math.sin(a),v=33+12*Math.cos(a);
    box(u,14.5,v,1.95,17,.54,glass,-a);
    box(u,14.5,v,.15,17,.86,bronze,-a);
    for(const y of [9.1,14.5,19.9])box(u,y,v,1.98,.125,.68,bronze,-a);
    for(const y of [5.83,23.17])box(u,y,v,2.38,.31,1.04,trim,-a);
    for(const side of [-1,1]){
      box(u+side*1.07*Math.cos(a),14.5,v-side*1.07*Math.sin(a),.16,17.1,.74,trim,-a);
    }
  }
  for(const [u,v,w,d] of [[45,33,53,37],[104,33,32,44],[186,48,21,18]]){
    box(u,29.77,v,w,1, d,base);
    box(u,30.4,v,w-1,.35,d-1,lead);
    for(let k=-3;k<=3;k++)box(u,30.65,v+k*(d-2)/7,w-.77,.22,.16,bronze);
    for(let k=-2;k<=2;k++)box(u+k*(w-2)/5,30.65,v,.18,.22,d-.82,bronze);
  }
  batch(shell,'Rear ranges and rotunda');

  // Open section through the principal storey. Keep the exterior removable
  // rather than filling the rotunda and chamber with office courtyards.
  const wall=(u,v,w,d)=>box(u,5.64,v,w,4.64,d,stone);
  for(const u of [1,127,167,205])for(const v of [14,52])wall(u,v,1.32,28);
  // Main entrance, lateral stairs and south antechamber. The join is
  // above this cut plane, so it remains independent of the hall layout.
  for(const u of [93,113])wall(u,5,1.1,8);
  for(const u of [96.4,103,109.6])box(u,3.38,5,5.4,.11,7.8,base);
  for(const v of [8,58])for(const u of [31,42,53,64]){
    box(u,3.36,v,10.8,.07,.21,bronze);
  }
  for(const u of [64,186]){
    const w=u===64?128:40;
    wall(u,65.32,w,1.36);
    if(u===64){
      wall(46,1,92,1.6);
      wall(121,1,14,1.6);
    }else wall(u,1,w,1.6);
  }
  wall(147,1,38,1.6);
  wall(147,13.43,38,1.13);
  for(const v of [27.5,38.5]){
    wall(131.5,v,7,1.04);
    wall(161,v,10,1.04);
  }
  for(const v of [5.9,60.1])for(const u of [11,25,74,83,121,170,196])wall(u,v,1.1,9.4);
  for(const v of [9,57])for(const u of [77,122]){
    for(let j=0;j<10;j++)box(u+j*.42,3.42+j*.145,v,.42,.22+j*.29,5.9,base);
  }
  for(const u of bays)column(u,2.95,3.32,7.95,.66);
  for(const v of [9,57])for(const u of [8,14,20,26,32,38,44,50,56,62,68,74,80])
    column(u,v,3.32,7.95,.62);
  for(const v of [17,49])wall(32,v,30,1.2);
  for(const v of [22,44])wall(16,v,1.27,11);
  box(19,3.9,33,5.28,1.16,20,shadow);
  box(21,4.78,33,1.53,1.12,8.64,bronze);
  box(21,5.41,33,1.85,.21,9.02,gold);
  // Curved rows fan out from the rostrum. Aisles divide the benches.
  function arc(u,v,r,y,h,depth,start,end,n,color){
    for(let j=0;j<n;j++){
      const a=start+(j+.5)*(end-start)/n;
      box(u+r*Math.cos(a),y,v+r*Math.sin(a),depth,h,2*r*Math.tan(Math.abs(end-start)/(2*n))+.025,color,a);
    }
  }
  for(let i=0;i<11;i++){
    const radius=9+i*2.74;
    const height=.16*(i+1);
    for(let k=-3;k<3;k++){
      const step=Math.asin(Math.min(.82,14/radius))/3;
      const start=k*step+.018,end=(k+1)*step-.018;
      arc(21,33,radius,3.32+height/2,height,2.78,start,end,3,base);
      const count=Math.max(2,Math.round(radius*(end-start)/1.12));
      for(let j=0;j<count;j++){
        const a=start+(end-start)*(j+.5)/count,span=radius*(end-start)/count;
        box(21+radius*Math.cos(a),3.72+height,33+radius*Math.sin(a),.73,.78,span*.91,0x733829,a);
        box(21+(radius+.35)*Math.cos(a),4.26+height,33+(radius+.35)*Math.sin(a),.13,.57,span*.94,0x573327,a);
      }
      arc(21,33,radius-.49,4.09+height,.14,.51,start,end,3,bronze);
    }
  }
  for(const sign of [-1,1]){
    arc(47,33,16,5.64,4.64,1.24,sign*.13,sign*1.57,20,stone);
    arc(47,33,20,5.64,4.64,1.08,sign*.13,sign*1.57,20,stone);
  }
  for(let j=-5;j<=5;j++){
    const a=j*Math.PI/10;
    if(j)wall(47+20*Math.cos(a),33+20*Math.sin(a),1.86,1.86);
  }
  for(const v of [10,56]){
    for(let j=0;j<6;j++)column(89+j*5.25,v,3.32,7.98,.65);
    for(const u of [85,119])wall(u,v,1.5,18);
  }
  for(const u of [89,115.25])for(let j=1;j<8;j++)column(u,10+5.75*j,3.32,7.98,.65);
  for(const v of [13,53])box(102.1,3.36,v,20,.08,.28,bronze);
  for(const u of [92.1,112.1])box(u,3.36,33,.28,.08,40,bronze);
  for(const a of [Math.PI/2,Math.PI*1.5]){
    arc(146,33,11.54,5.64,4.64,.92,a-.97,a+.97,20,stone);
    arc(146,33,6.61,3.37,.1,.37,a-1.57,a+1.57,32,bronze);
  }
  for(let j=0;j<12;j++){
    const a=(j+.5)*Math.PI/6;
    column(146+8.52*Math.cos(a),33+8.52*Math.sin(a),3.32,7.96,.5);
  }
  for(const u of [174,181,188,195,202])for(const v of [21,45,52,59])column(u,v,3.32,7.96,.59);
  for(const v of [16,48])wall(186,v,38,1.01);
  for(const u of [178,197])for(const v of [22,42])wall(u,v,1,10);
  batch(plan,'Chamber, peristyle and vestibule · interpretation');

  // A reversible, elevated link. No cuts to the historic fabric.
  const start=north+parliament.d;
  function bridge(y,w,h,c){
    const g=new T.BoxGeometry(w,h,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)<0?start:linkEnd(linkX+p.getX(i)));
    g.computeVertexNormals();
    add(g,-north,y,linkX-west,c,true);
  }
  for(const s of [-1,1]){
    box(206.4,12,linkX-west+s*6.64,1.01,10.8,.88,trim);
    box(206.25,3.7,linkX-west+s*5.91,.82,6.4,.96,base);
  }
  box(206.53,17.62,linkX-west,1.28,.66,14.86,trim);
  bridge(7.24,12.8,1.1,base);
  bridge(7.92,13.4,.31,trim);
  bridge(11.79,11.5,7.44,glass);
  bridge(15.71,12.8,.42,trim);
  bridge(16.5,13.51,1.18,stone);
  bridge(17.25,13.65,.33,lead);
  // Continuous fascia and subdivided transoms, kept above the clear path.
  for(const x of [-5.83,5.83]){
    const depth=linkEnd(linkX+x)-start;
    for(const y of [7.46,15.94,16.92])
      box(206+depth/2,y,linkX-west+x*1.14,depth,.12,.27,bronze);
  }
  const linkBays=3;
  for(const s of [-1,1]){
    const x=linkX+s*5.82,end=linkEnd(x);
    for(let j=0;j<=linkBays;j++){
      const u=start+.48+(end-start-.96)*j/linkBays-north;
      box(u,11.82,x-west,.61,7.72,.79,trim);
      for(const y of [8.39,15.2])box(u,y,x-west,.98,.52,1.02,base);
      if(j<linkBays){
        const pitch=(end-start-.96)/linkBays;
        const centre=u+pitch/2;
        box(centre,11.82,x-west,.13,7.42,.19,bronze);
        box(centre,9.25,x-west,pitch,.12,.23,bronze);
        for(const offset of [-.36,.36])
          box(centre+offset*pitch,14.53,x-west,.085,1.7,.2,bronze);
      }
    }
    box((start+end)/2-north,13.64,x-west,end-start,.18,.32,bronze);
  }
  batch(group,'Conjectural link to Wallot');
  function cutaway(open){
    plan.visible=open;shell.visible=!open;
  }
  function finish(textured,year=1942){
    const aged=year===2026;
    const colors=aged
      ? {stone:0xe5e1d8,bronze:0x88b8ad,lead:0xc5d6d9,window:0xb4c6ce,glass:0xb4c6ce,link:0xd0e0e6}
      : {stone:0xfff4e1,bronze:0xffe9ce,window:0xe0e1d9,glass:0xe0e1d9,link:0xece3d5};
    for(const [kind,ink] of materials){
      if(kind==='lead'){
        const sheet=roof(year,true);
        ink.map=ink.sunlit.map=sheet.map;
        ink.sunlit.roughness=sheet.sunlit.roughness;
        ink.sunlit.metalness=aged?.38:.65;
      }
      if(kind==='bronze'){
        ink.sunlit.roughness=aged?.54:.33;
        ink.sunlit.metalness=aged?.42:.65;
      }
      if(kind==='glass'||kind==='window'||kind==='link')ink.sunlit.roughness=aged?.19:.29;
      ink.color.set(colors[kind]??0xffffff);
      ink.sunlit.color.copy(ink.color);
    }
    for(const {mesh,ink} of entries)mesh.material=textured?ink:model;
  }
  cutaway(false);
  return {group,cutaway,finish};
}
