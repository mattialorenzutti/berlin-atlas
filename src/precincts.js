import {runderBlocks} from './runder-plan.js';
import {square,governmentSites} from './square.js';
import {boulevardStart} from './tiergarten-plan.js';
import {gardenWings} from './palace.js';
import {ARCH_DISTANCE,AXIS_LENGTH,stationAt} from './alignment.js';
// Approximate extents traced on the supplied 736 × 462 plan, north to the right.
// Pixel 139 is the station, 294 the arch. Internal wings and heights are inferred.
const plots=[
  [167,142,221,160,'double'],[167,165,225,184,'comb'],[165,189,225,207,'comb'],
  [199,91,225,130,'u'],[229,91,260,130,'double'],[230,142,260,155,'court'],
  [230,160,260,174,'court'],[230,177,260,207,'double'],[267,123,322,136,'bar'],
  [267,141,322,151,'bar'],[267,156,286,181,'court'],[289,157,303,176,'round'],
  [306,156,321,180,'u'],[267,184,288,206,'court'],[291,184,314,206,'u'],
  [318,210,335,218,'court'],[346,210,362,218,'court'],[348,160,359,172,'bar'],
  [366,179,386,198,'court'],[366,201,388,218,'u'],[395,179,422,218,'double'],
  [435,193,473,219,'double'],[482,192,500,218,'court'],[511,201,545,218,'double'],
  [520,188,544,198,'bar'],[550,192,565,218,'court'],[570,194,597,218,'comb'],
  [602,197,622,218,'u'],[626,205,649,218,'bar'],
  [165,271,201,306,'court'],[205,260,226,289,'court'],[231,260,255,284,'court'],
  [258,260,282,287,'court'],[207,294,225,312,'u'],[230,292,263,313,'court'],
  [267,295,288,312,'bar'],[296,275,327,294,'court'],[296,300,337,313,'bar'],
  [298,257,323,271,'bar'],[318,244,337,255,'court'],[346,266,352,294,'bar'],
  [346,300,372,312,'court'],[356,243,376,265,'court'],[356,271,374,294,'u'],
  [382,243,425,252,'bar'],[382,256,425,269,'comb'],[393,275,412,293,'round'],
  [414,275,433,292,'court'],[381,299,419,312,'double'],[424,299,442,312,'court'],
  [445,295,466,311,'round'],[431,243,444,269,'bar'],[448,245,461,268,'round'],
  [465,243,483,269,'u'],[471,296,484,311,'bar'],[487,295,500,311,'round'],
  [503,244,517,269,'court'],[509,298,546,311,'double'],[536,243,553,284,'double'],
  [557,244,569,270,'bar'],[574,244,590,270,'court'],[595,243,617,252,'bar'],
  [258,330,272,352,'bar'],[258,358,272,381,'bar'],[285,330,334,353,'double'],
  [286,358,309,378,'u'],[312,358,328,369,'bar']
];

export const wings=[],courts=[];
// Main blocks south of Tiergarten. Rounded from the Ullstein sheet.
// Bounds [west, east, north, south, courts along Z, height].
const parkBlocks=[
  [-530,-445,1198,1610,4,26],[-296,-211,1198,1610,4,26],
  [-191,-105,1150,1402,0,36]
];
export const precinctCount=plots.length+parkBlocks.length+runderBlocks.length+4+governmentSites.length;
function wing(x,z,w,d,h,round=false){
  wings.push({x,z,w,d,h,round});
}
function court(x,z,w,d,h,type='court'){
  courts.push({x,z,w,d});
  const t=Math.min(24,w*.24,d*.24);
  wing(x,z-d/2+t/2,w,t,h);
  if(type!=='u' && type!=='comb')wing(x,z+d/2-t/2,w,t,h);
  const open=type==='u'||type==='comb';
  const n=type==='comb'?Math.max(3,Math.round(w/56)):type==='double'?3:2;
  for(let i=0;i<n;i++)wing(x+(i/(n-1)-.5)*(w-t),z+(open?t/2:0),t,d-(open?1:2)*t,h);
}
for(const [left,top,right,bottom,type] of plots){
  const x=((top+bottom)/2-231)*7,z=(stationAt(left)+stationAt(right))/2;
  const w=(bottom-top)*7,d=stationAt(left)-stationAt(right);
  const h=Math.abs(x)<300?36:26;
  if(type==='bar'||type==='round')wing(x,z,w,d,type==='round'?45:h,type==='round');
  else court(x,z,w,d,h,type);
}
for(const [l,r,n,s,bays,h] of parkBlocks){
  const w=r-l,d=s-n,x=(l+r)/2,z=(s+n)/2;
  if(!bays){wing(x,z,w,d,h);continue}
  courts.push({x,z,w,d});
  const t=Math.min(20,w*.23);
  for(const side of [-1,1])wing(x+side*(w-t)/2,z,t,d,h);
  for(let i=0;i<=bays;i++)wing(x,n+t/2+i*(d-t)/bays,w-2*t,t,h);
}
// End wings of the garden court on the west side of the avenue.
wing(-370.5,1600,149,20,26);
wing(-370.5,1580,46,20,29);
// Four corners framing the octagonal plaza, clear of its radial streets.
export const circle={x:-287,z:stationAt(340),r:94};
for(const sign of [-1,1])for(const end of [-1,1]){
  const x=circle.x+sign*84,z=circle.z+end*82;
  wing(x,z+end*18,52,15,32);
  wing(x+sign*18,z-9*end,15,39,32);
}
// West palace garden and the two distinct southern courtyard blocks.
// The square-facing west wall and the entrance towers have custom façades.
wings.push(...gardenWings);
court(-223,441,274,72,33,'double');
// The park face steps back at the east end. Retain the square-facing
// arcade and the two courts of the 1942 model.
function eastWing(left,right,start,end){
  wing((left+right)/2,(start+end)/2,right-left,end-start,33);
}
eastWing(86,308,405,422);
eastWing(86,232,460,477);
eastWing(232,308,442,459);
for(const x of [86,188])eastWing(x,x+17,422,460);
eastWing(291,308,422,442);
eastWing(215,232,442,460);
// Continue the western garden range to the stepped Chancellery return.
wing(-497,424,274,38,31);
wing(-372,452,24,18,31);
wing(-501,451,32,16,31);
court(260,54,164,252,32,'double');
wing(260,382,96,46,29);
courts.push(square,...governmentSites,{x:0,z:ARCH_DISTANCE+119/2+800/2,w:316,d:800});

for(const direction of [-1,1]){
  courts.push({x:circle.x+direction*129,z:circle.z,w:88,d:32},
    {x:circle.x,z:circle.z+direction*129,w:32,d:88});
}

// Keep both pedestrian approaches clear in the replacement scenario.
export const sidewalks=[-1,1].map(side=>({x:76*side,z:(boulevardStart+ARCH_DISTANCE)/2,w:32,d:ARCH_DISTANCE-boulevardStart}));
