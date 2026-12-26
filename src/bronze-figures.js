import * as T from 'three';
import {workshop,bronzeHead} from './pylon-sculpture.js';

// Work at a common scale of roughly eight metres per standing figure.
// Separate metal accents survive transfer to the unlit atlas and glTF.
const inlay=0xc69c52;
function sculpt(bronze,gilt){
  const model=workshop();
  const {pieces,oval,limb,loft,stroke}=model;
  function head(sign,x,y,z,k,tilt){
    bronzeHead(sign,g=>{
      g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
      pieces.push({g:g.scale(k,k,k).rotateX(tilt).rotateY(sign*.29).translate(x,y,z)});
    });
  }
  function arm(shoulder,elbow,hand,weight=1){
    const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const joint=(point,r)=>oval(...point,r*weight,r*weight,r*weight);
    joint(shoulder,.39);
    const upper=between(shoulder,elbow,.43),lower=between(elbow,hand,.28);
    limb(shoulder,upper,.36*weight,.33*weight);
    limb(upper,elbow,.33*weight,.225*weight);
    joint(elbow,.234);
    limb(elbow,lower,.22*weight,.27*weight);
    limb(lower,hand,.27*weight,.128*weight);
    limb(between(elbow,hand,.78),between(elbow,hand,.85),.198*weight,.188*weight,inlay);
    oval(...hand,.196*weight,.29*weight,.148*weight);
    for(let i=0;i<4;i++){
      const offset=i-1.5,rise=.181-.034*Math.abs(i-1);
      oval(hand[0]+offset*.083*weight,hand[1]+rise*weight,hand[2]+.069*weight,
        .054*weight,.192*weight,.081*weight,-.082*offset);
    }
    const side=Math.sign(hand[0]-elbow[0])||1;
    oval(hand[0]+side*.161*weight,hand[1]+.036*weight,hand[2]+.083*weight,
      .081*weight,.176*weight,.09*weight,-side*.49);
  }
  function finish(x,y,z,angle,k=1){
    for(const {g,tint} of pieces){
      g.scale(k,k,k).rotateY(angle).translate(x,y,z);
      (tint===inlay?gilt:bronze).push(g);
    }
  }
  return {head,arm,oval,limb,loft,stroke,finish};
}

export function bearer(bronze,gilt,s,x,z){
  const {head,arm,oval,limb,loft,stroke,finish}=sculpt(bronze,gilt);
  oval(0,.18,0,3.63,.33,2.76);
  for(const k of [-1,1]){
    const up=k===s;
    const hip=[k*.78,3.66,.08],knee=[1.64*k,up?2.94:1.06,up?1.78:1.09];
    const ankle=[k*1.9,.91,up?1.12:-1.65];
    const calf=[k*1.77,up?2.08:1.04,up?1.31:.1];
    limb(hip,knee,1,.66);
    oval(...knee,.7,.69,.74);
    limb(knee,calf,.56,.64);
    limb(calf,ankle,.64,.34);
    oval(...ankle,.39,.43,.41);
    oval(ankle[0],.6,ankle[2]+(up?.36:-.25),.48,.33,.95);
    for(let j=0;j<4;j++)oval(ankle[0]+(j-1.5)*.19,.53,ankle[2]+(up?1.08:-1.04),.12,.15,.24);
    arm([k*1.41,6.08,.46],[k*2.76,5.55,1.28],[k*2.36,8.38,.42],1.65);
  }
  const fold=(a,j)=>1+.117*Math.cos(12*a+j*.5)+.035*Math.cos(19*a-j*.63);
  // The garment flows over the lower knee and down the back of the plinth.
  loft([[.35,-s*.56,-.6,1.35,1.4],[1.68,-s*.78,-.32,1.38,1.35],
    [2.9,-s*.37,.16,1.64,1.46],[3.68,0,.24,1.52,1.21],[4.06,0,.26,1.19,.97]],52,fold);
  loft([[3.54,0,.2,1.16,.9],[4.22,0,.25,1.07,.83],[4.9,s*.06,.38,1.24,.88],
    [5.57,s*.09,.59,1.64,1],[6.16,0,.51,1.63,.99],[6.52,0,.53,1.29,.86],
    [6.9,0,.83,.68,.56]],36,(a,j)=>s>0?1+.04*fold(a,j)*Math.sin(12*a):1);
  oval(0,4,.21,1.24,.18,1.04,0,inlay);
  for(let j=0;j<4;j++)stroke([[-1.29*s,6.44-j*.14,.95],[-.72*s,5.84-j*.24,1.53],
    [.31*s,5.37-j*.29,1.57],[1.2*s,5.11-j*.23,.84]],.104);
  if(s<0){
    // Atlas. Raised shoulders and a bare ribcage emerge from the mantle.
    for(const k of [-1,1]){
      oval(k*.68,5.82,1.21,.74,.45,.32,-k*.19);
      oval(k*1.38,5.96,.88,.41,.56,.36,-k*.38);
      oval(k*.58,4.99,1.14,.49,.5,.18,k*.24);
    }
  }
  if(s>0){
    // Tellus. Gathered mantle across the raised knee and a veil behind the face.
    loft([[.34,.22,.26,2.51,2.05],[1.4,.35,.51,2.36,1.96],
      [2.88,.55,1,1.92,1.69],[3.51,.44,.7,1.64,1.42],[4.01,0,.21,1.24,1.01]],56,fold);
    loft([[5.51,0,-.1,1.66,.93],[6.46,0,.06,1.19,.87],
      [7.32,.02,.71,.89,.85],[7.85,.02,1,.78,.67],[8.09,0,1,.45,.49]],36,fold);
    for(let j=0;j<4;j++){
      stroke([[1.36-j*.45,2.89,1.81+j*.16],[1.26-j*.52,2.13,2.1+j*.08],
        [.91-j*.52,1.3,2.27-j*.12],[.76-j*.53,.56,2.12-j*.12]],.069);
    }
    for(const k of [-1,1])for(let j=0;j<3;j++){
      stroke([[k*.39,7.93,1.41],[k*(.73+.08*j),7.33,1.15],
        [k*(.89+.08*j),6.69,.95],[k*(1.1+.11*j),6.23,1.11]],.093);
    }
  }
  head(-s,0,6.47,1.1,s>0?1.14:1.26,s>0?.28:.51);
  finish(x,12.13,z,-s*.17);
}

// Off-axis stances and twisted hems give each bronze dancer a distinct silhouette.
export function chariotFigure(bronze,gilt,x,y,z,rotation,index){
  const driver=index<0,s=index%2?-1:1;
  const {head,arm,oval,loft,stroke,finish}=sculpt(bronze,gilt);
  const stride=driver?.64:.78+.22*Math.sin(index*2);
  for(const k of [-1,1]){
    const foot=k*stride,step=k===s?.41:-.34;
    oval(foot,.14,step+.22,.25,.16,.51);
    loft([[.13,foot,step,.18,.21],[.59,foot,step,.16,.19],
      [1.23,foot*.77,step-.09,.29,.32],[1.86,.58*k,.2+step,.24,.27],
      [2.23,.61*k,.32+step,.31,.34],[3.05,k*.5,.1,.45,.49],[3.88,k*.36,0,.46,.52]],12);
  }
  const hem=driver?2.64:.47;
  loft([[hem,-s*.39,-.24,driver?1.06:1.59,.87],[hem+.23,-s*.36,-.16,driver?1.07:1.55,.94],
    [3.19,-s*.19,.11,1,.84],[3.72,-s*.13,0,.91,.68],[4.39,0,.04,.63,.48],
    [4.62,0,.03,.65,.52],[5.43,s*.08,.08,.96,.65],[5.98,s*.05,0,1.04,.52],
    [6.3,s*.1,0,.47,.39]],42,(a,j)=>1+(.128-j*.011)*Math.cos(a*10+j*.46*s));
  oval(0,4.49,.05,.74,.133,.58,0,inlay);
  for(let i=0;i<3;i++)stroke([[-.87*s,6.06,.29],[0,5.57-i*.17,.75],[.78*s,5.18-i*.15,.32]],.072);
  const lift=driver?0:.52*Math.cos(index*1.44);
  arm([-.93*s,5.87,0],[-1.65*s,6.9,.26],[-1.17*s,7.76+lift,.78],.88);
  arm([.94*s,5.91,0],[1.91*s,5.24+lift,.51],driver?[1.25*s,4.98,1.48]:[2.97*s,5.86+lift,.21],.92);
  head(s,.12*s,6.18,.04,1.12,-.11);
  if(!driver)oval(-.19*s,7.28,-.61,.33,.35,.29);
  finish(x,y,z,rotation,driver?1:.5);
}
