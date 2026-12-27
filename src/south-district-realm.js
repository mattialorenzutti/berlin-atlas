import * as T from 'three';
import {districtPads,districtPoint,districtRect} from './south-district-pads.js';
import {glows} from './forecourt.js';
import {visitors} from './visitors.js';

// Read the carriageways from the white gaps between the February plan's
// dark building ranges. Kerbs, paving and circulation inside courts are
// an interpretation of those gaps at the atlas scale.
const westStreets=[
  [5,157.6,312.6,162.1], [5,246.7,312.6,251.8], [5,314.7,121,317.2],
  [169.5,88,174.3,160.5], [139.2,159,143.4,248.5], [132.1,249,136.1,396.5],
  [191.8,249.5,194.7,397], [220.8,160,224.5,247.5],
  [257.6,250,261.4,320.9], [255.3,320.9,256.75,396.5]
];
const eastStreets=[
  [579.1,108,585.8,318.5], [583.5,140,604,143.7],
  [569.7,318.5,575,400.5], [573,314,585.8,318.5]
];

const garden=[190.7,177.5,216.8,226.5];
const roundCourt=[272,191,298,217];
const eastCourt=[442,177,494,232];
const eastGarden=[537,150,569,257];
const waterCourt=[522,267,554,305.5];
const southCourts=[
  [483,317,499,334], [504,317,521,334], [484,339,521,350],
  [482.5,355,499,373], [504,355,521.5,373]
];
const marketGardens=[[456,184.8,466.1,196.2],[473,184.8,482.1,196.2],
  [456,210.7,466.1,222.7],[473,210.7,482.1,222.7]];
const lanePockets=[[270.5,244.6,275.8,246.1],[282.5,244.6,287.8,246.1],
  [293,244.6,298.4,246.1],[236.2,244.6,242,246.1],[250.2,244.6,255.9,246.1]];
const cycleColor=0xa27161;

const palette=[
  {block:0xac9e89,stone:0xc3b6a1,kerb:0xa99a83,road:0x726a61,stonework:0x968971,
    garden:0x7f875a,timber:0x79634b,metal:0x474841,soil:0x59613f,water:0x637d76},
  {block:0xb5aa97,stone:0xc9bea9,kerb:0xb4a48c,road:0x66666a,stonework:0xa49985,
    garden:0x808b5a,timber:0xa06c46,metal:0x46504e,soil:0x576d47,water:0x668b88}
];

const bounds=({x,z,w,d})=>({l:x-w/2,t:z-d/2,r:x+w/2,b:z+d/2});
const within=({l,t,r,b},x,z)=>x>=l && x<=r && z>=t && z<=b;
const padBounds=districtPads.map(bounds);

function intersection(a,b){
  const l=Math.max(a.l,b.l),t=Math.max(a.t,b.t),r=Math.min(a.r,b.r),bott=Math.min(a.b,b.b);
  return r-l>1e-6 && bott-t>1e-6?{l,t,r,b:bott}:null;
}

// Use the same layers for geometry and walking. Removing covered portions
// prevents coplanar joins, including where a street cuts a kerb.
function subtract(tile,over){
  const overlap=intersection(tile,over);
  if(!overlap)return [tile];
  const {l,t,r,b}=overlap;
  return [
    {...tile,r:l}, {...tile,l:r},
    {...tile,l,r,b:t}, {...tile,l,r,t:b}
  ].filter(q=>q.r-q.l>1e-6 && q.b-q.t>1e-6);
}

function terrain(modern){
  const colors=palette[+modern];
  const layers=padBounds.map(extent=>({...extent,y:.46,color:colors.block}));
  function region(px,y,color){
    const box=bounds(districtRect(...px));
    for(const pad of padBounds){
      const clipped=intersection(box,pad);
      if(clipped)layers.push({...clipped,y,color});
    }
  }
  const streets=[...westStreets,...eastStreets];
  for(const [l,t,r,b] of streets){
    const wide=r-l>b-t;
    region(wide?[l,t-2.3,r,b+2.3]:[l-2.3,t,r+2.3,b],.53,colors.stone);
    region(wide?[l,t-.34,r,b+.34]:[l-.34,t,r+.34,b],.526,colors.kerb);
  }
  for(const court of [garden,roundCourt,eastCourt,eastGarden,waterCourt,...southCourts])
    region(court,.54,colors.stone);
  // Match the approaches on either side of the existing station slab.
  region([268,311,310,377],.5,colors.stone);
  region([441,311,453,377],.5,colors.stone);
  for(const plot of [[193,182.5,199,221],[208.5,182.5,214.5,221],
    [545,175,562,232],[487,321,496,331],[508,359,518,370]])
    region(plot,.6,colors.garden);
  if(modern){
    region([547,178,560,230],.64,colors.soil);
    region([193.7,183.3,198.5,220.4],.63,colors.soil);
    for(const bed of [...marketGardens,...lanePockets])region(bed,.61,colors.garden);
  }
  for(const road of streets)region(road,.437,colors.road);
  if(modern){
    region([140.3,247.03,308,247.93],.438,cycleColor);
    region([139.5,157.9,308,158.8],.438,cycleColor);
  }
  return layers;
}

const terrains=[terrain(false),terrain(true)];
const edition=modern=>Number(Boolean(modern));
export function districtFloor(x,z,modern=false){
  if(Math.abs(x)<=158 || !padBounds.some(extent=>within(extent,x,z)))return null;
  return terrains[edition(modern)].findLast(extent=>within(extent,x,z)).y;
}

const stone=0xcfbda1;
const lightsAt=[
  [173,155], [144,163.3], [238,163.3], [297,163.3], [160,245.1],
  [208,245.1], [246.2,245.3], [300.5,245.3], [140.6,283.5], [190.8,300.7],
  [256.8,277], [257.5,359], [198.5,186], [209,216.7], [284.5,193],
  [447,182.8], [487.8,226], [542,163.8], [564,239.5], [580,144.9],
  [587,185], [587,225], [587,272], [576.5,338.4], [576.5,382],
  [529,286], [552,293], [489,342.5], [516,347.3]
];

function realmLayout(modern){
  const colors=palette[+modern],layers=terrains[+modern];
  const boxes=[],rounds=[],crowns=[],trunks=[],bulbs=[],lights=[],barriers=[],trees=[],people=[];
  function box(x,y,z,w,h,d,color,a=0){boxes.push([x,y,z,w,h,d,color,a]);}
  function round(x,y,z,w,h,d,color){rounds.push([x,y,z,w,h,d,color]);}
  function level(x,z){return districtFloor(x,z,modern)??.46;}
  function solid(x,z,w,d){barriers.push({x,z,w,d});}
  function person(px,py,angle,pose='walk'){
    const {x,z}=districtPoint(px,py);
    people.push({x,z,base:level(x,z),angle,pose});
  }
  function grove(px,py,n,step,direction=0){
    for(let i=0;i<n;i++){
      const {x,z}=districtPoint(px+step*i*direction,py+step*i*(1-direction));
      const y=districtFloor(x,z,modern);
      if(y===null)continue;
      const seed=trees.length,scale=.86+(seed%5)*.08,angle=(seed%7)*.54;
      trunks.push([x,y+2.4*scale,z,.38*scale,4.8*scale,.38*scale,0x756148]);
      const hues=modern?[0x778e4d,0x8f9c56,0x718756]:[0x788447,0x879258,0x657743];
      for(let branch=0;branch<7;branch++){
        const az=angle+branch*.898,ox=Math.cos(az)*1.7*scale,oz=Math.sin(az)*1.7*scale;
        const tone=hues[(branch+seed)%3],width=(4.7+(branch%3)*.6)*scale;
        crowns.push([x+ox,y+(5.1+branch*.32)*scale,z+oz,width,(5.1+branch*.18)*scale,width,tone,az]);
      }
      trees.push({x,z,w:.45*scale,d:.45*scale});
    }
  }

  function paving(rect,step){
    const {x,z,w,d}=districtRect(...rect),y=level(x,z)+.009;
    // Stone borders and long staggered paver joints preserve the scale of
    // the open area without a separate object for each stone.
    for(let u=-w/2+2;u<w/2;u+=step)box(x+u,y,z,.08,.009,d-.6,colors.stonework);
    for(let v=-d/2+2;v<d/2;v+=step*.73)box(x,y,z+v,w-.6,.009,.075,colors.stonework);
    for(const s of [-1,1]){
      box(x+s*(w/2-.85),y+.004,z,.27,.013,d-.32,colors.stonework);
      box(x,y+.004,z+s*(d/2-.85),w-.32,.013,.27,colors.stonework);
    }
  }

  function fountain(px,py,r,large=false){
    const {x,z}=districtPoint(px,py),y=level(x,z);
    round(x,y+.08,z,r*2.17,.16,r*2.17,colors.stonework);
    round(x,y+.22,z,r*2,.28,r*2,stone);
    round(x,y+.37,z,r*1.79,.043,r*1.79,colors.water);
    round(x,y+.52,z,r*.32,.35,r*.32,colors.stonework);
    round(x,y+(large?1.29:.95),z,.16,large?1.53:.88,.16,0xaec4b5);
    const band=r*.25;
    for(let i=-4;i<4;i++){
      const at=(i+.5)*band;
      solid(x,z+at,2*Math.sqrt(r*r-at*at),band);
    }
  }

  function bench(px,py,a=0){
    const {x,z}=districtPoint(px,py),y=level(x,z);
    for(const s of [-1,1]){
      box(x+Math.cos(a)*s*1.12,y+.25,z-Math.sin(a)*s*1.12,.34,.5,.56,colors.metal,a);
    }
    for(let i=-2;i<=2;i++){
      const offset=i*.103;
      box(x+Math.sin(a)*offset,y+.51,z+Math.cos(a)*offset,3.08,.07,.089,colors.timber,a);
    }
    box(x+Math.sin(a)*.24,y+.83,z+Math.cos(a)*.24,3.08,.25,.074,colors.timber,a);
    if(a===0)solid(x,z,3.08,.65);
    else solid(x,z,.65,3.08);
  }

  function lamps(){
    for(const [px,py] of lightsAt){
      const {x,z}=districtPoint(px,py),y=districtFloor(x,z,modern);
      if(y===null)continue;
      round(x,y+.27,z,modern?.43:.64,.54,modern?.43:.64,colors.metal);
      round(x,y+2.4,z,modern?.16:.23,4.8,modern?.16:.23,colors.metal);
      if(modern){
        box(x+.51,y+4.8,z,1.24,.17,.32,colors.metal);
        bulbs.push([x+.72,y+4.69,z,.75,.09,.24,0xffe0a5]);
      }else{
        round(x,y+4.57,z,.56,.24,.56,colors.metal);
        bulbs.push([x,y+4.95,z,.42,.63,.42,0xffdca8]);
        round(x,y+5.31,z,.69,.16,.69,colors.metal);
        round(x,y+5.45,z,.28,.15,.28,colors.metal);
      }
      lights.push([x+(modern?.69:0),z,y+(modern?4.69:4.95),modern?12:9,modern?.4:.26]);
      solid(x,z,modern?.43:.64,modern?.43:.64);
    }
  }

  function crosswalk(px,py){
    const {x,z}=districtPoint(px,py),y=level(x,z)+.012;
    for(let i=-6;i<=6;i++)box(x,y,z+i*.98,4.2,.015,.51,0xede5d6);
    for(const s of [-1,1]){
      const at=z+s*7.8;
      box(x,level(x,at)+.013,at,4.35,.02,.74,0xc39b55);
    }
  }

  function cycleBay(px,py){
    const {x,z}=districtPoint(px,py),y=level(x,z);
    box(x,y+.009,z,8.6,.014,3.1,0x938b77);
    for(let i=-2;i<=2;i++){
      const at=x+i*1.55;
      for(const s of [-1,1])round(at,y+.34,z+s*.46,.11,.68,.11,colors.metal);
      box(at,y+.68,z,.11,.11,1.02,colors.metal);
      solid(at,z,.16,1.03);
    }
  }

  function market(px,py){
    const {x,z}=districtPoint(px,py),y=level(x,z);
    // Demountable market tables with textile awnings shade the edges of the
    // civic court while leaving the central route open.
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=x+a*1.41,v=z+b*.91;
      box(u,y+1.58,v,.12,3.16,.12,colors.metal);
    }
    for(let i=-2;i<=2;i++)box(x+i*.63,y+3.12,z,.62,.079,2.42,
      i%2?0xa36e54:0xdaceab);
    box(x,y+.94,z,2.74,.13,1.44,colors.timber);
    box(x,y+.5,z,2.44,.84,1.21,0x776750);
    solid(x,z,2.84,1.87);
  }

  function planting(rect){
    const {x,z,w,d}=districtRect(...rect),y=level(x,z);
    for(const s of [-1,1]){
      box(x+s*(w/2-.22),y,z,.44,.24,d,colors.stonework);
      box(x,y,z+s*(d/2-.22),w-.88,.24,.44,colors.stonework);
    }
    for(let i=0;i<Math.floor(w/2.7);i++){
      const u=x-w/2+1.19+i*2.7;
      for(const s of [-1,1]){
        const tint=[0xa09b6a,0x99825d,0x949957,0x718252][i%4];
        round(u,y+.17,z+s*(d/2-1.06),1.12,.37,1.38,tint);
      }
    }
  }

  function cycleMarkings(){
    const paint=0xf1e7d8;
    for(const py of [157.9,247.03]){
      const z=districtPoint(369,py+.9).z;
      const {x,w}=districtRect(140,py,307,py+.9);
      box(x,.452,z,w,.01,.105,paint);
    }
    for(const py of [158.32,247.45])for(const px of [153,186,211,239,267,293]){
      const {x,z}=districtPoint(px,py);
      box(x-.28,.451,z,.8,.01,.12,paint);
      for(const s of [-1,1])box(x+.33,.452,z+s*.15,.55,.01,.095,paint,s*.52);
    }
  }

  // The open western circle, eastern courts, and ornamental basin follow
  // voids and symbols on the plan. Fixtures within them are illustrative.
  for(const rect of [roundCourt,eastCourt,waterCourt])paving(rect,modern?7.4:6.8);
  fountain(285,204,modern?5.3:7.7);
  fountain(542.5,287.8,modern?8.1:10,true);
  if(!modern)fountain(203.8,202,3.5);
  for(const x of [196,212])grove(x,185,4,10.6);
  for(const x of [546,561])grove(x,170,5,14.5);
  grove(589,156,13,11.1);
  grove(130.7,319,5,13);
  for(const x of [195,211.5])bench(x,224);
  for(const x of [452,482])bench(x,179.4);
  for(const z of [200,221,244])bench(566,z,Math.PI/2);
  if(modern){
    for(const [x,z] of [[302,159.8],[297,249.4],[224,249.4],[597,141.9]])crosswalk(x,z);
    cycleMarkings();
    for(const [x,z] of [[206,209],[275,213],[448,226],[475,227],[548,298],[513,344],[305,245.3]])cycleBay(x,z);
    for(const x of [449,487.7])for(const z of [188,198,208,218])market(x,z);
    for(const bed of [...marketGardens,...lanePockets])planting(bed);
    for(const x of [460.9,477.5]){
      grove(x,188.5,2,4.25);
      grove(x,214.1,2,4.25);
      bench(x,197.3);
      bench(x,209.7);
    }
    for(const x of [445,491.5])grove(x,182,3,21);
    for(const x of [273.4,285.2,295.9,239.1,253.3])grove(x,245.25,1,0);
    for(const x of [267.5,279.7,290.2,302.8,233.9,247.5]){
      bench(x,245.35);
      person(x-1.3,246.1,Math.PI/2);
      person(x,245.02,Math.PI,'sit');
    }
    for(let i=0;i<18;i++){
      const x=450.2+i*2.14,z=202.5+Math.sin(i*2.7)*2;
      person(x,z,i%3===0?-Math.PI/2:Math.PI/2,i%5===0?'talk':'walk');
    }
    for(const x of [451,486,489])for(const z of [187.5,198.8,208.5,219.2])
      person(x,z,x>480?-Math.PI/2:Math.PI/2,'talk');
    for(const x of [462.5,478.6])for(const z of [198.4,208.3]){
      person(x,z,.44,'phone');
      person(x+.4,z+.6,-Math.PI,'talk');
    }
    for(let i=0;i<10;i++)person(444.8+Math.sin(i)*1.18,181.6+i*4.8,i%2?0:Math.PI);
    for(const [x,z] of [[204.4,188],[204.8,207],[202.9,218],[282,204],[290,205],[541,274],[549,295],[560,240]])
      person(x,z,Math.PI*.46,'stand');
    for(const x of [489,516])bench(x,347.6);
    grove(493,321.5,3,3.9);
    grove(514,358,3,4.6);
  }
  lamps();
  return {layers,boxes,rounds,crowns,trunks,bulbs,lights,barriers,trees,people};
}

const layouts=[realmLayout(false),realmLayout(true)];
export function districtBarriers(modern,trees=true){
  const layout=layouts[edition(modern)];
  return trees?[...layout.barriers,...layout.trees]:[...layout.barriers];
}

function instances(parent,name,geometry,parts,options={}){
  const {ground=false,emissive=false}=options;
  const material=new T.MeshBasicMaterial();
  material.sunlit=emissive?new T.MeshStandardMaterial({emissive:0xffd99c,emissiveIntensity:0}):
    new T.MeshLambertMaterial();
  const mesh=new T.InstancedMesh(geometry,material,parts.length);
  const matrix=new T.Matrix4(),size=new T.Vector3(),color=new T.Color();
  parts.forEach(([x,y,z,w,h,d,c,a=0],i)=>{
    mesh.setMatrixAt(i,matrix.makeRotationY(a).scale(size.set(w,h,d)).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(c));
  });
  mesh.name=name;
  mesh.userData.noSunCast=ground || emissive;
  parent.add(mesh);
  return material;
}

export function districtRealm(parent){
  const group=new T.Group();
  group.name='Südbahnhof district · streets and courts';
  parent.add(group);
  const cube=new T.BoxGeometry(),column=new T.CylinderGeometry(.5,.5,1,16);
  const crown=new T.IcosahedronGeometry(.5,2);
  const eye=new T.Vector3();
  const editions=layouts.map((layout,i)=>{
    const phase=new T.Group(),grove=new T.Group();
    phase.name=i?'2026 · station district':'1942 · station district';
    grove.name='Station district · street and garden trees';
    group.add(phase);phase.add(grove);
    const {layers,boxes,rounds,crowns,trunks,bulbs,lights}=layout;
    const tiles=layers.flatMap((tile,j)=>{
      const visible=layers.slice(j+1).reduce((pieces,over)=>pieces.flatMap(piece=>subtract(piece,over)),[tile]);
      return visible.map(({l,t,r,b,y,color})=>[(l+r)/2,y-.29,(t+b)/2,r-l,.58,b-t,color]);
    });
    instances(phase,'District paving, roads and gardens',cube,tiles,{ground:true});
    instances(phase,'District paving joints and street furniture',cube,boxes);
    instances(phase,'District fountains and lamp posts',column,rounds);
    instances(grove,'District tree crowns',crown,crowns);
    instances(grove,'District tree trunks',column,trunks);
    const lanterns=instances(phase,'District lantern glass',i?cube:column,bulbs,{emissive:true});
    const glow=glows(phase,lights,.54,false);
    glow.traverse(object=>{
      object.userData.noSunCast=true;
      if(object.isMesh)object.raycast=()=>{};
    });
    const crowd=layout.people.length?visitors(phase,layout.people,true,{byPerson:new Map()},true):null;
    if(crowd)phase.getObjectByName('Großer Platz · visitors').name='2026 · station district visitors';
    return {phase,grove,lanterns,glow,crowd};
  });
  function update(modern,light,trees,camera){
    const active=edition(modern),night=light==='night',late=light==='late';
    editions.forEach(({phase,grove,lanterns,glow,crowd},i)=>{
      phase.visible=i===active;
      grove.visible=trees;
      glow.setLight(night,late);
      lanterns.sunlit.emissiveIntensity=night?1.8:late?.46:0;
      if(phase.visible && crowd && camera)crowd(phase.worldToLocal(eye.copy(camera.position)));
    });
  }
  update(false,'day',true);
  return update;
}
