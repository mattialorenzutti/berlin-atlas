import {BoxGeometry,CylinderGeometry} from 'three';
import {HALL_Z} from './alignment.js';
// Distances in the avenue frame, with +Z towards the avenue.
// See docs/alignment.md for the 1942 overlay and the elevation references.
// Estimated west boundary from the 1942 planning overlay, not a surveyed wall.
import {palace,palaceFront,palaceBlocks,gardenWings} from './palace.js';
import {entrancePylon} from './square-pylons.js';
import {seamedRoof,southWings} from './court-roofs.js';
export {palaceFront};
const east=210;
export const square={x:(palaceFront+east)/2,z:281.5,w:east-palaceFront,d:247};
export const entrance=44; // half the south opening
// Speer / Brinkmann, 1940. Approximate envelope north of Wallot's building.
// Keep the passage by the eastern stairs clear. See docs/hall-exterior.md.
export const parliament={name:'Reichstag extension',x:283.5,z:80,w:66,d:206};
// The open colonnades follow the outer limits on the Senate overlay.
export const forecourt={x:0,z:158+HALL_Z/2,w:462,d:-HALL_Z};
// The Senate sheet narrows at v≈245. Put the cross passage on the
// rotunda axis of the 1940 floor plan, within that band.
export const parliamentWest=parliament.x-parliament.w/2;
export const rotundaZ=parliament.z-parliament.d/2+146;
export const parliamentStair={x:parliamentWest-2.88,z:parliament.z,w:5.76,d:21.6};
const startZ=HALL_Z+102,endZ=rotundaZ;
export const returns=[-1,1].map(side=>({x:193*side,z:(startZ+endZ)/2,w:11,d:endZ-startZ}));
export const hallOutlines=[
  {x:0,z:HALL_Z,w:315,d:315},
  ...returns.map(({x})=>({x,z:HALL_Z,w:76,d:204})),
  ...returns
];
const bays=Math.round((endZ-startZ)/8.4);
export const returnPosts=returns.flatMap(({x,d})=>Array.from({length:bays-1},
  (_,i)=>({x,z:startZ+(i+1)*d/bays,w:2.6,d:2.6})));
export const returnPiers=returns.flatMap(({x})=>[startZ,endZ].map(z=>({x,z,w:5,d:5})));
export const eastPassage=[
  {x:243.5,z:HALL_Z,w:25,d:206},
  {x:(231+parliamentWest)/2,z:(158+HALL_Z+103)/2,w:parliamentWest-231,d:158-HALL_Z-103}
];
export const governmentSites=[
  {name:'Palace',x:(-604+palaceFront)/2,z:282,w:604+palaceFront,d:246},
  {name:'Chancellery',x:-202,z:441,w:316,d:72},
  {name:'OKW',x:176,z:441,w:264,d:72},
  parliament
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
  const end=side<0?front.x:parliamentWest-7;
  const span=Math.abs(end)-193;
  return {
    gallery:{x:side*(193+span/2),z:endZ,w:span,d:11},
    pavilion:{x:end,z:endZ,w:14,d:17}
  };
});

const palaceEdge=front.z-front.d/2;
export const palaceReturn={x:front.x,z:(endZ+palaceEdge)/2,w:14,d:palaceEdge-endZ};
export const rotundaLanding=parliamentWest-14;
export const transversePosts=galleries.flatMap(({gallery:g})=>{
  const n=Math.round(g.w/6);
  return Array.from({length:n},(_,i)=>({x:g.x-g.w/2+(i+.5)*g.w/n,z:g.z,w:2,d:2})).filter(p=>p.x<parliamentWest-20 && p.x>front.x+7);
});

// The north join is a separate gallery aligned to Wallot's central pavilion.
export const eastLinks=[{x:256,z:347,w:90,d:20}];

export function squareBuildings(parts){
  const {box,drum,addRoof=parts.add,addGalleryRoof=addRoof}=parts;
  const galleryBox=(x,y,z,w,h,d,tone)=>parts.addGallery
    ? parts.addGallery(new BoxGeometry(w,h,d),x,y,z,tone)
    : box(x,y,z,w,h,d,tone);
  const galleryPost=(x,y,z,r,h,tone,n)=>parts.addGallery
    ? parts.addGallery(new CylinderGeometry(r,r,h,n),x,y,z,tone)
    : drum(x,y,z,r,h,tone,n);
  palace(parts);
  for(const wing of gardenWings)seamedRoof(addRoof,wing,wing.h+3.61,{tone:.46,rise:2.9});
  for(const wing of southWings){
    const {x,z,w,d,h}=wing;
    const eastern=x>0;
    seamedRoof(addRoof,wing,h+3.61,eastern
      ? {tone:.51,rise:1.5,pitch:2.05,hem:.24}
      : {tone:.37,rise:2.15,pitch:2.55,hem:.37});
    if(Math.abs(z-d/2-405)>.01 || w<200 || x < -360)continue;
    // Stringcourses across the two square elevations. Keep the west fascia
    // stepped and the east one shallow so the silhouettes read separately.
    const courses=eastern
      ? [[1.38,.46,.84,1.04],[2.12,.3,.44,.72]]
      : [[1.22,.42,.94,1.14],[1.66,.24,1.19,1.17],[2.17,.26,.75,.72]];
    for(const [y,hh,depth,tone] of courses)box(x,h+y,405-depth/2+.12,w,hh,depth,tone);
  }
  const {x,z,w,d}=southJoin;
  box(x,15,z,w,30,d);
  box(x,30,z,w,1.2,d,1.1);

  for(const side of [-1,1]){
    // Lateral links to the palace and parliamentary range.
    const {gallery:g,pavilion:p}=galleries[side<0?0:1];
    galleryBox(g.x,21,g.z,g.w,3,g.d);
    seamedRoof(addGalleryRoof,g,22.51,{tone:.54,rise:.42});
    for(const sign of [-1,1]){
      galleryBox(g.x,22.3,g.z+sign*(g.d/2-.18),g.w,.34,.42,1.11);
      galleryBox(g.x,19.53,g.z+sign*(g.d/2-.43),g.w,.33,.46,1.1);
    }
    const panels=Math.ceil(g.w/6);
    const bay=g.w/panels;
    for(let i=0;i<panels;i++){
      const x=g.x-g.w/2+(i+.5)*bay;
      galleryBox(x,19.45,g.z,bay-.75,.22,8.15,.92);
    }
    // A recessed entrance at the east end instead of a solid wall
    // across the west elevation of the parliament.
    if(side<0){
      galleryBox(p.x,14,p.z,p.w,28,p.d);
      galleryBox(palaceReturn.x,10,palaceReturn.z,14,20,palaceReturn.d);
      galleryBox(palaceReturn.x,21,palaceReturn.z,15,2,palaceReturn.d);
      seamedRoof(addGalleryRoof,palaceReturn,22.01,{tone:.54,rise:.42});
      for(const sign of [-1,1])
        galleryBox(palaceReturn.x+sign*7.42,20.1,palaceReturn.z,.26,.43,palaceReturn.d,1.13);
    }else{
      galleryBox(p.x,24,p.z,p.w,8,p.d);
      for(const sign of [-1,1]){
        galleryBox(p.x,10,p.z+sign*7,14,20,3);
        galleryBox(p.x,19,p.z+sign*6,14,2,2,1.15);
        for(const [y,h,w] of [[2,.65,3.7],[3.3,.42,3.6],[17.7,.6,3.75],[19.2,.48,4]])
          galleryBox(p.x,y,p.z+sign*7,14.6,h,w,1.15);
        galleryBox(p.x-7.1,10.4,p.z+sign*7,1.1,14,2.15,1.1);
        galleryBox(p.x-7.66,10.4,p.z+sign*7,.22,13,1.42,.79);
      }
      for(const y of [20,27.5])galleryBox(p.x,y,p.z,15,1,18,1.14);
      galleryBox(p.x,1.89,p.z,p.w,2.86,11,.85);
      for(let j=0;j<16;j++)galleryBox(p.x-7.18-j*.36,.5+(16-j)*.088,p.z,.36,(16-j)*.176,11,1.08);
    }
    galleryBox(p.x,29,p.z,p.w+2,2,p.d+2,1.18);
    seamedRoof(addGalleryRoof,p,30.01,{tone:.54,rise:.56});
    entrancePylon(parts,side,entrance);
  }
  for(const {x,z} of transversePosts)galleryPost(x,10,z,1,20,1.15,8);
  const left=-forecourt.w/2,right=forecourt.w/2;
  const north=forecourt.z-forecourt.d/2,south=forecourt.z+forecourt.d/2;
  // The surface paving covers this subfloor opening outside the museum mode.
  for(const [x0,x1,z0,z1] of [[left,right,north,41],[left,-23,41,72],[-8,8,41,72],
    [23,right,41,72],[left,right,72,south]])
    box((x0+x1)/2,.25,(z0+z1)/2,x1-x0,.5,z1-z0,.59);
  for(const link of returns){
    const {x,z,d}=link;
    seamedRoof(addGalleryRoof,{...link,z:z-.25,d:d+.5},22.71,{tone:.54,rise:.42});
    box(x,.06,HALL_Z+130,76,.12,56,.73);
    for(const [y,w,h,t] of [[19.8,10,1.2,1.1],[21,10,1.6,.85],[22.2,11,1,1.14]])
      galleryBox(x,y,z-.25,w,h,d+.5,t);
    for(let i=0;i<bays;i++){
      const bayZ=z+(i+.5)*d/bays-d/2;
      galleryBox(x,19.18,bayZ,8.05,.3,d/bays-1.08,.94);
    }
    for(const sign of [-1,1]){
      galleryBox(x+sign*4.72,19.28,z-.25,.31,.22,d+.5,1.08);
      galleryBox(x+sign*5.07,21.98,z-.25,.2,.28,d+.5,1.18);
    }
  }
  for(const {x,z,w,d} of returnPiers)galleryBox(x,10,z,w,20,d);
  for(const {x,z} of returnPosts){
    galleryPost(x,10,z,1.03,18,1.15,16);
    for(const y of [1,18.9])galleryBox(x,y,z,2.6,1,2.6,1.12);
  }
  for(const {x,z,w,d} of eastPassage)box(x,.06,z,w,.12,d,.73);
  for(const {x,z,w,d} of eastPassage)for(const sign of [-1,1])box(x+sign*(w/2-2),.125,z,.31,.016,d,.46);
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
