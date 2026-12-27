import {LatheGeometry,Vector2} from 'three';
import {seamedRoof} from './court-roofs.js';
import {palaceReliefs,cartoucheRelief} from './palace-relief.js';
import {palaceSummit} from './palace-sculpture.js';

// Local metres. See docs/palace.md for evidence and inferred dimensions.
export const palaceFront=-242;
const x=palaceFront,z=282;
export const palaceBays=sign=>Array.from({length:11},(_,j)=>z+sign*(12+(j+.5)*108/11));
// Provisional reading of the right-hand plan in CHT212487. X points
// towards the square. The basement plan on the left is a different level.
const cx=x-71;
const rear=x-166;
export const palaceBlocks=[
  {x:x-8,z,w:16,d:240,h:39,portal:true},
  {x:rear+20,z,w:40,d:240,h:33}
];
for(const s of [-1,1]){
  palaceBlocks.push(
    {x:cx,z:z+s*100,w:110,d:40,h:32},
    {x:cx,z:z+s*26,w:110,d:12,h:29,base:11},
    {x:cx,z:z+s*35,w:54,d:6,h:29,base:11}
  );
  // Fill the shoulders around the smaller, nearly square peristyles.
  for(const side of [-1,1]){
    palaceBlocks.push({x:cx+side*41,z:z+s*59,w:28,d:42,h:31});
  }
}
export const gardenWings=[
  {x:-478,z:198,w:140,d:40,h:28},
  {x:-506,z:384,w:196,d:42,h:31}
];

// Section through the low bowl in fig. 306, upper left. Revolve the
// inner face as well so that it reads as a vessel in the aerial view.
function brazier({box,drum,addMetal},v){
  const u=x+8.65;
  box(u,40.83,v,3.1,2.74,3.1,1.12);
  box(u,42.29,v,3.36,.28,3.36,1.23);
  box(u,42.61,v,2.82,.4,2.82,1.15);
  if(!addMetal){
    drum(u,43.01,v,.69,.4,.7,16);
    drum(u,43.41,v,1.73,.4,.58,24);
    return;
  }
  const section=[[0,0],[.83,0],[.83,.1],[.57,.21],[.55,.37],[.88,.43],
    [1.38,.71],[1.76,.79],[1.76,.9],[1.58,.9],[1.3,.81],[.82,.55],[0,.54]];
  const bowl=new LatheGeometry(section.map(p=>new Vector2(...p)),24);
  addMetal(bowl.translate(u,42.81,v),'#ae7832');
}

// A stepped frame holds the interpretive relief on the central attic.
function palaceAttic({box,addPanel}){
  box(x-4,45,z,24,14,46);
  for(const y of [40,50.55,52.1])box(x-4,y,z,27,1,49,1.16);
  box(x-4,51.3,z,25.2,.52,47.4,.83);
  box(x-4,52.82,z,27.65,.44,49.6,1.22);
  for(let i=-30;i<=30;i++)box(x+9.65,51.29,z+i*.79,.86,.48,.47,1.23);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const v=z+s*(10.2+i*3.23);
      box(x+8.49,45.3,v,1.03,9.6,2.85,1.2);
      for(let j=-3;j<=3;j++)box(x+9.04,45.27,v+j*.385,.16,8.65,.19,1.21);
      for(const y of [40.8,49.81])box(x+8.7,y,v,1.36,.56,3.1,1.25);
    }
    box(x+8.55,45.26,z+s*22,1.12,9.51,1.96,1.16);
    for(const face of [-1,1]){
      const u=x-4+face*10,v=z+s*20.5;
      box(u,53.46,v,6.32,.88,6.7,1.16);
      box(u,54.13,v,5.33,.53,5.6,1.22);
    }
  }
  box(x+8.71,45.26,z,1.5,9.6,17,1.13);
  box(x+9.58,45.26,z,.35,8.23,15.52,.78);
  box(x+9.78,45.26,z,.33,7.72,15,1.15);
  for(const s of [-1,1]){
    addPanel(x+9.97,45.26,z+s*7.26,.1,7.41,.12,'#ba985e');
    addPanel(x+9.97,45.26+s*3.65,z,.1,.12,14.43,'#ba985e');
  }
}

// The two passes share their openings and sash positions. Material panels
// face the courtyard and sit just ahead of the model's dark backing.
export function palaceWindows(box,finished=false){
  function window(wall,u,y,height){
    const transom=y+height*.17;
    if(finished){
      wall(u,y,.271,2.8,height-.04,.012,1);
      wall(u,y,.365,.116,height-.04,.035,2);
      wall(u,transom,.381,2.82,.136,.035,2);
      return;
    }
    wall(u,y,.12,2.85,height,.25,.18);
    wall(u,y+height*.31,.252,2.61,height*.285,.024,.35);
    for(const s of [-1,1]){
      wall(u+s*1.59,y,.21,.34,height+.14,.46,1.14);
    }
    wall(u,y+height*.5+.17,.28,3.45,.34,.59,1.15);
    wall(u,y+height*.5+.38,.38,3.72,.14,.77,1.23);
    wall(u,y,.29,.12,height,.14,.7);
    wall(u,transom,.3,2.84,.14,.15,.7);
    wall(u,y-height*.5-.19,.51,3.6,.17,.38,1.23);
    wall(u,y-height*.5-.43,.32,3.35,.3,.48,.74);
  }
  const alongX=(u,y,d,w,h,t,b)=>box(u,y,z-120-d,w,h,t,b);
  const garden=(u,y,d,w,h,t,b)=>box(rear-d,y,u,t,h,w,b);
  const reception=(u,y,d,w,h,t,b)=>box(cx-55+d,y,u,t,h,w,b);
  for(let j=-7;j<=7;j++){
    for(const [y,h] of [[7,6],[17,5.6],[25.3,4.6]])window(alongX,cx+j*6.8,y,h);
  }
  for(const s of [-1,1]){
    const cz=z+s*59;
    for(const end of [-1,1]){
      const cross=(u,y,d,w,h,t,b)=>box(u,y,cz+end*(21-d),w,h,t,b);
      const shoulder=(u,y,d,w,h,t,b)=>box(cx+end*(27-d),y,u,t,h,w,b);
      for(let i=-4;i<=4;i++)window(cross,cx+i*5.5,21,5);
      for(let i=-2;i<=2;i++)window(shoulder,cz+i*5.3,21,5);
    }
    const axial=(u,y,d,w,h,t,b)=>box(u,y,z+s*(20-d),w,h,t,b);
    for(let i=-8;i<=8;i++){
      if(Math.abs(i)>=2)window(axial,cx+i*6,9.75,7);
      window(axial,cx+i*6,22,5);
    }
    for(const side of [11.7,16.45])window(reception,z+s*side,9.75,7);
    for(const side of [3.35,8.05,12.75,17.45])window(reception,z+s*side,22,5);
    for(let i=0;i<11;i++){
      const v=z+s*(3+i*6);
      if(v>=219.9)for(const y of [8,20,27.8])window(garden,v,y,y===8?8:5);
    }
    for(let i=0;i<3;i++){
      const v=z+s*(69+i*4);
      // The north garden wing abuts this wall from z=178 to z=218.
      if(v<219.9)continue;
      for(const y of [8,20,27.8])window(garden,v,y,5);
    }
  }
}

function courtColumn({box,drum},u,v){
  box(u,1.17,v,1.83,.83,1.83,1.06);
  drum(u,1.69,v,.82,.23,1.22,16);
  drum(u,1.91,v,.73,.2,1.08,16);
  drum(u,6.35,v,.65,8.92,1.17,16);
  drum(u,10.77,v,.71,.16,1.08,16);
  drum(u,10.9,v,.8,.43,1.21,16);
  box(u,11.27,v,1.8,.38,1.8,1.22);
}

function sideCourt(parts,s){
  const {box,addRoof=parts.add,addPanel}=parts,cz=z+s*59;
  box(cx,.64,cz,54,.26,42,.8);
  // The floor and screen span the former 6 m gap between the cross wing
  // and the peristyle. Keep a central passage under the connecting room.
  box(cx,.64,z+s*35,54,.26,6,.8);
  for(const end of [-1,1]){
    for(let i=-4;i<=4;i++){
      if(i!==0 || end===s)courtColumn(parts,cx+i*5.5,cz+end*16);
    }
    for(let i=-2;i<=2;i++){
      courtColumn(parts,cx+end*22,cz+i*5.3);
    }
    for(const [y,h,overhang] of [[12,1.4,0],[12.9,.48,.5]]){
      box(cx,y,cz+end*18,54,h,6.6+overhang);
      box(cx+end*24,y,cz,6.6+overhang,h,30);
    }
    box(cx,12.57,cz+end*15,48,.22,.54,.81);
    box(cx+end*21,12.57,cz,.54,.22,30,.81);
    // Narrow metal decks sit behind the peristyle cornice on each side.
    seamedRoof(addRoof,{x:cx,z:cz+end*18,w:54,d:7.1},13.15,{tone:.49,rise:.49});
    seamedRoof(addRoof,{x:cx+end*24,z:cz,w:7.1,d:30},13.15,{tone:.49,rise:.49});
    addPanel(cx,.79,cz+end*12,36,.04,.44,'#846951');
    addPanel(cx+end*18,.79,cz,.44,.04,24,'#846951');
  }
}

function gardenFront({box,drum,addPanel}){
  for(const s of [-1,1]){
    for(let i=0;i<11;i++){
      const v=z+s*(3+i*6);
      box(rear-5,2.36,v,2.42,1,2.42,1.13);
      drum(rear-5,3,v,1.02,.32,1.25,16);
      drum(rear-5,9.48,v,.86,12.7,1.2,16);
      box(rear-5,16.1,v,2.46,.6,2.46,1.19);
    }
    for(let i=0;i<18;i++)box(rear-7,18.4,z+s*(1.8+i*3.6),.65,1.54,.48,1.16);
    // A border and four narrow beds line the central pool.
    for(const side of [-1,1]){
      const u=-501+side*30,v=z+s*21;
      addPanel(u,1.69,v,58,.42,3.4,'#435538');
      addPanel(u,1.91,v,57,.17,2.6,'#62724a');
    }
  }
  box(rear-3,17,z,9,1.3,135,1.14);
  box(rear-7,17.56,z,1.12,.27,133,1.18);
  box(rear-7,19.26,z,.94,.36,133,1.14);
  box(rear-4,1.66,z,12,.6,139);
  box(rear-.85,32.08,z,2.2,.65,146,1.15);
}

export function palace(parts){
  const {box,drum,addRoof=parts.add,addPanel,fluted,archway}=parts;
  for(const {x,z,w,d,h,portal,base=0} of palaceBlocks){
    if(portal){
      box(x,(h+14)/2,z,w,h-14,d);
      for(const s of [-1,1])box(x,7,z+s*(d+12)/4,w,14,(d-12)/2);
    }else box(x,(base+h)/2,z,w,h-base,d);
    box(x,h,z,w+1.4,1,d+1.4,1.15);
    box(x,h+.7,z,w-3,.45,d-3,.67);
    seamedRoof(addRoof,{x,z,w,d},h+.935,{tone:portal ? .55 : .43,rise:portal ? 1.4 : Math.min(3,w*.06,d*.08)});
    if(base){
      const shoulder=(w-18)/2;
      for(const s of [-1,1])box(x+s*(9+shoulder/2),base/2,z,shoulder,base,d);
    }
  }
  // The exposed north end wall of the palace shoulder belongs to the
  // garden elevation. The south shoulder meets the Chancellery connector.
  const northWall=(u,y,depth,w,h,t,tone)=>box(u,y,z-120-depth,w,h,t,tone);
  for(const [y,h] of [[2.6,.58],[11.45,.39],[21,.46],[29.25,.66]]){
    northWall(cx,y,.45,110,h,1.05,1.14);
  }
  // Open axial court from the square to the reception block.
  // Inlaid borders share the 0.80 m walk datum with the adjacent court.
  box(cx,.66,z,110,.28,6.7,.83);
  for(const side of [-1,1]){
    box(cx,.66,z+side*3.48,110,.28,.26,.56);
    box(cx,.66,z+side*11.805,110,.28,16.39,.77);
  }
  for(const s of [-1,1]){
    sideCourt(parts,s);
    box(cx,.86,z+s*17,110,.2,5,.98);
    const wall=(u,y,d,w,h,t,b)=>box(u,y,z+s*(20-d),w,h,t,b);
    for(let i=-8;i<=8;i++){
      const u=cx+i*6;
      wall(u+3,21.9,.2,.8,10,.56,1.1);
    }
    for(const edge of [-1,1]){
      wall(cx+edge*9.88,5.7,.54,1.7,11,1.8,1.12);
      wall(cx+edge*9.88,10.7,.62,2.4,.6,2.1,1.2);
    }
    wall(cx,11.65,.72,22,1.02,1.56,1.16);
    wall(cx,16,1,110,1,2.5,1.15);
    wall(cx,27.85,.36,110,.65,1.07,1.16);
    addPanel(cx,.82,z+s*12,100,.045,.55,'#856845');
  }
  // Threshold and bronze leaves at the reception range. The passage
  // remains unobstructed from the square to the far end of the court.
  for(const s of [-1,1]){
    addPanel(cx-54.94,6.4,z+s*2.49,.14,11,4.94,'#453c32');
    for(const y of [3.72,9.09])addPanel(cx-54.84,y,z+s*2.49,.11,4.46,3.98,'#69553e');
    for(const dz of [5.8,8.2])box(cx-54.31,7.35,z+s*dz,1.68,14.5,1.75,1.16);
  }
  box(cx-54.22,14.82,z,1.96,1.2,19.2,1.23);
  const reception=(u,y,d,w,h,t,b)=>box(cx-55+d,y,u,t,h,w,b);
  for(const s of [-1,1]){
    for(const side of [9.75,18.9])reception(z+s*side,21.9,.24,.9,10,.57,1.18);
    addPanel(cx-54.66,28.9,z+s*9.58,.8,2.45,18.9,'#954c37');
  }
  reception(z,16,1,40,1,2.5,1.15);
  reception(z,27.3,.36,40,.65,1.07,1.16);
  reception(z,30.5,.44,40,.65,1.38,1.16);
  // A recessed painted wall behind two independent orders, Sommer §4.3.
  for(const s of [-1,1]){
    const mid=z+s*66;
    addPanel(x+.22,16,mid,.6,18,108,'#804938');
    addPanel(x+.22,33,mid,.6,9,108,'#723d31');
    for(const y of [8.15,22.75,29.87,36.66]){
      addPanel(x+.6,y,mid,.21,.21,108,'#c29653');
    }
    box(x+4,3.5,mid,8,7,108,.89);
    for(const y of [1,2.5,4,5.5])box(x+8,y,mid,.28,.14,108,.58);
    for(const [y,h,w] of [[7,.8,10],[24,1.2,10],[26.5,4,8],[29,.8,10],[37.8,1.3,10],[39,1,11],[41,.5,10]]){
      box(x+w/2,y,mid,w,h,108,1.16);
    }
    for(const [u,y,h,tone] of [[10.05,24.37,.16,.76],[8.02,28.7,.2,.78],[10.04,37.44,.18,.78],[11.04,39.23,.18,1.24]]){
      box(x+u,y,mid,.14,h,108,tone);
    }
    for(const [j,v] of palaceBays(s).entries()){
      // Continuous painted backing. The two storeys have no window openings.
      addPanel(x+.58,15.44,v,.18,13.85,6.87,'#944e39');
      for(const t of [-1,1]){
        addPanel(x+.61,33.24,v+t*2.45,.22,6.02,3.98,'#894331');
      }
      for(const side of [-1,1]){
        const b=v+side*1.65;
        box(x+6,8,b,2.85,1.4,2.85);
        drum(x+6,8.9,b,1.32,.5,1.19,16);
        drum(x+6,16,b,1.03,14,1.28,20);
        for(const y of [9.18,22.4])drum(x+6,y,b,1.14,.17,1.22,20);
        drum(x+6,22.8,b,1.26,.6,1.22,16);
        box(x+6,23.3,b,2.72,.68,2.72,1.24);
        // Double pilasters, alternating with cartouches in the metopes.
        box(x+8.25,26.5,b,1,3.6,1.1,1.23);
        for(const y of [24.86,28.14])box(x+8.56,y,b,.93,.39,1.36,1.22);
        const u=v+side*2.5;
        fluted(x+6,33.2,u,.61,7.5);
        for(const y of [29.6,36.85])box(x+6,y,u,1.7,.54,1.7,1.23);
      }
      if(j<10){
        const cartouche=v+s*54/11;
        box(x+8.14,26.5,cartouche,1,2.65,3.73,.69);
        box(x+8.66,26.5,cartouche,.25,2.26,3.32,1.2);
        addPanel(x+8.85,26.5,cartouche,.15,1.95,3,'#b58b51');
        box(x+8.97,26.5,cartouche,.13,1.66,2.66,1.15);
        cartoucheRelief(parts,x,cartouche);
      }
      for(let i=-3;i<=3;i++){
        box(x+10,38.43,v+i*1.4,1,.68,.75,1.19);
      }
      // Leave the centre clear of the wider attic and its cornice returns.
      if(j>0 && j%2===0)brazier(parts,v);
      if(j>0){
        const pitch=108/11;
        for(let k=-5;k<=5;k++)box(x+9,40.1,v+k*pitch/11,.72,1.35,.37,1.25);
      }
    }
  }
  palaceWindows(box);
  gardenFront(parts);
  // Central portal, balcony and raised attic.
  for(const s of [-1,1]){
    box(x+5,20,z+s*10,10,40,4);
    box(x+10,20,z+s*10,1,32,2,.73);
  }
  archway(x-16,z,26);
  box(x+4,19.8,z,8,12,16,.16);
  for(const s of [-1,1]){
    box(x+10.4,13,z+s*7.7,1.6,26,1.2,1.24);
    box(x+10.6,14,z+s*9.5,1.4,1.3,3,1.2);
    box(x+12,15.4,z+s*9,6,1.65,1);
    box(x+10.3,33,z+s*8,1.3,12,1.1,1.22);
  }
  for(const y of [25.6,38.3])box(x+10,y,z,3,1,19,1.19);
  for(let i=-2;i<=2;i++)box(x+8.25,20,z+i*3,.6,10,.26,.62);
  for(let i=-1;i<=1;i++){
    box(x+10.1,32,z+i*4.6,.6,9.8,4,.7);
    box(x+10.45,32,z+i*4.6,.4,9,3.3,1.09);
  }
  box(x+5,33,z,10,15,16);
  box(x+9,14,z,14,1.3,19,1.24);
  box(x+15.5,15.4,z,1,1.65,19);
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)box(x+10.3,i+.53,z+s*5.39,.7,.91,.76,1.12);
    box(x+10.4,8,z+s*5.52,1.1,.36,1.3,1.2);
  }
  for(let i=-5;i<=5;i++){
    box(x+16.02,15.43,z+i*1.57,.12,1.02,1.19,.72);
    box(x+16.1,15.43,z+i*1.57,.14,.87,1.04,1.14);
    box(x+14.12,13.05,z+i*1.57,2.45,.74,.49,1.1);
  }

  palaceAttic(parts);
  palaceSummit(parts.add,x,z);
  palaceReliefs(parts,x,z);
  // The longitudinal garden parterre lines up with the portal.
  const gx=-501;
  addPanel(gx,1,291,186,1,142,'#536951');
  addPanel(gx,1.7,z,186,.5,9,'#c4bfb1');
  for(const s of [-1,1]){
    addPanel(gx+s*63,1.7,291,6,.5,142,'#c4bfb1');
    addPanel(gx,1.7,z+s*26,126,.5,6,'#c4bfb1');
  }
  addPanel(gx,2,z,118,.7,37,'#d6cdb8');
  addPanel(gx,2.4,z,110,.3,29,'#376875');
}
