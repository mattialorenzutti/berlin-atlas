import * as THREE from 'three';
import {visitors} from './visitors.js';

// Hypothetical staffing of the unbuilt square. All positions are local
// to the Great Hall. The historic paving is level across the whole court.
export function patrolPlan(){
  const people=[],byPerson=new Map(),tracks=[];
  function soldier(x,z,angle,pose='stand'){
    const person={x,z,base:.54,angle,pose,uniform:true};
    if(pose==='stand'){
      const actor={...person,id:people.length,stride:1.2,phase:0,speed:0,stationary:true};
      actor.group={members:[actor]};
      byPerson.set(person,actor);
    }
    people.push(person);
    return person;
  }
  for(const side of [-1,1]){
    for(const x of [12,51,101])soldier(side*x,192,-side*.14);
    for(const z of [233,276,334])soldier(side*181,z,-side*Math.PI/2);
    for(const x of [32,67,142])soldier(side*x,378,Math.PI+side*.13);
  }
  // Two nested routes follow the perimeter and the open centre. Sample
  // by metres along the curve so pairs keep a common pace around corners.
  for(const [w,d,n,dir] of [[171,84,7,1],[94,53,5,-1]]){
    const path=new THREE.CurvePath(),r=8;
    for(const [x,z] of [[w,-d],[w,d],[-w,d],[-w,-d]]){
      const a=new THREE.Vector2(x,z),sx=Math.sign(x),sz=Math.sign(z);
      const entry=sx===sz?new THREE.Vector2(x,z-sz*r):new THREE.Vector2(x-sx*r,z);
      const exit=sx===sz?new THREE.Vector2(x-sx*r,z):new THREE.Vector2(x,z-sz*r);
      const start=sx===sz?new THREE.Vector2(x,-z+sz*r):new THREE.Vector2(-x+sx*r,z);
      path.add(new THREE.LineCurve(start,entry));
      path.add(new THREE.QuadraticBezierCurve(entry,a,exit));
    }
    const length=path.getLength();
    for(let i=0;i<n;i++){
      const group={members:[]};
      const track={path,length,dir,group,speed:dir>0?1.22:1.13,distance:(i+.17)*length/n};
      tracks.push(track);
      for(const offset of i%3===2?[0]:[-.52,.52]){
        const id=people.length+group.members.length,actor={id,group,offset,stride:1.21+.04*Math.sin(id),
          speed:track.speed,phase:id*2.3,base:.54};
        group.members.push(actor);
      }
      place(track,0);
      for(const a of group.members)byPerson.set(soldier(a.x,a.z,a.angle,'walk'),a);
    }
  }
  function place(track,dt){
    const {group,path,length,dir,speed}=track;
    const travel=dt*speed;
    track.distance=(track.distance+dir*travel+length)%length;
    const t=track.distance/length;
    const p=path.getPoint(t),forward=path.getTangent(t);
    for(const a of group.members){
      a.x=p.x+a.offset*forward.y*dir;
      a.z=281+p.y-a.offset*forward.x*dir;
      a.angle=Math.atan2(forward.x*dir,forward.y*dir);
      a.phase+=travel*2*Math.PI/a.stride;
    }
  }
  let last;
  function advance(time){
    const dt=Math.min(.25,Math.max(0,time-(last??time)));
    last=time;
    for(const track of tracks)place(track,dt);
  }
  return {people,byPerson,advance};
}

export function historicPatrol(group,compact){
  const plan=patrolPlan();
  const update=visitors(group,plan.people,compact,plan);
  const crowd=group.getObjectByName('Großer Platz · visitors');
  crowd.name='Großer Platz · 1942 · patrol';
  const local=new THREE.Vector3(),frustum=new THREE.Frustum(),projection=new THREE.Matrix4();
  const bounds=new THREE.Box3(new THREE.Vector3(-174,0,194),new THREE.Vector3(174,3,368));
  return (camera,time)=>{
    group.worldToLocal(local.copy(camera.position));
    camera.updateMatrixWorld();
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(group.matrixWorld);
    frustum.setFromProjectionMatrix(projection);
    group.userData.walkers=update(local,time,false,frustum);
    group.userData.closestWalker=crowd.userData.closestWalker;
    group.userData.flowInView=time!==undefined && bounds.distanceToPoint(local)<100 && frustum.intersectsBox(bounds);
  };
}
