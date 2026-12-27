import * as THREE from 'three';
import {wingPanel} from './army-relief.js';

// Local envelope derived from the two parallel ranges on the Ullstein plan.
// The existing ranges leave a 149 m court, narrower than Kuo's 160 m variant.
export const tower={x:-370.5,z:1570,w:56,d:40,h:128,custom:'OKH'};
export const obelisk={x:-370.5,z:1218,w:12,d:12};
export const memorial={x:-148,z:1276,w:86,d:250,h:75,custom:'Soldatenhalle'};
export const memorialPiers=Array.from({length:18},(_,j)=>({x:-82.9,z:1178.55+j*9.7,w:5,d:4.95}));
const stair={x:-64,z:1261,d:166,rise:.15,run:.48,count:28};
export function memorialFloor(x,z){
  if(x< -86 || x>stair.x || Math.abs(z-stair.z)>stair.d/2)return null;
  return .3+stair.rise*Math.min(stair.count,Math.ceil((stair.x-x)/stair.run));
}

// Small profiles sit on the existing solids. The stone and metal go through
// the boulevard's separate relief and close-detail distance bands.
export function memorialFinishes({relief,detail}){
  const bronze=(x,y,z,w,h,d,t)=>relief.bronze(new THREE.BoxGeometry(w,h,d),x,y,z,t);
  const bronzeDetail=(x,y,z,w,h,d,t)=>detail.bronze(new THREE.BoxGeometry(w,h,d),x,y,z,t);
  for(let i=1;i<memorialPiers.length;i++){
    const v=(memorialPiers[i-1].z+memorialPiers[i].z)/2;
    for(const s of [-1,1]){
      const u=v+s*1.18;
      bronze(-84.30,11,u,.10,12.96,2.30,.68);
      for(const y of [8,14]){
        bronze(-84.18,y,u,.12,5.31,1.85,.83);
        bronzeDetail(-84.11,y,u,.04,5.08,1.61,.73);
      }
      bronzeDetail(-84.055,6.3,v+s*.24,.23,1.37,.11,1.30);
      for(const y of [5.55,11,16.45])bronzeDetail(-84.20,y,u,.15,.12,2.17,1.08);
    }
    // Recessed bronze screen continues the vertical bays above the doors.
    for(const s of [-1,1])bronze(-84.02,38.85,v+s*1.98,.15,40.9,.13,.74);
    for(const y of [25,39,53])bronze(-84.025,y,v,.14,.14,4.47,.86);
  }
  for(const {z:v} of memorialPiers){
    for(const s of [-1,1]){
      const u=v+s*1.3;
      for(const [y,w,h,t] of [[6.75,4.68,.22,.91],[7,4.57,.25,1.14],
        [59.12,4.56,.24,.96],[59.88,4.73,.23,1.17]]){
        relief.box(-82.9,y,u,w,h,2.1,t);
      }
      for(let y=9.2;y<58;y+=3.02){
        detail.add(new THREE.PlaneGeometry(2.07,.045).rotateY(Math.PI/2),-80.686,y,u,.78);
      }
    }
  }
  for(const s of [-1,1]){
    const v=1261+s*97;
    for(const [y,depth,height,tone] of [[5.8,.30,.22,1.12],[59.65,.38,.25,.9],[60.19,.48,.23,1.13],[64.12,.36,.20,.9]]){
      relief.box(-46.93,y,v,depth,height,24,tone);
    }
    for(const y of [32.99,42.99])relief.box(-46.98,y,v,.84,.19,20.1,1.17);
    for(let i=-1;i<=1;i++){
      detail.box(-47.957,11,v+i*5.85,.20,8.5,.035,.79);
    }
  }
  for(let i=0;i<stair.count;i++){
    const top=.3+(i+1)*stair.rise;
    const x=stair.x-i*stair.run;
    detail.box(x-.035,top-.045,stair.z,.074,.06,stair.d,.91);
  }
}

export function armyCommand({add,box}){
  const {x,z}=tower;
  // Kuo fig. 44. Five vertical axes, fifteen office floors and a recessed crown.
  box(x,59,z,54,118,38);
  for(const [y,w,d,b,t] of [[1.6,58,42,3.2,.77],[17,56,40,1.7,1.16],
    [19,55,39,1,1.12],[103,55,39,1.3,1.12],[118,56,40,2,1.17],
    [121,53,37,4,.91],[123.6,57,41,1.4,1.16],[126,52,36,4,.93]]){
    box(x,y,z,w,b,d,t);
  }
  // Narrow projecting stone collars, kept below the model height.
  for(const [level,w,d,h] of [[4,56,40,.47],[15.6,55,39,.48],[101.9,55,39,.5],
    [116.7,55,39,.55],[122.82,55,39,.48],[127.72,53,37,.55]]){
    box(x,level,z,w,h,d,1.14);
  }
  for(const s of [-1,1]){
    for(const across of [false,true]){
      const face=(u,y,v,w,b,d,t)=>across?box(x+s*(27+v),y,z+u,d,b,w,t):box(x+u,y,z+s*(19+v),w,b,d,t);
      // On the short sides the three-bay rhythm is conjectural.
      const n=across?1:2;
      const edge=across?19:27;
      for(const side of [-1,1]){
        const u=side*(edge-1.56);
        face(u,60,.19,2.14,112,.51,1.08);
        for(const level of [4.5,15,20.2,101.4,104.1,116]){
          face(u,level,.38,2.54,.48,.87,1.15);
        }
        face(side*(5*n+4.36),61,.23,.45,82,.76,.81);
      }
      for(const level of [17.5,103.65,117.25]){
        face(0,level,.85,edge*2+2,.23,.36,1.19);
      }
      face(0,61,.08,n*10+6,82,.24,.78);
      for(let k=-n;k<=n;k++){
        const u=k*5;
        for(let j=0;j<15;j++){
          const y=22.85+j*5.45;
          face(u,y,.3,2.66,3.9,.28,.13);
          face(u,y-2,.5,3.13,.36,.86,1.16);
          face(u,y,.52,.12,3.88,.16,.74);
          face(u,y+.91,.53,2.65,.11,.18,.82);
          face(u,y+2.03,.49,3.12,.2,.65,1.11);
        }
        // Long jambs tie the fifteen storeys together as vertical strips.
        for(const j of [-1,1]){
          face(u+j*1.51,61,.43,.31,82,.83,1.1);
          face(u+j*1.54,9.6,.38,.31,10.7,.88,1.11);
        }
        face(u,110.5,.38,3.1,11,.9,.19);
        face(u,110.5,.9,.19,11,.2,.81);
        face(u,113.36,.93,3.1,.2,.24,.81);
        face(u,9,.67,.2,11,.21,.83);
        face(u,12.4,.71,2.86,.22,.21,.73);
        face(u,9,.28,2.86,11,.66,.2);
        for(const sign of [-1,1])face(u+sign*1.86,110.5,.67,.72,12,1.62,1.17);
      }
      for(const sign of [-1,1]){
        face(sign*(5*n+3.3),61,.47,1,82,1,1.09);
        face(sign*(5*n+3.3),9,.55,2.1,13,1.42,1.12);
      }
    }
  }
  box(x,1.6,obelisk.z,12,3.2,12);
  box(x,5.2,obelisk.z,9,4,9,.85);
  add(new THREE.CylinderGeometry(2.15,4.6,38,4).rotateY(Math.PI/4),x,26.2,obelisk.z,1.13);
  add(new THREE.ConeGeometry(2.15,4,4).rotateY(Math.PI/4),x,47.2,obelisk.z,.8);

  // The 250 m facade sits behind the two projecting wings. Their alignment
  // follows the mapped west forecourt, including its oblique southern return.
  const mid=memorial.z;
  // The west elevation uses single piers. The two ends use pairs.
  for(let i=-13;i<=13;i++){
    const v=mid+i*8.6;
    box(-191.3,34,v,.8,55,5,.19);
    box(-192,34,v+3.4,2.2,57,1.5,1.16);
    for(const y of [6.46,61.58])box(-192.1,y,v+3.4,2.2,1.03,2.08,1.12);
    box(-191.8,34,v,.28,54.7,.2,.72);
  }
  box(-148,35,mid,86,70,250);
  for(const [y,b,w,d,t] of [[3,6,88,251,.8],[63,1.4,89,252,1.15],
    [69,2.2,90,253,1.19],[72,4,84,248,1],[74.5,1,85,249,1.12]])box(-148,y,mid,w,b,d,t);
  for(const [y,h,w,d,t] of [[6.25,.52,88.5,251.5,1.12],[61.94,.63,89,252,.9],
    [64.1,.73,88.3,251.3,1.08],[67.47,.76,88,251,.87],[70.32,.51,87.6,250.9,1.12]]){
    box(-148,y,mid,w,h,d,t);
  }
  for(const sign of [-1,1]){
    for(let i=-4;i<=4;i++){
      const u=-148+i*8;
      box(u,34,mid+sign*125.2,5,55,.6,.19);
      box(u,34,mid+sign*125.62,.21,54.6,.33,.77);
      for(const k of [-1,1]){
        box(u+k*3.1,34,mid+sign*125.8,1.1,57,2.3,1.12);
        for(const y of [6.5,61.55])box(u+k*3.1,y,mid+sign*125.85,1.4,1,2.5,1.19);
      }
    }
    const v=1261+sign*97;
    box(-85.5,32,v,75,64,24);
    for(const [y,w,b,d,t] of [[3,76,6,25,.83],[61,77,1.6,26,1.17],[65,78,2.2,27,1.12],[67,74,2,23,1]]){
      box(-85.5,y,v,w,b,d,t);
    }
    wingPanel({add,box},v);
    for(const s of [-1,1]){
      box(-47.4,33,v+s*10.97,2,54,1.64,1.12);
      // Paired rectangular piers on both returns. Only the first four
      // bays remain visible on the inner face beside the central portico.
      const bays=s===sign?6:4;
      for(let j=0;j<bays;j++){
        const u=-55-j*8.5;
        box(u,33,v+s*12,5,54,1.1,.2);
        for(const k of [-1,1]){
          box(u+k*3.2,33,v+s*12.6,1.2,54,2,1.13);
          for(const y of [6.47,59.5])box(u+k*3.2,y,v+s*12.6,1.56,1.04,2.14,1.19);
        }
      }
    }
    for(const y of [6.05,59.94,62.37,63.83,66.38]){
      box(-85.5,y,v,77,.41,26,y===62.37?.9:1.12);
    }
  }
  box(-95.5,31,1261,20,62,170,.3);
  box(-85.35,33,1261,1.5,57,170,.13);
  // 17 openings with a clear width of 5 m between paired piers.
  for(const {z:v} of memorialPiers){
    for(const k of [-1,1]){
      box(-82.9,33,v+k*1.3,4.4,57,2.1,1.17);
      for(const y of [6.4,59.56])box(-82.9,y,v+k*1.3,4.69,.48,2.1,1.15);
    }
    for(const y of [5.4,60.6])box(-82.9,y,v,5,1.7,4.7,1.1);
  }
  // Bronze-coloured doors lie in the shadow of the piers, behind the
  // five-metre clear openings. The top landing remains clear to x = -84.
  for(let i=1;i<memorialPiers.length;i++){
    const v=(memorialPiers[i-1].z+memorialPiers[i].z)/2;
    for(const s of [-1,1]){
      const u=v+s*1.18;
      box(-84.47,11,u,.3,13,2.32,.38);
      for(const y of [8,14])box(-84.27,y,u,.14,5.35,1.87,.28);
      box(-84.09,6.3,v+s*.24,.22,1.39,.1,1.05);
      box(-84.34,39,v+s*2.27,.55,42,.27,.85);
    }
    box(-84.4,17.9,v,.72,.78,4.96,1.12);
    for(const y of [25,39,53])box(-84.34,y,v,.57,.23,4.56,.83);
  }
  for(const y of [61.53,63.13,66.77])box(-92.8,y,1261,26.9,.3,172.4,1.17);
  for(const y of [62,64,66])box(-93,y,1261,26,2,172,y===64?.85:1.14);
  for(let i=0;i<stair.count;i++){
    const top=.3+(i+1)*stair.rise;
    box(stair.x-(i+.5)*stair.run,top/2,stair.z,stair.run,top,stair.d,1.04);
  }
  box(-81.72,2.25,1261,8.56,4.5,166,1.04);
}
