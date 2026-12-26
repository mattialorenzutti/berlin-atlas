import {HALL_Z} from './alignment.js';
import {marketAisle,marketGroups,marketBarriers} from './market-plan.js';

// Waypoints run inside paved corridors, in metres in the avenue frame.
// Link market stopping points to the open center of the transverse walk.
const nodes=[];
function place(x,z,stop='',width=3){
  nodes.push({x,z,stop,width,links:[]});
  return nodes.length-1;
}
function link(...path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i];
    nodes[a].links.push(b);
    nodes[b].links.push(a);
  }
}
const entrances=[-189,-128,-23,21,130,181];
const spineX=[...entrances,-218,193,...marketGroups.map(({x})=>x)].sort((a,b)=>a-b);
const spine=spineX.map(x=>place(x,marketAisle));
const entry=x=>spine[spineX.indexOf(x)];
link(...spine);
const [west,garden,left,right,east,end]=entrances.map(entry);
link(west,place(-189,268,'gallery',1.3),place(-128,268,'trees',1.3),garden);
link(garden,place(-128,301,'trees'),place(-24,301),left);
link(left,place(-22,267,'',1.5),place(-22,195),place(-6,86),place(0,HALL_Z+195,'hall',2),
  place(6,86),place(21,195),place(21,267,'',1.3),right);
for(const {x,z,side} of marketGroups)
  link(entry(x),place(x,z-side*3.15,'market',.8));
link(east,place(130,302,'trees'),place(181,302,'reichstag'),end);
link(end,place(181,268,'reichstag',1.2),place(130,268,'trees',1.2),east);

const obstructed=(x,z)=>marketBarriers.some(r=>Math.abs(x-r.x)<r.w/2+.32 && Math.abs(z-r.z)<r.d/2+.32);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function plazaFlow(people){
  const groups=[],actors=[],byPerson=new Map();
  // Original walking poses at the crossing and the stalls seed the flow.
  // The lawn edges, seated visitors and sightseeing groups stay in place.
  for(const [id,p] of people.entries()){
    if(p.pose!=='walk' || Math.abs(p.z-marketAisle)>3.5)continue;
    const prev=groups.at(-1);
    const join=prev?.members.length===1 && distance(prev.members[0],p)<1.5;
    let group=prev;
    if(!join){
      let seed=Math.imul(id+17,2654435761)>>>0;
      const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const dir=Math.sign(Math.sin(p.angle)) || 1;
      const ordered=dir>0?spine:[...spine].reverse();
      const next=ordered.find(i=>(nodes[i].x-p.x)*dir>1)??ordered.at(-1);
      const from=ordered[Math.max(0,ordered.indexOf(next)-1)];
      group={members:[],from,next,random,pace:1.03+random()*.45,
        lane:(random()-.5)*1.1+.18,wait:0,stops:0,visits:0};
      groups.push(group);
    }
    const actor={x:p.x,z:p.z,angle:p.angle,speed:0,group,id,
      stride:1.05+.24*group.random(),phase:group.random()*Math.PI*2};
    group.members.push(actor);
    byPerson.set(p,actor);
    actors.push(actor);
  }
  const fixed=people.filter(p=>!byPerson.has(p));
  let previous;
  function choose(g,night){
    const n=nodes[g.next];
    g.age=0;
    let best=-Infinity,choice;
    for(const i of n.links){
      if(i===g.from && n.links.length>1)continue;
      const to=nodes[i],score=g.random()+(night && to.stop==='market' ? .32 : 0);
      if(score>best){best=score;choice=i}
    }
    g.from=g.next;
    g.next=choice;
    g.visits++;
    if(n.stop && g.random()<(n.stop==='market' ? .84 : .36)){
      g.wait=2.8+g.random()*(night?10:6);
      g.stops++;
    }
  }
  // Index only the current neighbourhood. A pedestrian never scans the city.
  const cells=new Map();
  const key=(x,z)=>Math.floor(x/3)*1024+Math.floor(z/3);
  function insert(p){
    const k=key(p.x,p.z);
    if(!cells.has(k))cells.set(k,[]);
    cells.get(k).push(p);
  }
  function step(dt,night,camera){
    for(const cell of cells.values())cell.length=0;
    for(const p of fixed)insert(p);
    for(const p of actors)insert(p);
    if(camera && camera.y<4)insert(camera);
    for(const g of groups){
      const pair=g.members.length===2;
      const leader=g.members[0],mate=g.members[1]??leader;
      const x=(leader.x+mate.x)*.5,z=(leader.z+mate.z)*.5;
      let dest=nodes[g.next];
      const origin=nodes[g.from];
      const remain=((dest.x-x)*(dest.x-origin.x)+(dest.z-z)*(dest.z-origin.z))/
        Math.max(1,distance(origin,dest));
      g.age=(g.age??0)+dt;
      // If a busy queue blocks the path, take another connection back
      // at the preceding junction instead of pushing through the crowd.
      if(g.age>distance(origin,dest)*2.4+24){
        [g.from,g.next]=[g.next,g.from];
        g.age=0;
        dest=nodes[g.next];
      }else if(g.wait>0)g.wait=Math.max(0,g.wait-dt);
      else if(remain<.95 && distance(leader,mate)<2.5){
        choose(g,night);
        dest=nodes[g.next];
      }
      const start=nodes[g.from],width=Math.min(start.width,dest.width);
      const dx=dest.x-start.x,dz=dest.z-start.z;
      const len=Math.hypot(dx,dz)||1,fx=dx/len,fz=dz/len;
      for(const p of g.members){
        const companion=p===leader?mate:leader;
        const side=pair?(p===leader?-1:1):0;
        const lane=clamp(g.lane*width*.75,-width+.55,width-.55)+side*.46;
        const tx=dest.x+fz*lane,tz=dest.z-fx*lane;
        const d=Math.max(.01,Math.hypot(tx-p.x,tz-p.z));
        const ahead=(p.x-companion.x)*fx+(p.z-companion.z)*fz;
        const pace=g.pace*(night ? .81 : 1)*(pair ? .92 : 1)*clamp(1-ahead*.42,.28,1.22);
        let vx=(tx-p.x)/d*pace,vz=(tz-p.z)/d*pace;
        // Approach a shared lane smoothly without cutting a corner.
        const error=(p.x-start.x)*fz-(p.z-start.z)*fx-lane;
        const steer=clamp(error*.46,-.65,.65);
        vx-=fz*steer;vz+=fx*steer;
        if(pair){
          const gap=distance(p,companion);
          const gather=clamp((gap-1.3)*1.25,0,1);
          const regroup=gather*1.15/Math.max(.01,gap);
          vx=vx*(1-gather*.65)+(companion.x-p.x)*regroup;
          vz=vz*(1-gather*.65)+(companion.z-p.z)*regroup;
        }
        const cell=key(p.x,p.z);
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const near=cells.get(cell+i*1024+j);
          if(!near)continue;
          for(const q of near){
            if(p===q)continue;
            const ux=q.x-p.x,uz=q.z-p.z,r2=ux*ux+uz*uz;
            if(r2>5.76)continue;
            const r=Math.sqrt(r2)||.001;
            const front=ux*fx+uz*fz,across=ux*fz-uz*fx;
            if(q.group!==g && front>0 && Math.abs(across)<.92){
              const avoid=(1-front/2.4)*(1-Math.abs(across)/.92);
              const sign=across>.12?-1:1;
              vx+=fz*sign*avoid*1.55;vz-=fx*sign*avoid*1.55;
            }
            const repel=Math.max(0,(q===camera?1.3:q.group===g ? .81 : 1.05)-r)*3.2/r;
            vx-=ux*repel;vz-=uz*repel;
          }
        }
        const waiting=g.wait>0;
        const target=waiting?0:Math.min(1.65,Math.hypot(vx,vz));
        let angle=Math.atan2(vx,vz);
        if(waiting){
          if(start.stop==='market')angle=start.z>marketAisle?0:Math.PI;
          else if(pair)angle=Math.atan2(companion.x-p.x,companion.z-p.z);
          else angle=Math.PI;
        }
        const turn=Math.atan2(Math.sin(angle-p.angle),Math.cos(angle-p.angle));
        p.angle+=clamp(turn,-dt*3.2,dt*3.2);
        p.speed+=clamp(target*Math.max(.12,Math.cos(turn))-p.speed,-dt*2.6,dt*1.65);
        const travel=p.speed*dt;
        const oldX=p.x,oldZ=p.z;
        p.x+=Math.sin(p.angle)*travel;
        p.z+=Math.cos(p.angle)*travel;
        // Resolve residual overlaps during turns after the anticipatory steering.
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
          const near=cells.get(cell+i*1024+j);
          if(!near)continue;
          for(const q of near){
            if(p===q)continue;
            const ux=p.x-q.x,uz=p.z-q.z,r2=ux*ux+uz*uz;
            if(r2>=.55*.55 || !r2)continue;
            const correction=.55/Math.sqrt(r2)-1;
            p.x+=ux*correction;p.z+=uz*correction;
          }
        }
        if(obstructed(p.x,p.z)){
          if(obstructed(p.x,oldZ))p.x=oldX;
          if(obstructed(p.x,p.z))p.z=oldZ;
        }
        p.phase+=Math.hypot(p.x-oldX,p.z-oldZ)*2*Math.PI/p.stride;
      }
    }
  }
  function advance(time,night=false,camera){
    const dt=previous===undefined?0:clamp(time-previous,0,.25);
    previous=time;
    const steps=Math.ceil(dt*24);
    for(let i=0;i<steps;i++)step(dt/steps,night,camera);
  }
  return {advance,actors,groups,byPerson};
}
