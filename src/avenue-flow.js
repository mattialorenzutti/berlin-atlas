import {circuit,lanes,stops,crossings,turn,exit} from './prachtallee-plan.js';
import {phaseAt} from './avenue-clock.js';
import {turns,turnLength,turnPose} from './avenue-turns.js';

const profiles={
  car:{count:76,speed:8.8,half:2.32,gap:2,accel:2.4},
  bike:{count:48,speed:4.45,half:1.05,gap:1.1,accel:1.6},
  bus:{count:10,speed:7.5,half:6,gap:3,accel:1.8}
};
const wrap=(d,length)=>(d%length+length)%length;
const tick=.05;
function laneFlow(type){
  const route=circuit(lanes[type]),{length}=route;
  const {speed,count,half,gap,accel}=profiles[type];
  const at=(side,z)=>side<0?z-route.north:route.northbound(z);
  const controls=[];
  for(const side of [-1,1]){
    for(const z of crossings)controls.push({side,z,s:at(side,z)-13.5-half-.5,green:27});
    for(const street of turns)if(side===street.side){
      controls.push({side,z:street.z,street,s:at(side,street.z)-(type==='car'?10:15)-half-.5,green:24});
    }
    for(const z of stops){
      if(type==='bus')controls.push({side,z,s:at(side,z),platform:true});
      if(type==='bike' && z<turn)controls.push({side,z,s:at(side,z)-13.8,access:true});
    }
  }
  const initial=route.northbound(stops[1]+(type==='bike'?16:10));
  const vehicles=Array.from({length:count},(_,id)=>{
    const s=type==='bus'?route.busDistance(id/count*route.period+route.stopTime):
      wrap(initial+(id+.19*Math.sin(id*43))/count*length,length);
    return {type,id,s,v:speed,stop:null,leave:0,branch:null};
  });
  // Leave occupied zebras clear on the first frame, including reduced motion.
  for(const control of controls){
    const phase=phaseAt(0,control.z);
    if(control.platform){
      const v=vehicles.find(v=>Math.abs(v.s-control.s)<.001);
      if(v)Object.assign(v,{s:control.s,v:0,stop:control,leave:6});
    }else if(control.access?accessClosed(phase):phase>=control.green){
      const nearest=vehicles.filter(v=>v.s>=control.s-24 && v.s<control.s+30+2*half)
        .sort((a,b)=>b.s-a.s);
      nearest.forEach((v,i)=>Object.assign(v,{s:control.s-i*(2*half+gap),v:0}));
    }
  }
  const taken=new Map();
  function step(time){
    const line=vehicles.filter(v=>!v.branch).sort((a,b)=>a.s-b.s);
    for(const v of vehicles)if(v.branch){
      v.v=Math.min(6,v.v+tick*accel);
      v.travel+=tick*v.v;
      if(v.travel>turnLength(v.branch)){
        // Reuse the instance out of sight inside the arch tunnel.
        const s=at(-v.branch.side,(turn+exit)/2);
        if(line.every(o=>Math.abs(o.s-s)>28)){
          v.branch=null;v.s=s;v.v=speed;
        }
      }
    }
    for(let i=0;i<line.length;i++){
      const v=line[i],leader=line[(i+1)%line.length];
      let room=leader===v?length:wrap(leader.s-v.s,length)-2*half-gap;
      let target=speed,halt=null;
      if(v.stop){
        if(time+1e-7<v.leave){v.next=v.s;continue;}
        v.passed=v.stop;v.stop=null;
      }
      if(v.passed && Math.abs(v.s-v.passed.s)>2)v.passed=null;
      for(const c of controls){
        const ahead=c.s-v.s;
        if(ahead< -1e-6 || ahead>48 || c===v.passed)continue;
        const phase=phaseAt(time,c.z);
        if(!c.platform){
          if(c.access?!accessClosed(phase):phase<c.green)continue;
          // Committed vehicles clear the junction during amber.
          if(!c.access && phase<c.green+3 && ahead<v.v*v.v/(2*3.2))continue;
          if(type==='car' && c.street && phase>=40 && phase<46 && ahead<.05 &&
             time-(taken.get(c)??-Infinity)>12){
            v.branch=c.street;v.travel=-half-.5-ahead;taken.set(c,time);break;
          }
        }
        if(ahead<=room){room=ahead;halt=c;}
      }
      if(v.branch)continue;
      room=Math.max(0,room);
      target=Math.min(target,Math.sqrt(2*accel*room),v.v+tick*accel);
      const advance=Math.min(target*tick,room);
      v.v=advance/tick;
      v.next=wrap(v.s+advance,length);
      if(halt?.platform && room-advance<1e-6){
        v.next=halt.s;v.stop=halt;v.v=0;v.leave=time+tick+6;
      }
    }
    for(const v of line)if(!v.branch)v.s=v.next;
  }
  return {vehicles,step,pose:v=>v.branch?turnPose(v.branch,v.travel):route.pose(v.s)};
}

// Bicycles yield at both ends of the island during the passenger access phase.
export const accessClosed=phase=>phase>=17 && phase<33;
export function avenueFlow(){
  const lanes=Object.keys(profiles).map(laneFlow);
  let ticks=0;
  const arrivals=[];
  function update(seconds){
    const end=Math.floor(seconds/tick+1e-7);
    while(ticks<end){
      for(const lane of lanes)lane.step(ticks*tick);
      ticks++;
    }
    arrivals.length=0;
    for(const v of lanes[2].vehicles)if(v.stop){
      const {side,z}=v.stop;
      arrivals.push({side,z,elapsed:Math.max(0,6+ticks*tick-v.leave)});
    }
    return arrivals;
  }
  return {update,lanes,arrivals};
}
