// A speculative 2026 retrofit, in the same metre frame as the 1942 plan.
import {ARCH_DISTANCE,AXIS_LENGTH,RUNDER_PLATZ} from './alignment.js';
import {eastAxes,circle} from './boulevard-plan.js';
import {sideStreets} from './boulevard-public-realm.js';

// Open cuts end before the cycle crossing and arch apron.
export const turn=ARCH_DISTANCE-270;
export const exit=ARCH_DISTANCE+270;
export const cycleTurn=ARCH_DISTANCE-155;
export const stationTurn=AXIS_LENGTH-90-104;
export const stationStop=stationTurn-42;
export const rampLength=140;
export const openLength=108;
export const rampCentre=23.5,rampHalf=4.1;
// Split all overlapping ground layers at exactly the same edges.
export function rampPanels(half,start,end,draw){
  let cursor=start;
  const inner=rampCentre-rampHalf,outer=rampCentre+rampHalf;
  for(const [a,b] of [[turn,turn+openLength],[exit-openLength,exit]]){
    if(b<=start || a>=end)continue;
    if(cursor<a)draw(-half,half,cursor,a);
    for(const [l,r] of [[-half,-outer],[-inner,inner],[outer,half]])
      draw(l,r,Math.max(a,start),Math.min(b,end));
    cursor=b;
  }
  if(cursor<end)draw(-half,half,cursor,end);
}
export function motorHeight(z){
  const t=Math.max(0,Math.min(1,(Math.min(z-turn,exit-z)-6)/rampLength));
  return .57-8*t*t*(3-2*t);
}
export function motorPitch(z){
  return Math.atan2(motorHeight(z+1)-motorHeight(z-1),2);
}
export const stops=[1900,2370,2830,3280,3750,stationStop];
export const lanes={car:21.75,bus:25.25,bike:31};
export const crossings=[...eastAxes,circle.z];
const gaps=[...crossings.map(z=>[z-17,z+17]),...sideStreets.map(({z,d})=>[z-d/2-5,z+d/2+5])]
  .sort((a,b)=>a[0]-b[0]);
export const gardens=[],avenueTrees=[];
let start=1753;
for(const [a,b] of [...gaps,[turn-16,turn]]){
  const end=Math.min(a,turn-16);
  if(end-start>14){
    gardens.push([start,end]);
    for(const sign of [-1,1])for(const x of [48.5]){
      const count=Math.floor((end-start)/19);
      for(let i=0;i<count;i++)avenueTrees.push([x*sign,start+(end-start)*(i+.5)/count]);
    }
  }
  start=Math.max(start,b);
}
export function streetFloor(x,z){
  const u=Math.abs(x);
  if(z<1622 || z>ARCH_DISTANCE-148 || u>Math.min(60,33+27*Math.max(0,z-1694)/56))return null;
  if(z>=1753 && z<turn && ((u>=9 && u<=19)||(u>=39 && u<=58)) &&
      gardens.some(([a,b])=>z>=a && z<=b))return .61;
  return .53;
}

// At the north roundabout all lanes share tangent points. Only the
// surface cycle track turns back before the arch.
export function circuit(lane){
  const cx=42,r=cx-lane,R=51.5+lane;
  const theta=Math.acos(cx/(R+r)),north=RUNDER_PLATZ.z+(R+r)*Math.sin(theta);
  const end=lane===lanes.bike?cycleTurn:stationTurn;
  const straight=end-north,tip=lane*Math.PI,arc=r*theta,ring=R*(Math.PI+2*theta);
  const length=2*straight+tip+2*arc+ring;
  // Begin on the west side heading south. Yaw zero faces +Z.
  function pose(s){
    s=((s%length)+length)%length;
    if(s<straight)return [-lane,north+s,0];
    s-=straight;
    if(s<tip){
      const a=s/lane;
      return [-lane*Math.cos(a),end+lane*Math.sin(a),a];
    }
    s-=tip;
    if(s<straight)return [lane,end-s,Math.PI];
    s-=straight;
    if(s<arc){
      const a=s/r;
      return [cx-r*Math.cos(a),north-r*Math.sin(a),Math.PI-a];
    }
    s-=arc;
    if(s<ring){
      const a=theta-s/R;
      return [R*Math.cos(a),RUNDER_PLATZ.z+R*Math.sin(a),Math.PI-a];
    }
    const a=theta-(s-ring)/r;
    return [-cx+r*Math.cos(a),north-r*Math.sin(a),a];
  }
  const northbound=z=>straight+tip+end-z;
  const stations=stops.filter(z=>z<end).flatMap(z=>[z-north,northbound(z)]).sort((a,b)=>a-b);
  // Stop for six seconds, with a 3 s braking and departure ramp either side.
  const speedLimit=7.5,ramp=3,dwell=6,extra=dwell+ramp;
  function busDistance(clock){
    const speed=speedLimit;
    let t=clock%(length/speed+stations.length*extra);
    for(const s of stations){
      const dt=t-s/speed+ramp/2;
      if(dt<0)break;
      if(dt<ramp)return s-speed*(ramp-dt)**2/(2*ramp);
      if(dt<ramp+dwell)return s;
      if(dt<2*ramp+dwell)return s+speed*(dt-ramp-dwell)**2/(2*ramp);
      t-=extra;
    }
    return t*speed;
  }
  const station=stations.indexOf(northbound(stops[1]));
  return {pose,north,length,northbound,busDistance,period:length/speedLimit+stations.length*extra,
    stopTime:stations[station]/speedLimit+(station+.5)*extra};
}
