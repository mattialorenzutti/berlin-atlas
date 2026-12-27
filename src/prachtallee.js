import * as T from 'three';
import {ARCH_DISTANCE} from './alignment.js';
import {sideStreets} from './boulevard-public-realm.js';
import {plantGrove} from './grove.js';
import {underpass} from './prachtallee-tunnel.js';
import {rampPanels,exit,stationTurn,cycleTurn,circuit,avenueTrees,gardens,turn,stops,crossings} from './prachtallee-plan.js';
import {roadFinish,surface,sidewalkFinish} from './street.js';
import {glows} from './forecourt.js';
import {visitors} from './visitors.js';
import {traffic} from './prachtallee-traffic.js';

function instances(group,geometry,items,name,material=new T.MeshBasicMaterial()){
  const mesh=new T.InstancedMesh(geometry,material,items.length);
  const m=new T.Matrix4(),color=new T.Color();
  items.forEach(([x,y,z,w,h,d,tint,angle=0],i)=>{
    mesh.setMatrixAt(i,m.makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z));
    mesh.setColorAt(i,color.setHex(tint));
  });
  mesh.name=name;
  group.add(mesh);
  return mesh;
}

export function linearPark(parent,outerTrees){
  const root=new T.Group(),trees=new T.Group();
  parent.add(root);root.add(trees);
  root.name='Prachtallee · 2026';
  const paving=[],road=[],details=[],lights=[],spill=[],panes=[],waiting=[];
  function pad(target,x1,x2,z1,z2,y,a=x1,b=x2){
    target.push(x1,y,z1,a,y,z2,b,y,z2,x1,y,z1,b,y,z2,x2,y,z1);
  }
  // Keep the flared bridge deck and both existing sidewalk lines.
  pad(paving,-33,33,1622,1694,.515);
  pad(paving,-33,33,1694,1750,.515,-60,60);
  rampPanels(60,1750,ARCH_DISTANCE-148,(l,r,a,b)=>pad(paving,l,r,a,b,.515));
  for(const {x,z,d} of sideStreets){
    if(z>turn)continue;
    const left=x<0?-60:27,right=x<0?-27:60;
    pad(road,left,right,z-d/2+.5,z+d/2-.5,.521);
  }
  const stripe=0xe9e4ce,steel=0x37464b;
  for(const side of [-1,1]){
    const strip=(x,w,a,b,y,color)=>details.push([side*x,y,(a+b)/2,w,.012,b-a,color]);
    for(const [a,b] of [[1622,turn],[exit,stationTurn]]){
      pad(road,side<0?-27:20,side<0?-20:27,a,b,.528);
      strip(25.25,3.28,a,b,.542,0x825e52);
      for(const x of [20.18,26.85])strip(x,.13,a,b,.557,stripe);
      for(let z=a+3;z<b-4;z+=9)strip(23.5,.15,z,z+3,.558,stripe);
    }
    strip(31,3,1622,cycleTurn,.55,0x466f67);
    for(const x of [29.6,32.4])strip(x,.13,1622,cycleTurn,.557,stripe);
    for(let z=1640;z<turn-8;z+=55){
      // Forward arrows in the two dedicated lanes.
      for(const x of [25.25,31]){
        strip(x,.13,z-1,z+1,.562,stripe);
        for(const dx of [-1,1])details.push([side*x+dx*.21,.562,z-side*.72,.13,.013,.78,stripe,dx*side*.62]);
      }
    }
    for(const [a,b] of gardens){
      for(const [x,w,c] of [[14,10,0x809558],[48.5,19,0x708b56]]){
        details.push([side*x,.565,(a+b)/2,w,.09,b-a,c]);
        for(const edge of [x-w/2,x+w/2])strip(edge,.32,a,b,.614,0xaea993);
      }
      for(const x of [5.6,35.6])strip(x,.27,a,b,.533,0x988f7c);
      strip(28.15,.19,a,b,.56,0x99978b);
    }
    for(const z of stops){
      // Boarding island between the bus lane and the bypass cycle track.
      const x=side*28.24;
      details.push([x,.59,z,2.38,.16,25,0xc1bfb3],[x,.683,z,2.1,.026,24.7,0xd9d5c5],
        [side*27.32,.705,z,.25,.03,24,0xe8c662],[x,3.54,z,2.26,.18,12.6,steel],
        [x,3.67,z,2.04,.09,12.32,0x749399],[side*28.7,1.16,z,.55,.16,7,0x98754f]);
      for(const offset of [-5.8,-2,2,5.8])details.push([side*29,2.09,z+offset,.12,2.94,.12,steel]);
      details.push([x,2.25,z-8*side,.11,3.2,.11,steel],[x,3.64,z-8*side,.18,.92,.95,0xffca29]);
      // Green H on the yellow stop blade, and a framed timetable below.
      for(const sign of [-1,1]){
        const face=x+sign*.099;
        for(const k of [-1,1])details.push([face,3.64,z-8*side+k*.204,.022,.57,.085,0x155941]);
        details.push([face,3.64,z-8*side,.022,.088,.41,0x155941]);
        const board=z-8*side;
        details.push([face,1.98,board,.055,.9,.63,steel],[face+sign*.036,1.98,board,.02,.81,.54,0xe7e5d6]);
        for(let i=0;i<6;i++)details.push([face+sign*.055,2.26-i*.109,board,.017,.043,i? .33 : .48,i?steel:0xd0a033]);
      }
      const facing=-side*Math.PI/2;
      for(const [offset,pose] of [[-1,'sit'],[2,'sit']]){
        waiting.push({x:side*(pose==='sit'?28.7:27.94),base:.70,z:z+offset,angle:facing,pose});
      }
      panes.push([side*29.01,2.03,z,.05,2.45,11.6,0x91c1c5]);
      spill.push([x,z,0,10,.55]);
      lights.push([x,3.42,z,1.75,.07,11.7,0xffdfa1]);
      if(z<turn)for(const offset of [-10,10])for(let i=-2;i<=2;i++)
        details.push([side*31,.58,z+offset+i*.72,3.3,.022,.4,stripe]);
    }
    for(const z of crossings){
      for(const off of [-10,10])for(let x=20.4;x<32.5;x+=.92)
        details.push([side*x,.59,z+off,.47,.022,4.25,stripe]);
    }
    for(let z=1790;z<turn;z+=38){
      if(crossings.some(v=>Math.abs(z-v)<17))continue;
      details.push([side*8.2,3.36,z,.16,5.7,.16,steel],[side*7.67,6.21,z,1.23,.17,.29,steel]);
      spill.push([side*7.57,z,6.1,15,.32]);
      lights.push([side*7.57,6.11,z,1,.09,.24,0xffedc4]);
    }
  }
  // Keep low planting alongside the entrances and clear the sightline.
  for(const sign of [-1,1]){
    details.push([sign*12.6,.557,turn+31,7,.084,88,0x839958]);
    details.push([sign*12.6,.61,turn+75.1,7.1,.15,.32,0xaa9f86]);
  }
  // Continue the protected track across the north throat, sharing
  // the same two tangents and the same radius as the bicycle circuit.
  const track=circuit(31),half=1622-track.north;
  const distance=track.length-2*(cycleTurn-track.north)-31*Math.PI+2*half;
  const coords=[],tri=[];
  for(let j=0;j<=240;j++){
    const [x,z,yaw]=track.pose(track.length+half-distance*(1-j/240));
    for(const sign of [-1,1])
      coords.push(x+1.5*sign*Math.cos(yaw),.419+.13*T.MathUtils.smoothstep(z,1613,1622),z-1.5*sign*Math.sin(yaw));
    const i=j*2;
    if(j)tri.push(i-2,i,i-1,i-1,i,i+1);
  }
  const ribbon=new T.BufferGeometry();
  ribbon.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  ribbon.setIndex(tri);ribbon.computeVertexNormals();
  root.add(new T.Mesh(ribbon,new T.MeshBasicMaterial({color:0x466f67})));
  // The cycle track crosses above the covered ramps. Motors turn at the station.
  for(const [r,w,y,color] of [[21.75,3.5,.541,0x626366],[25.25,3.5,.544,0x825e52],[31,3,.64,0x466f67]]){
    const mesh=new T.Mesh(new T.RingGeometry(r-w/2,r+w/2,80,1,Math.PI,Math.PI).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color}));
    mesh.position.set(0,y,r===31?cycleTurn:stationTurn);
    root.add(mesh);
  }
  function ground(vertices,material,name){
    const geo=new T.BufferGeometry(),uv=[];
    for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i],-vertices[i+2]);
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.userData.noSunCast=true;root.add(mesh);
  }
  const map=surface('stone');map.repeat.set(.18,.18);
  ground(paving,sidewalkFinish(0xd0c6b1,map),'2026 · pedestrian promenade');
  ground(road,roadFinish(),'2026 · carriageways');
  instances(root,new T.BoxGeometry(),details,'2026 · planting beds, markings and stations');
  instances(root,new T.BoxGeometry(),panes,'2026 · shelter glass',
    new T.MeshBasicMaterial({transparent:true,opacity:.34,depthWrite:false}));
  const pools=glows(root,spill,.57,false);
  const bulbs=instances(root,new T.BoxGeometry(),lights,'2026 · path and stop lighting');
  bulbs.material.sunlit=new T.MeshStandardMaterial({emissive:0xffd497});
  const grove=plantGrove(trees,[...avenueTrees,...outerTrees]);
  grove.setMaterials(true);
  underpass(root);
  const move=traffic(root);
  const eye=new T.Vector3();
  const waitingPassengers=visitors(root,waiting,true,{byPerson:new Map()},true);
  const passengers=root.children.at(-1);
  passengers.name='2026 · waiting passengers';
  passengers.userData.warmPassengers=waitingPassengers.prepare;
  return (time,light,green,camera)=>{
    trees.visible=green;
    pools.setLight(light==='night',light==='late');
    bulbs.material.sunlit.emissiveIntensity=light==='night'?2:light==='late'?.38:0;
    root.worldToLocal(eye.copy(camera.position));
    if(green)grove.update(eye);
    waitingPassengers(eye);
    return move(time,light,camera);
  };
}
