import {tower,memorial} from './army-command.js';
import {runderBlocks} from './runder-plan.js';
import {square,governmentSites,parliament} from './square.js';
import {boulevardStart} from './tiergarten-plan.js';
import {gardenWings} from './palace.js';
import {southWings} from './court-roofs.js';
import {ARCH_DISTANCE} from './alignment.js';
import {boulevardBlocks} from './boulevard-plan.js';
export {circle} from './boulevard-plan.js';
import {districtLots,districtWings} from './south-district-plan.js';

export const wings=[...districtWings],courts=[];
// Main blocks south of Tiergarten. Rounded from the Ullstein sheet.
// Bounds [west, east, north, south, courts along Z, height].
const parkBlocks=[
  [-530,-445,1198,1610,4,26],[-296,-211,1198,1610,4,26]
];
// The two court ranges and the memorial occupy three lots. The tower belongs to the court.
export const precinctCount=districtLots.length+parkBlocks.length+1+runderBlocks.length+boulevardBlocks.length+governmentSites.length;
function wing(x,z,w,d,h,round=false){
  wings.push({x,z,w,d,h,round});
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
