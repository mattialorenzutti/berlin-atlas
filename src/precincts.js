import {tower,memorial} from './army-command.js';
import {runderBlocks} from './runder-plan.js';
import {square,governmentSites,parliament} from './square.js';
import {boulevardStart} from './tiergarten-plan.js';
import {gardenWings} from './palace.js';
import {southWings} from './court-roofs.js';
import {ARCH_DISTANCE,AXIS_LENGTH,stationAt} from './alignment.js';
import {boulevardBlocks} from './boulevard-plan.js';
export {circle} from './boulevard-plan.js';
// Only the station district south of the arch retains the older sketch.
// End the two crossing rows at the edge of the arch forecourt.
const plots=[
  [167,142,221,160,'double'],[167,165,225,184,'comb'],[165,189,225,207,'comb'],
  [199,91,225,130,'u'],[229,91,260,130,'double'],[230,142,260,155,'court'],
  [230,160,260,174,'court'],[230,177,260,207,'double'],[267,123,284,136,'bar'],
  [267,141,284,151,'bar'],[267,156,284,181,'court'],[267,184,284,206,'u'],
  [165,271,201,306,'court'],[205,260,226,289,'court'],[231,260,255,284,'court'],
  [258,260,282,287,'court'],[207,294,225,312,'u'],[230,292,263,313,'court'],
  [267,295,284,312,'bar'],[258,330,272,352,'bar'],[258,358,272,381,'bar']
];

export const wings=[],courts=[];
// Main blocks south of Tiergarten. Rounded from the Ullstein sheet.
// Bounds [west, east, north, south, courts along Z, height].
const parkBlocks=[
  [-530,-445,1198,1610,4,26],[-296,-211,1198,1610,4,26]
];
// The two court ranges and the memorial occupy three lots. The tower belongs to the court.
export const precinctCount=plots.length+parkBlocks.length+1+runderBlocks.length+boulevardBlocks.length+governmentSites.length;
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
  courts.push({x,z,w,d});
  const t=Math.min(20,w*.23);
  for(const side of [-1,1])wing(x+side*(w-t)/2,z,t,d,h);
  for(let i=0;i<=bays;i++)wing(x,n+t/2+i*(d-t)/bays,w-2*t,t,h);
}
// End wings of the garden court on the west side of the avenue.
wing(-370.5,1600,149,20,26);
wings.push(tower,memorial);
// West palace garden and the two distinct southern courtyard blocks.
// The square-facing west wall and the entrance towers have custom façades.
wings.push(...gardenWings,...southWings);
courts.push({x:-223,z:441,w:274,d:72});
// Principal volumes only. The finished elevations are in parliament.js.
for(const [left,right,start,end] of [[0,66,0,128],[0,14,128,166],[27,39,128,166],[0,66,166,206]]){
  wings.push({x:parliament.x-parliament.w/2+(left+right)/2,
    z:parliament.z-parliament.d/2+(start+end)/2,w:right-left,d:end-start,h:29,custom:'Reichstag'});
}
wing(260,382,96,46,29);
courts.push(square,...governmentSites,{x:0,z:ARCH_DISTANCE+119/2+800/2,w:316,d:800});

// Keep both pedestrian approaches clear in the replacement scenario.
export const sidewalks=[-1,1].map(side=>({x:76*side,z:(boulevardStart+ARCH_DISTANCE)/2,w:32,d:ARCH_DISTANCE-boulevardStart}));
