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
    {x:cx,z:z+s*26,w:110,d:12,h:29,base:11}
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

export function palace({box,drum,addPanel,fluted,archway}){
  for(const {x,z,w,d,h,portal,base=0} of palaceBlocks){
    if(portal){
      box(x,(h+14)/2,z,w,h-14,d);
      for(const s of [-1,1])box(x,7,z+s*(d+12)/4,w,14,(d-12)/2);
    }else box(x,(base+h)/2,z,w,h-base,d);
    box(x,h,z,w+1.4,1,d+1.4,1.15);
    box(x,h+.7,z,w-3,.45,d-3,.67);
    if(base)for(const s of [-1,1])box(x+s*32,base/2,z,46,base,d);
  }
  // Open axial court from the square to the reception block.
  box(cx,.66,z,110,.28,40,.77);
  for(const s of [-1,1]){
    const cz=z+s*59;
    box(cx,.64,cz,54,.26,42,.8);
    for(const end of [-1,1]){
      for(let i=-4;i<=4;i++){
        if(i!==0 || end===s)drum(cx+i*5.5,6,cz+end*16,.65,11,1.17,10);
      }
      for(let i=-2;i<=2;i++)drum(cx+end*22,6,cz+i*5.3,.65,11,1.17,10);
      box(cx,12,cz+end*18,54,1.4,6.6);
      box(cx+end*24,12,cz,6.6,1.4,30);
    }
    box(cx,.86,z+s*17,110,.2,5,.98);
    for(let i=-8;i<=8;i++){
      const gate=Math.abs(i)<2;
      if(!gate)box(cx+i*6,10,z+s*19.7,3,7,1,.28);
      box(cx+i*6,22,z+s*19.7,3,5,1,.32);
    }
    box(cx,16,z+s*19,110,1,2.5,1.15);
  }
  // A recessed painted wall behind two independent orders, Sommer §4.3.
  for(const s of [-1,1]){
    const mid=z+s*66;
    addPanel(x+.22,16,mid,.6,18,108,'#804938');
    addPanel(x+.22,33,mid,.6,9,108,'#723d31');
    box(x+4,3.5,mid,8,7,108,.89);
    for(const y of [1,2.5,4,5.5])box(x+8,y,mid,.28,.14,108,.58);
    for(const [y,h,w] of [[7,.8,10],[24,1.2,10],[26.5,4,8],[29,.8,10],[37.8,1.3,10],[39,1,11],[41,.5,10]]){
      box(x+w/2,y,mid,w,h,108,1.16);
    }
    for(const [j,v] of palaceBays(s).entries()){
      for(const side of [-1,1]){
        const b=v+side*1.65;
        box(x+6,8,b,2.85,1.4,2.85);
        drum(x+6,8.9,b,1.32,.5,1.19,16);
        drum(x+6,16,b,1.03,14,1.28,20);
        drum(x+6,22.8,b,1.26,.6,1.22,16);
        box(x+6,23.3,b,2.72,.68,2.72,1.24);
        box(x+8.25,26.5,b,1,3.6,1.1,1.23);
        const u=v+side*2.5;
        fluted(x+6,33.2,u,.61,7.5);
        for(const y of [29.6,36.85])box(x+6,y,u,1.7,.54,1.7,1.23);
      }
      box(x+8.14,26.5,v,1,2.6,1.85,.69);
      box(x+8.66,26.5,v,.25,2.15,1.48,1.2);
      for(let i=-3;i<=3;i++){
        box(x+9,40,v+i*1.4,.8,1.6,.54,1.25);
        box(x+10,38.43,v+i*1.4,1,.68,.75,1.19);
      }
      if(j%2===0){
        box(x+7,41.6,v,2.6,.9,2.6);
        drum(x+7,42.35,v,.73,.65,.7,12);
        drum(x+7,42.8,v,1.46,.42,.58,16);
      }
    }
    // Garden elevation and terraces.
    for(let i=0;i<11;i++){
      const v=z+s*(3+i*6);
      for(const y of [8,19,27])box(rear,y,v,1,5,3,.22);
      drum(rear-5,9,v,.86,16,1.2,12);
    }
  }
  box(rear-3,17,z,9,1.3,135,1.14);
  box(rear-4,1,z,12,1,139);
  // Central portal, balcony and raised attic. Omit figural decoration.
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

  box(x-4,45,z,24,14,46);
  for(let i=-6;i<=6;i++)box(x+8.2,45,z+i*3.5,.6,11,3,.77);
  for(const y of [40,51,52.5])box(x-4,y,z,27,1,49,1.16);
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
