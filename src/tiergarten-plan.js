// Local metres, +Z south. Digitisation and interpretation in docs/south-approach.md.
import {crossingAt,pointOnAxis,RUNDER_PLATZ} from './alignment.js';
import {arc,inside,parcels} from './runder-plan.js';
import {potsdamerEdge} from './potsdamer-edge.js';
import {entrance} from './square.js';

export const halfRoad=33,walkEdge=45,treeLine=50;
export const southJunction=1109;
export const boulevardFlare=1694;
export const boulevardStart=1750;
const near=x=>crossingAt(x)-23,far=x=>crossingAt(x)+23;
const rim=RUNDER_PLATZ.z-RUNDER_PLATZ.r;
const {r,z}=RUNDER_PLATZ;
const throat=74;
const shoulder=47;
const northTie=x=>crossingAt(x)-31,southTie=x=>crossingAt(x)+31;
export const avenuePlans=[
  [[-entrance,405],[entrance,405],[entrance,477],[halfRoad,509],[halfRoad,northTie(halfRoad)],
    [-halfRoad,northTie(-halfRoad)],[-halfRoad,509],[-entrance,477]],
  [[-halfRoad,southTie(-halfRoad)],[halfRoad,southTie(halfRoad)],[halfRoad,z-throat],[-halfRoad,z-throat]],
  [[-halfRoad,z+throat],[halfRoad,z+throat],[halfRoad,boulevardFlare],[60,boulevardStart],
    [-60,boulevardStart],[-halfRoad,boulevardFlare]]
];

// Shared by the ground mesh, collision checks and the plan comparison.
export const surfaces=[],surfaces2026=[];
const planting=[];
// Bucket by 64 m cells as patches are added. Some planting is generated
// before the plan is complete and must see just the surfaces built so far.
const groundCells=new Map();
const groundKey=(i,j)=>i*1024+j;
let phase=0;
function patch(kind,y,points,rise){
  const piece={kind,y,points,phase};
  if(rise)piece.rise=rise;
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  const right=Math.floor(Math.max(...xs)/64),end=Math.floor(Math.max(...zs)/64);
  for(let i=Math.floor(Math.min(...xs)/64);i<=right;i++){
    for(let j=Math.floor(Math.min(...zs)/64);j<=end;j++){
      const key=groundKey(i,j);
      if(!groundCells.has(key))groundCells.set(key,[]);
      groundCells.get(key).push(piece);
    }
  }
  if(phase!==2026)surfaces.push(piece);
  if(phase!==1942)surfaces2026.push(piece);
  return piece;
}
const at=(v,x)=>typeof v==='function'?v(x):v;
function band(kind,y,l,r,a,b,rise){
  return patch(kind,y,[[l,at(a,l)],[r,at(a,r)],[r,at(b,r)],[l,at(b,l)]],rise);
}
// A continuous strip with mitred joints. Half-width can taper at the tie-in.
function strip(kind,y,vertices){
  const left=[],right=[];
  const normal=([x,z],[u,v])=>{
    const d=Math.hypot(u-x,v-z);
    return [(z-v)/d,(u-x)/d];
  };
  vertices.forEach(([x,z,w,opposite=w],i)=>{
    const prev=Math.max(1,i);
    const a=normal(vertices[prev-1],vertices[prev]);
    const j=Math.min(i,vertices.length-2);
    const b=normal(vertices[j],vertices[j+1]);
    const k=1/(1+a[0]*b[0]+a[1]*b[1]);
    const dx=k*(a[0]+b[0]),dz=k*(a[1]+b[1]);
    left.push([x+dx*w,z+dz*w]);right.push([x-dx*opposite,z-dz*opposite]);
  });
  return patch(kind,y,left.concat(right.reverse()));
}

// Cover conflicting present-day road stubs only within the redesigned land.
band('park',.06,-360,304,477,near);
band('park',.06,-114,92,far,1055);
phase=1942;
patch('park',.07,[[-119,965],[214,960],[332,930],[325,1100],[315,1138],[-209,1194],[-209,1120]]);
phase=2026;
patch('park',.07,[[-119,965],[214,960],[332,930],[323,988],[183,1042],[76,1070],[33,1080],[-209,1194],[-209,1120]]);
phase=0;
const plinth=patch('plinth',.09,[[-541,1179],[-391,1134],[310,1134],[320,1260],[286,1300],
  [203,1523],[171,1602],[339,1634],[321,1715],[481,1752],[415,1960],
  [269,1895],[109,1836],[98,1784],[128,1716],[67,1716],
  [-93,1693],[-163,1660],[-212,1647],[-211,1610],[-541,1610]]);
const footprint=plinth.points.map(([u,v])=>{
  const {x,z}=pointOnAxis(v,u);
  return [x,z];
});

// The present-day water layer runs underneath the reconstructed plaza.
// Skip its mirror only if every ray within reach crosses the solid plinth.
export function plinthCoversWater({x,y,z},level,reach){
  if(level>=plinth.y || y<=plinth.y || !inside(footprint,x,z))return false;
  const radius=reach*(y-plinth.y)/(y-level);
  for(let i=0,j=footprint.length-1;i<footprint.length;j=i++){
    const [u,v]=footprint[j],[a,b]=footprint[i];
    const dx=a-u,dz=b-v;
    const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
    if((x-u-t*dx)**2+(z-v-t*dz)**2<=radius*radius)return false;
  }
  return true;
}
// Formal garden between the two west ranges. Beds and edging are illustrative.
band('stone',.19,-445,-296,1198,1570);
for(let v=1210;v<1560;v+=90){
  band('grass',.21,-410,-331,v,v+75);
  for(const x of [-429,-312])for(let i=0;i<5;i++)planting.push([x,v+8+i*15]);
}
band('stone',.32,232,308,459,477);
band('grass',.22,-634,-517,443,462);
band('grass',.22,-485,-384,443,462);
band('stone',.32,-634,-360,462,477);

// [centre Z, half-width, elevation of the gravel at the end of the ramp].
export const eastEntrances=[[772,2,.26],[898,3,.24]];
const southPath=[1069,3,.25];
export const vergeEnd=southPath[0]-southPath[1];
function mouths(side){
  return side<0?[[898,3,.24],[1069,3,.24]]:[...eastEntrances,southPath];
}
// Continue the raised east lawn down to park level. At each path mouth
// the two triangular cheeks follow the descent of the granite ramp and
// then fall away under the gravel. These are also the walking planes.
function eastVerge(){
  const fall=x=>.42-.36*(x-55)/7;
  const slope=(a,b)=>band('grass',.42,55,62,a,b,fall);
  slope(490.38,near);
  let start=far;
  for(const [v,r,gravel] of eastEntrances){
    const h=gravel-.04;
    slope(start,v-r-4);
    start=v+r+4;
    for(const dir of [-1,1]){
      const a=v+dir*r,b=a+dir*4;
      patch('grass',.42,[[55,a],[55,b],[62,b]],fall);
      patch('grass',.42,[[55,a],[62,b],[62,a]],
        (x,z)=>.42-(.42-h)*(x-55)/7-(h-.06)*dir*(z-a)/4);
      patch('grass',h,[[62,a],[62,b],[66,a]],
        (x,z)=>h-(h-.06)*(x-62+dir*(z-a))/4);
    }
    band('grass',h,62,66,v-r,v+r,x=>h-(h-.06)*(x-62)/4);
  }
  slope(start,vergeEnd);
}
eastVerge();
const oblique=offset=>x=>crossingAt(x)+offset;
// Use the same limits for the granite drops and the 2026 gaps in the kerb.
const northCrossing=[oblique(-38),oblique(-32)],southCrossing=[oblique(32),oblique(38)];
const parkCrossing=[894,902];
function easternKerb(start,end,gaps){
  for(const [a,b] of gaps){
    band('edge',.47,33,33.5,start,a);
    phase=1942;
    band('edge',.47,33,33.5,a,b);
    phase=0;
    start=b;
  }
  band('edge',.47,33,33.5,start,end);
}
// Shared chord indices keep the bevel clear of both walking ramps.
export const dropStart=9,dropEnd=13;
const corners=[];
for(const s of [-1,1]){
  const outer=s<0?-360:308;
  // Follow the narrowing gateway with a paved shoulder outside each walk.
  patch('stone',.455,[[s*walkEdge,477],[s*56,477],[s*walkEdge,509]]);
  band('stone',.43,s*walkEdge,outer,477,490);
  band('edge',.415,s*walkEdge,outer,490,490.38);
  for(const [a,b] of [[477,northTie],[southTie,1084],[1134,rim+7]]){
    if(s>0 && a===1134)phase=1942;
    const start=s>0 && a===477?478.5:a;
    if(start!==a){
      // Meet the end of the promenade ramp at .40 m, then climb at 4%.
      const rise=top=>(x,z)=>.4+(top-.4)*(z-477)/1.5;
      band('stone',.46,halfRoad,walkEdge,477,start,rise(.46)).paving='avenue';
      band('edge',.47,halfRoad,halfRoad+.5,477,start,rise(.47));
      band('edge',.48,walkEdge-.5,walkEdge,477,start,rise(.48));
    }
    if(s>0 && a!==1134){
      band('stone',.46,halfRoad,walkEdge,start,b).paving='avenue';
      easternKerb(start,b,a===477?[northCrossing]:[southCrossing,parkCrossing]);
    }else{
      band('stone',.46,s*halfRoad,s*walkEdge,a,b);
      band('edge',.47,s*halfRoad,s*(halfRoad+.5),a,b);
    }
    band('edge',.48,s*(walkEdge-.5),s*walkEdge,start,b);
  }
  phase=0;
  patch('stone',.46,[[s*halfRoad,z+r-7],[s*walkEdge,z+r-7],[s*walkEdge,boulevardFlare],
    [s*92,boulevardStart],[s*60,boulevardStart],[s*halfRoad,boulevardFlare]]);
  patch('edge',.47,[[s*halfRoad,z+r-7],[s*(halfRoad+.5),z+r-7],[s*(halfRoad+.5),boulevardFlare],
    [s*60.5,boulevardStart],[s*60,boulevardStart],[s*halfRoad,boulevardFlare]]);
  band('grass',.42,s*walkEdge,s*55,490.38,near);
  let start=far;
  for(const [v,r] of mouths(s)){
    band('grass',.42,s*walkEdge,s*55,start,v-r);
    start=v+r;
  }
  band('grass',.42,s*walkEdge,s*55,start,1084);
  for(let v=515;v<near(s*treeLine)-8;v+=13)planting.push([s*treeLine,v]);
  for(let v=608;v<1081;v+=13)planting.push([s*treeLine,v]);
  // Short lateral rows inferred from the film model, clipped by the approach.
  for(let x=63;x<=245;x+=13)for(const v of [502,515]){
    if(v<near(s*x)-15)planting.push([s*x,v]);
  }
  // Round the four returns in oblique coordinates. The quadratic is
  // tangent to the avenue at t=0 and to the cross street at t=1.
  const end=s<0?-360:304;
  for(const dir of [-1,1]){
    const atCorner=(u,v)=>[s*u,crossingAt(s*u)+dir*v];
    const curve=Array.from({length:17},(_,i)=>{
      const t=i/16;
      return atCorner(33+14*t*t,17+14*(1-t)**2);
    });
    const outerEdge=[atCorner(47,23),atCorner(45,23),atCorner(45,31)];
    const corner=patch('stone',.46,[...curve,...outerEdge]);
    if(s>0)corner.paving='return';
    const lip=curve.map(([x,v],i)=>[x+s*.5*(1-i/16),v+dir*.5*i/16]);
    const kerbArc=(i,j)=>patch('edge',.47,[...curve.slice(i,j+1),...lip.slice(i,j+1).reverse()]);
    if(s<0)kerbArc(0,16);
    else{
      // Unmarked through-walk at x=40. Each chord gets a planar 1.25 m
      // run down to the asphalt, also used to calculate the walking floor.
      kerbArc(0,dropStart);
      kerbArc(dropEnd,16);
      for(let i=dropStart;i<dropEnd;i++){
        const [l,a]=curve[i],[r,b]=curve[i+1];
        patch('stone',.46,[[l,a],[r,b],[r,b-dir*1.25],[l,a-dir*1.25]],
          (x,z)=>.46+dir*.048*(z-a-(b-a)*(x-l)/(r-l)));
      }
    }
    const kerb=oblique(dir*17),back=oblique(dir*17.5);
    const side=band('stone',.46,s*shoulder,end,kerb,oblique(dir*23));
    if(s>0)side.paving='side';
    if(s<0)band('edge',.47,-shoulder,end,kerb,back);
    else{
      band('edge',.47,shoulder,51,kerb,back);
      band('edge',.47,57,end,kerb,back);
      phase=1942;
      band('edge',.47,51,57,kerb,back);
      phase=0;
    }
    corners.push(curve);
  }
}
// Continue both oblique lanes through the opening. End their shared
// divider before the pedestrian crossings on either side of the avenue.
const [nw,sw,ne,se]=corners;
export const eastCorners=[ne,se];
patch('junction',.4,[...nw.toReversed(),...ne,...se.toReversed(),...sw]);
for(const side of [-1,1]){
  const end=side<0?-360:304;
  band('junction',.4,side*shoulder,end,x=>crossingAt(x)-17,x=>crossingAt(x)+17);
  band('divider',.43,side*65,end,x=>crossingAt(x)-.52,x=>crossingAt(x)+.52);
}
// Flush granite transition at the south gate. The drainage joint stays
// inside the threshold and the two flanking pedestrian ramps remain clear.
band('edge',.444,-33,33,475.64,475.86);
band('stone',.442,-33,33,475.86,476.78);
band('edge',.444,-33,33,476.78,477);
phase=1942;
band('threshold',.42,-33,33,405,477);
phase=2026;
band('stone',.42,-33,33,405,477);
for(const x of [-30,-28,28,30])band('edge',.435,x-.16,x+.16,405,477);
// Inlay the paint in the granite. Walking over a stripe should not raise
// the camera or put a coplanar face on top of the crossing.
function stripes(start,end,width,lay){
  let last=start;
  for(let v=start+1;v<end;v+=2){
    lay('crossing',last,v);
    lay('mark',v,v+width);
    last=v+width;
  }
  lay('crossing',last,end);
}
for(const [a,b] of [northCrossing,southCrossing,parkCrossing]){
  band('crossing',.46,32,33,a,b,x=>.43+.03*(x-32));
  // Carry the crossing mask under the footway to cut the bevel as well.
  band('crossing',.43,33,33.6,a,b);
}
for(const [a,b] of [northCrossing,southCrossing])band('crossing',.43,-33.6,32,a,b);
for(const dir of [-1,1]){
  // Lap each end by 1 mm. The sloping and level quads have different
  // spans, so the shared oblique edges round differently in Float32.
  const start=15.999,end=17.001;
  band('crossing',.46,51,57,oblique(dir*start),oblique(dir*end),
    (x,z)=>.43+.03*(dir*(z-crossingAt(x))-start)/(end-start));
}
for(const [l,r] of [[51,52],[56,57]])band('crossing',.43,l,r,oblique(-16),oblique(16));
stripes(-16,16,.85,(kind,a,b)=>band(kind,.43,52,56,oblique(a),oblique(b)));
band('crossing',.43,-33.6,8,...parkCrossing);
band('crossing',.43,8,32,894,895);
band('crossing',.43,8,32,901,902);
stripes(8,32,.8,(kind,l,r)=>band(kind,.43,l,r,895,901));
// Retain the west and southern crossings beyond the east walk.
band('crossing',.43,-51,-57,oblique(-17),oblique(17));
for(let v=-15;v<16;v+=2)band('mark',.445,-52,-56,oblique(v),oblique(v+.85));
band('crossing',.43,-33.6,33.6,1065,1073);
for(const [side,v] of [[-1,898],[-1,1069],[1,1069]])
  for(let x=9;x<32;x+=2)band('mark',.445,side*x,side*(x+.8),v-3,v+3);
// Long central reservation with a break at the south cross street.
phase=1942;
for(const [a,b] of [[611,1084],[1134,rim]]){
  band('stone',.46,-7,7,a,b);
  band('grass',.48,-6,6,a+2,b-2);
}

phase=2026;
for(const [a,b] of [[611,893],[903,1064],[1074,1084]]){
  band('stone',.46,-7,7,a,b);
  band('grass',.48,-6,6,a+2,b-2);
}
phase=0;

// Twin arms around the long island, merging into the current streets at
// the limits of this study. Avoid drawing the possible tunnel ramps as lanes.
function connector(line,y){
  strip('stone',y-.05,line.map(([x,v,w])=>[x,v,w+4]));
  strip('street',y,line);
}
connector([[-595,1259,6],[-562,1223,8],[-545,1181,9],[-524,1162,10],
  [-447,1140,10],[-386,1120,10],[-336,1116,10]],.27);
phase=1942;
connector([[229,1109,9],[296,1115,7],[342,1121,6]],.27);
for(const sign of [-1,1]){
  const lane=southJunction+sign*14;
  connector([[-340,1116+sign*4,5],[-283,lane+4,7],[-211,lane,7],
    [191,lane,7],[233,1109+sign*4,5]],.28);
}
phase=0;
// Fillets tie each transverse arm into the central avenue.
for(const side of [-1,1])for(const dir of [-1,1]){
  const x=side*halfRoad,v=southJunction+dir*21;
  patch('fillet',.29,[[x,v],[x+side*16,v],[x+side*8,v+dir*2],[x+side*3,v+dir*6],[x,v+dir*15]]);
}
// Diagonal to Potsdamer Platz. End within the round paving and the base road.
phase=1942;
const diagonal=[[61,z-51,12],[159,1401,11],[266,1316,10],[327,1261,6]];
strip('stone',.26,diagonal.map(([x,v,w])=>[x,v,w+5]));
strip('street',.31,diagonal);

// The 2026 connection uses the gap between the real towers. The street
// stays north of the pedestrian route, with a break in the avenue median.
phase=2026;
for(const [a,b] of [[1134,1289],[1326,rim]]){
  band('stone',.46,-7,7,a,b);
  band('grass',.48,-6,6,a+2,b-2);
}
for(const [a,b] of [[1136,1291],[1323,1432]]){
  band('stone',.46,33,39,a,b);
  band('edge',.47,33,33.5,a,b);
}
for(const sign of [-1,1]){
  const lane=southJunction+sign*14;
  connector([[-340,1116+sign*4,5],[-283,lane+4,7],[-211,lane,7],
    [33,lane,7],[63,1129+sign*5,5]],.28);
}
connector([[60,1127,7],[138,1172,5],[193,1200,5],[235,1220,5],[277,1214,5],[334,1206,5]],.31);
connector([[270,1135,2.8],[281,1214,2.8]],.32);
connector([[80,1138,3],[188,1140,3],[252,1134,3],[275,1141,3],[342,1136,3]],.31);
connector([[271,1135,4],[264,1111,4],[258,1065,4],[242,1024,3]],.32);
// Potsdamer Straße and the return towards the north-south avenue.
connector([[31,1308,11],[116,1297,11],[223,1281,8],[319,1268,7],[337,1267,6]],.35);
connector([[31,1090,6],[148,1056,5],[242,1018,4],[275,1000,4]],.33);
// The south storefronts are set farther back. Carry the same paving level
// across the tree row up to both thresholds, keeping the copper line in place.
export const promenadeLine=[[61,1481,9],[123,1431,25,11],[159,1402,26,11],[197,1373,26,11],
  [264,1321,21,11],[301,1295,14,10],[330,1280,8]];
// The copper inlay now sits flush within this single walking surface.
export const promenadeSurface=strip('stone',.39,promenadeLine);
// Forecourts and pedestrian links into the tower cluster.
patch('stone',.23,[[37,1126],[142,1162],[242,1215],[316,1202],[323,1264],[36,1306]]);
patch('stone',.22,[[35,1307],[323,1271],[329,1342],[267,1423],[191,1514],[111,1486],[42,1419]]);
strip('stone',.36,[[39,1330,5],[113,1319,5],[211,1304,4],[303,1288,6]]);
strip('stone',.37,[[101,1322,3],[107,1384,3],[115,1436,3]]);
strip('stone',.36,[[148,1411,4],[189,1420,4],[265,1443,3]]);
for(let i=0;i<8;i++){
  band('mark',.412,163+i*1.4,163.75+i*1.4,1276,1305);
}
phase=0;

// Runder Platz. Two half-annuli share radial seams and leave the inner
// apron intact. The six carriageways overlap the annulus, short of its core.
const disc=radius=>arc(radius,0,360,96).slice(0,-1);
patch('stone',.25,disc(r));
// Continue the outer apron beneath the two arcades, matching their 52°
// span while leaving the street mouths clear.
for(const angle of [0,180]){
  patch('stone',.275,[...arc(r+10,angle-26,angle+26,46),
    ...arc(r-.12,angle+26,angle-26,46)]);
}
for(const a of [0,180]){
  patch('ring',.38,[...arc(86,a,a+180,48),...arc(59,a+180,a,48)]);
}
patch('edge',.44,disc(53));
patch('stone',.46,disc(51));
for(const {holes,year} of parcels){
  phase=year||0;
  for(const court of holes)patch('yard',.2,court);
}
phase=0;

// Short northwest spur, service street and the southwest canal approach.
connector([[-60,1482,9],[-137,1418,8],[-198,1418,7]],.32);
connector([[-201,1123,4.5],[-201,1403,4.5],[-198,1418,6],[-198,1627,6],[-205,1650,6]],.30);
connector([[-60,1578,12],[-123,1628,11],[-150,1649,10],[-169,1656,8],
  [-205,1650,7],[-242,1642,6]],.33);

// Eastern fork. Connect the oblique streets around the triangular parcel
// to the two ends of the Potsdamer frontage and the surviving canal road.
connector([[60,1578,9],[125,1630,9],[139,1645,9],[149,1674,10],
  [319,1716,10],[480,1755,9],[500,1755,4]],.32);
const canal=[[409,1963,5],[269,1900,8],[145,1842,8],[121,1837,7],[113,1832,6],
  [109,1824,6],[107,1788,6],[149,1674,7]];
phase=2026;
potsdamerEdge({patch,strip},canal);
phase=1942;
connector([...canal,[188,1557,7],
  [223,1460,7],[276,1307,7],[299,1286,6]],.305);
phase=0;
// Continue the cross streets beyond the long yards to the canal-side road.
connector([[356,1626,5],[319,1716,6],[269,1888,6],[254,1931,4]],.34);
connector([[493,1724,4],[480,1755,5],[461,1828,5],[419,1956,4],[409,1963,4]],.33);
// The thin central line on the plan is interpreted as a low divider.
// Stop both segments before the junctions.
strip('divider',.37,[[166,1678.2,1.4],[305,1712.5,1.4]]);
strip('divider',.37,[[334,1719.6,1.4],[464,1751.1,1.4]]);
phase=1942;
connector([[163,1212,5],[174,1186,6],[197,1195,7],[273,1230,7],[313,1250,6],[332,1272,6]],.30);
connector([[324,1118,6],[324,1209,6],[328,1256,6],[333,1281,6]],.315);

phase=0;
// Park paths terminate at the outer walks. The west path stops east
// of the current watercourse, whose historic crossing is unresolved.
strip('path',.24,[[-375,821,3],[-293,858,3],[-199,866,3],[-108,878,3],[-63,898,3],[-44,898,3]]);
strip('path',.24,[[-344,948,3],[-185,1004,3],[-63,1069,3],[-44,1069,3]]);
strip('path',.24,[[44,898,3],[63,898,3],[140,938,3],[242,965,3],[293,982,3]]);
strip('path',.25,[[44,1069,3],[63,1069,3],[138,1040,3],[237,1007,3],[293,982,3],[351,933,3]]);
strip('path',.26,[[44,772,2],[63,772,2],[100,821,2],[179,895,2],[293,982,2]]);
// Illustrative walks close the two lawn circuits on the landward side.
strip('path',.255,[[-293,858,2.3],[-318,894,2.3],[-344,948,2.3]]);
strip('path',.235,[[-76,far(-76)-.3,2.4],[-76,far(-76)+10,2.4],[-96,642,2.4],
  [-168,723,2.4],[-199,866,2.4]]);
strip('path',.27,[[111,far(111)-.3,2.4],[111,far(111)+10,2.4],[97,620,2.4],[164,700,2.4],[100,821,2.4]]);
// Triangulate each little ramp separately. Its top covers the last
// few centimetres of edging, and the other end meets the gravel flush.
for(const side of [-1,1])for(const [v,r,h] of mouths(side)){
  if(side>0 && v<=898)band('apron',.49,43.4,44.4,v-r,v+r,x=>.46+.03*(x-43.4));
  band('apron',.49,side*44.4,side*55,v-r,v+r);
  band('apron',.49,side*55,side*62,v-r,v+r);
  surfaces.at(-1).rise=(x,z)=>.49-(.49-h-.0003)*(Math.abs(x)-55)/7;
}
for(const x of [-76,111]){
  const h=x<0?.235:.27;
  band('apron',.465,x-2.4,x+2.4,far,u=>far(u)+9);
  surfaces.at(-1).rise=(u,v)=>.465-(.465-h-.0003)*(v-far(u))/9;
}
// Local widening at the fork, a street landing and a dry western lookout.
band('apron',.271,98,102,819,823);
band('apron',.253,346,354,928,938);
band('apron',.245,-389,-372,815,827);
// Replace the modern strip of buildings north of the new cross street with
// planting, leaving gaps along the diagonal paths and the edge of the road.
for(let x=164;x<=308;x+=16)for(let v=990;v<=1070;v+=16){
  const u=x+3*Math.sin(x+v),t=v+3*Math.cos(x-v);
  if(surfaceHeight(u,t)<.1)planting.push([u,t]);
}

// Irregular groups around open lawns. Keep the western stream and
// the eastern building line outside the planting envelope.
for(const [cx,cz,rx,rz] of [
  [-112,702,42,70],[-224,770,78,42],[-265,919,65,45],[-118,965,40,56],
  [-253,1037,59,34],[119,674,46,58],[222,710,53,96],[109,859,42,50],
  [219,903,54,43],[109,992,44,41],[250,1050,40,30]
]){
  for(let i=0;i<rx*rz/60;i++){
    const a=i*2.39996+cx,k=Math.sqrt(i*60/(rx*rz));
    const x=cx+rx*k*Math.cos(a)+2*Math.sin(i),v=cz+rz*k*Math.sin(a)+2*Math.cos(i);
    if(x>285 || v<crossingAt(x)+50 || surfaceHeight(x,v)>.1 ||
      planting.some(([u,w])=>(u-x)**2+(w-v)**2<8**2))continue;
    planting.push([x,v]);
  }
}

// Keep the crowns clear where the diagonal walks meet the avenue.
const paths=surfaces.filter(p=>p.kind==='path');
export const parkTrees=planting.filter(([x,v])=>!paths.some(({points})=>
  points.some(([a,b],i)=>{
    const [c,d]=points[(i+1)%points.length],dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
    return Math.hypot(a+t*dx-x,b+t*dz-v)<5;
  })
));

export const approachEnd=Math.max(...surfaces.flatMap(s=>s.points.map(p=>p[1])));

// Keep the park edge north of the retained buildings. Flank the diagonal
// only where the contemporary street opens out into small squares.
export const sharedTrees=parkTrees.filter(([x,v])=>x<128||v<980);
// Plant the wider southeast edge only. Keep a clear line between the towers.
export const promenadeTrees=[[107,1453],[118,1444],[129,1436],[140,1427],[151,1418],
  [162,1409],[173,1401],[184,1392],[195,1384],[206,1375],[217,1367],[228,1358],
  [239,1349],[250,1341],[261,1332]];
export const seats=promenadeTrees.filter((_,i)=>i%2===0).map(([x,v])=>[x-1.45,v-1.9]);
export const lights=[[100,1443],[122,1427],[140.8,1412.5],[166,1392],[188,1376],
  [206.8,1361.5],[232,1342],[254,1325],[277,1306]];
export const linkTrees=[...promenadeTrees,[54,1151],[66,1157],[78,1163],[90,1164],[102,1168],
  [56,1322],[70,1320],[84,1318],[99,1316],[115,1314],[129,1312],
  [90,1472],[101,1463],[112,1454],[148,1483],[161,1488],[174,1493],
  [275,1330],[286,1322],[297,1314],[308,1306]];
// Low, shielded route markers are confined to the contemporary park.
export const pathLights=[];
for(const {points} of paths){
  const line=points.slice(0,points.length/2).map(([x,z],i)=>
    [(x+points.at(-1-i)[0])/2,(z+points.at(-1-i)[1])/2]);
  for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],[c,d]=line[j],length=Math.hypot(c-a,d-b);
    const n=Math.round(length/33);
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,u=a+(c-a)*t,v=b+(d-b)*t;
      const x=u-(d-b)*3.75/length,z=v+(c-a)*3.75/length;
      if(Math.abs(x)<60 || Math.abs(x)>344 || surfaceHeight(x,z,true)>.1 ||
        parkTrees.some(([m,k])=>Math.hypot(x-m,z-k)<3) ||
        pathLights.some(p=>Math.hypot(x-p.x,z-p.z)<18))continue;
      pathLights.push({x,z,u,v,w:.22,d:.22});
    }
  }
}
export const avenueLights=[];
for(const side of [-1,1]){
  for(const v of [504,526,619,651,683,715,747,783,815,847,879,917,949,981,1013,1045,1078])
    avenueLights.push([side*35,v,side,0]);
  for(let u=62;u<=290;u+=32)for(const dir of [-1,1]){
    const x=side*u;
    avenueLights.push([x,crossingAt(x)+dir*19.5,0,dir]);
  }
}
export const trees2026=[...sharedTrees,...linkTrees];

export function surfaceHeight(x,z,modern=false){
  let height=modern && x>=-389 && x<=-372 && z>=815 && z<=827 ? .272 : 0;
  const cell=groundCells.get(groundKey(Math.floor(x/64),Math.floor(z/64)));
  const year=modern?2026:1942;
  for(const {points,y,rise,phase} of cell??[]){
    if(y<=height || (phase && phase!==year))continue;
    if(inside(points,x,z))height=rise?Math.max(height,rise(x,z)):y;
  }
  if(avenuePlans.some(p=>inside(p,x,z)))height=Math.max(height,.4);
  return height;
}
