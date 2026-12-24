// Distances in the Great Hall frame, with +Z towards the avenue.
// See docs/alignment.md for the 1942 overlay and the elevation references.
// Estimated west boundary from the 1942 planning overlay, not a surveyed wall.
import {palace,palaceFront,palaceBlocks} from './palace.js';
export {palaceFront};
const east=210;
export const square={x:(palaceFront+east)/2,z:281.5,w:east-palaceFront,d:247};
export const entrance=44; // half the south opening
export const governmentSites=[
  {name:'Palace',x:(-604+palaceFront)/2,z:282,w:604+palaceFront,d:246},
  {name:'Chancellery',x:-202,z:441,w:316,d:72},
  {name:'OKW',x:176,z:441,w:264,d:72},
  {name:'Reichstag extension',x:260,z:54,w:164,d:252}
];

// The 1940 scheme connects both neighbours. These joins close the gaps
// between model envelopes, without claiming surveyed passage dimensions.
const front=palaceBlocks.find(block=>block.portal);
const south=governmentSites.find(site=>site.name==='Chancellery');
const start=south.x-south.w/2;
const edge=front.z+front.d/2;
const gap=south.z-south.d/2-edge;
export const southJoin={x:(start+palaceFront)/2,z:edge+gap/2,w:palaceFront-start,d:gap};
export const galleries=[-1,1].map(side=>{
  const end=side<0?front.x:197;
  const span=Math.abs(end)-155;
  return {
    gallery:{x:side*(155+span/2),z:152,w:span,d:11},
    pavilion:{x:end,z:side<0?front.z-front.d/2-8.5:152,w:14,d:17}
  };
});

export const eastLinks=[186,349].map(z=>({x:256,z:z-2,w:90,d:20}));

export function squareBuildings(parts){
  const {box,drum}=parts;
  palace(parts);
  const {x,z,w,d}=southJoin;
  box(x,15,z,w,30,d);
  box(x,30,z,w,1.2,d,1.1);

  for(const side of [-1,1]){
    // Arcaded links across the shoulders of the hall.
    const {gallery:g,pavilion:p}=galleries[side<0?0:1];
    const n=Math.round(g.w/6);
    for(let j=0;j<n;j++)drum(side*(155+(j+.5)*g.w/n),10,g.z,1,20,1.15,8);
    box(g.x,21,g.z,g.w,3,g.d);
    box(p.x,14,p.z,p.w,28,p.d);
    box(p.x,29,p.z,p.w+2,2,p.d+2,1.18);
    // Raised end bays flanking the principal entrance to the avenue.
    const pier=side*(entrance+21);
    box(pier,25,440,42,50,74);
    box(pier,51,440,45,2,77,1.18);
    box(pier,54,440,34,5,66,.86);
    for(const face of [-1,1]){
      const z=440+face*37;
      box(pier,23,z,30,35,2,.28);
      for(let i=-2;i<=2;i++)drum(pier+i*6,23,z+face*2,1.45,35,1.15,10);
      box(pier,42,z,36,3,10);
    }
    for(const y of [4,45])box(pier,y,440,44,2,76,1.14);
    for(let i=-3;i<=3;i++){
      box(side*(entrance-.3),25,440+i*8,1,30,3.5,.44);
      box(side*(entrance-1),40,440+i*8,2,1.4,5,1.14);
    }
  }
  // East edge. Leave the existing Reichstag steps and its two courts clear.
  for(const link of eastLinks){
    const z=link.z+2;
    box(256,10,z,86,20,10);
    box(link.x,21,link.z,link.w,2,link.d);
    box(256,22.4,z-2,87,.8,17,.82);
    box(256,19.4,z-2,89,.7,19,1.1);
    // Articulate the west returns facing the square.
    box(212.8,9,z,1,14,6,.33);
    for(const dz of [-4,4]){
      box(212.4,10,z+dz,1.5,19,1.4,1.1);
      box(212,18.5,z+dz,2,.8,2,1.18);
    }
    for(const y of [1,16.6,18])box(212.3,y,z,2,.7,10,1.13);
    for(let j=0;j<10;j++){
      const x=216+j*8;
      drum(x,10,z-7,1,19,1.12,12);
      for(const y of [1,18.7])box(x,y,z-7,2.8,.9,2.8,1.16);
      if(j<9)for(const side of [-1,1]){
        box(x+4,10,z+side*5,4.8,12,.3,.34);
        box(x+4,10,z+side*5.2,.22,12,.2,1.05);
        for(const y of [4,12,16])box(x+4,y,z+side*5.2,5,.32,.5,1.1);
      }
    }
  }
  // Extend the paving up to the west steps without covering the building.
  box(220,.25,264.5,20,.5,157,.59);
  box(260,.25,180,100,.5,12,.59);
  box(260,.25,351,100,.5,16,.59);
  // Low paving border leaves an unobstructed sightline through the centre.
  box(east-12,.58,281,4,.14,235,.81);
  box(127,.58,395,142,.14,4,.81);
  // The new walk takes over the west border at Z = 278.
  box(palaceFront+12,.58,220.75,4,.14,114.5,.81);
}
