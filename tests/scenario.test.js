import test from 'node:test';import assert from 'node:assert/strict';import {HALL,HALL_Z,SOUTH,AXIS_LENGTH,pointOnAxis,conflicts} from '../src/scenario.js';
test('axis connects the two control points',()=>{const p=pointOnAxis(AXIS_LENGTH);assert.ok(Math.abs(p.x-SOUTH.x)<1e-6);assert.ok(Math.abs(p.z-SOUTH.z)<1e-6)});
test('planned footprint conflicts with buildings on the axis and not remote ones',()=>{assert.equal(conflicts(HALL.x,HALL.z,20,20),true);const p=pointOnAxis(800,200);assert.equal(conflicts(p.x,p.z,10,10),false);assert.equal(conflicts(15000,12000,30,50),false)});
test('building partly overlapping corridor is detected',()=>{const p=pointOnAxis(1500,65);assert.equal(conflicts(p.x,p.z,20,20),true)});

import {wings,courts,circle,precinctCount} from '../src/precincts.js';
import {buildPrecincts} from '../src/germania.js';
import * as THREE from 'three';

test('proposed wings, internal courts and plaza are covered by the scenario mask',()=>{
  assert.equal(precinctCount,66); // 51 existing groups and 15 traced southern lots.
  for(const {x,z} of [...wings,...courts,circle]){
    const p=pointOnAxis(z,x);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  for(const [i,a] of wings.entries())for(const b of wings.slice(i+1)){
    assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.01 || Math.abs(a.z-b.z)>=(a.d+b.d)/2-.01);
  }
});

test('precincts share one finite mesh with a raised lantern',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  const {position,color}=mesh.geometry.attributes;
  assert.equal(position.count,color.count);
  assert.ok(position.array.every(Number.isFinite));
  assert.equal(new THREE.Box3().setFromObject(mesh).max.y,289);
  const banners=mesh.getObjectByName('1942 · avenue banners');
  assert.equal(banners.getObjectsByProperty('name','Drapes').length,7);
  for(const [year,active] of [[1942,true],[2026,true],[1942,false],[1942,true]]){
    mesh.setHall(year,active,active);
    assert.equal(banners.visible,active && year===1942);
  }
});

import {addGermaniaFacades} from '../src/germania-facades.js';

test('avenue bays have recessed glazing and simplify with distance',()=>{
  const project=new THREE.Group();
  const update=addGermaniaFacades(project,new THREE.MeshBasicMaterial());
  const group=project.children[0];
  const camera=new THREE.PerspectiveCamera();
  const p=pointOnAxis(1943,-20);
  camera.position.set(p.x,22,p.z);
  update(camera);
  const visible=group.children.filter(m=>m.visible);
  const bay=visible.find(m=>m.geometry.attributes.position.count>500);
  assert.ok(bay);
  const near=bay.geometry;
  function depth(x){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,12,8),new THREE.Vector3(0,0,-1));
    return ray.intersectObject(new THREE.Mesh(near))[0].point.z;
  }
  assert.ok(depth(2)-depth(.5)>.8);
  camera.position.y=1100;
  update(camera);
  assert.ok(bay.visible && bay.geometry.attributes.position.count<100);
  camera.position.y=5000;
  update(camera);
  assert.ok(group.children.every(m=>!m.visible));
  camera.position.y=22;
  update(camera);
  assert.equal(bay.geometry,near);
});

import {ARCH,ARCH_DISTANCE,RUNDER_PLATZ,crossingAt,streetZ,stationAt} from '../src/alignment.js';
import {addAvenue} from '../src/germania.js';
import {sidewalks} from '../src/precincts.js';

test('the axis fits the mapped crossing, Potsdamer Straße and southern forecourt',()=>{
  const crossing=pointOnAxis(crossingAt(0));
  assert.ok(Math.hypot(crossing.x+1473,crossing.z-335)<20);
  assert.equal(RUNDER_PLATZ.r,105);
  const p=pointOnAxis(RUNDER_PLATZ.z);
  assert.ok(Math.hypot(p.x+1515,p.z-1294)<25);
  assert.ok(ARCH.z>3762 && ARCH.z<4090);
  assert.ok(Math.abs(AXIS_LENGTH-ARCH_DISTANCE-119/2-180/2-800)<.01);
  assert.equal(stationAt(139),AXIS_LENGTH);
  assert.equal(stationAt(294),ARCH_DISTANCE);
  assert.equal(stationAt(675),RUNDER_PLATZ.z);
});

test('the east–west road remains open across both carriageways and the gate approach',()=>{
  const group=new THREE.Group();
  addAvenue(group,new THREE.MeshBasicMaterial());
  group.updateMatrixWorld();
  function paved(x,z){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,10,z),new THREE.Vector3(0,-1,0));
    return ray.intersectObject(group).length>0;
  }
  for(const x of [-60,0,60]){
    for(const f of [...wings,...courts,...sidewalks]){
      if(Math.abs(f.x-x)<f.w/2+5)assert.ok(Math.abs(f.z-crossingAt(x))>f.d/2+45);
    }
  }
  for(let x=-1950;x<-1100;x+=4)for(const dz of [-16,0,16]){
    assert.equal(paved(x,streetZ(x)+dz),false);
  }
  for(const sign of [-1,1]){
    const p=pointOnAxis(crossingAt(0)+sign*40);
    assert.ok(paved(p.x,p.z));
  }
  for(const f of [...wings,...courts,...sidewalks]){
    for(const side of [-1,1]){
      const x=f.x+side*f.w/2;
      assert.ok(Math.abs(f.z-crossingAt(x))>f.d/2+40);
    }
  }
});

test('Großer Platz has three built sides and a central opening to the south',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld();
  const height=(x,z)=>{
    const start=mesh.localToWorld(new THREE.Vector3(x,350,z));
    return new THREE.Raycaster(start,new THREE.Vector3(0,-1,0)).intersectObject(mesh)[0]?.point.y??0;
  };
  assert.ok(height(-250,282)>40);
  assert.ok(height(-210,282)<1);
  assert.ok(height(185,140)<1);
  assert.ok(height(289,140)>25);
  assert.ok(height(240,45)<1);
  assert.ok(height(0,HALL_Z)>250);
  for(const sign of [-1,1]){
    assert.ok(height(sign*65,440)>45);
    assert.ok(height(sign*140,415)>25);
  }
  for(const x of [-38,0,38])for(let z=190;z<575;z+=10)assert.ok(height(x,z)<1);
  for(const x of [-165,0,165])for(const z of [205,280,380])assert.ok(height(x,z)<1);
});

test('1942 planning boundaries constrain the palace front and avenue entrance',async()=>{
  const {AXIS_ANGLE}=await import('../src/alignment.js');
  const {square,entrance,palaceFront}=await import('../src/square.js');
  function offset(u,v){
    const dx=-1183+3.09374*(u-375)-.05469*(v-290)-HALL.x;
    const dz=40+.05469*(u-375)+3.09374*(v-290)-HALL.z;
    return dx*Math.cos(AXIS_ANGLE)-dz*Math.sin(AXIS_ANGLE);
  }
  assert.equal(square.x-square.w/2,palaceFront);
  assert.equal(square.x+square.w/2,210);
  // Two map pixels of tolerance for manual readings, not survey accuracy.
  for(const v of [246,330])assert.ok(Math.abs(offset(207.6,v)-palaceFront)<6.2);
  assert.ok(Math.abs(offset(270,333)+entrance)<6.2);
  assert.ok(Math.abs(offset(298,334)-entrance)<6.2);
});

test('palace has a 110 m open court and two accessible side courts',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld();
  function distance(x,y,z,dx,dy,dz){
    const start=mesh.localToWorld(new THREE.Vector3(x,y,z));
    const direction=new THREE.Vector3(dx,dy,dz).transformDirection(mesh.matrixWorld);
    return new THREE.Raycaster(start,direction).intersectObject(mesh,false)[0]?.distance??Infinity;
  }
  // The axial passage reaches the court but stops at the reception range.
  assert.ok(Math.abs(distance(-210,4,282,-1,0,0)-158)<.01);
  assert.ok(distance(-210,12,286,-1,0,0)<30);
  for(const s of [-1,1]){
    assert.ok(Math.abs(distance(-313,18,282,s,0,0)-55)<.01);
    assert.ok(distance(-313,4,282,0,0,s)>59);
    for(const offset of [0,59])assert.ok(distance(-313,2,282+s*offset,0,1,0)===Infinity);
  }
});

test('palace joins the western gallery and the Chancellery without filling the square',()=>{
  const model=new THREE.MeshBasicMaterial();
  const mesh=buildPrecincts(new THREE.Group(),model);
  const links=mesh.getObjectByName('Großer Platz · gallery links');
  const gallery=mesh.getObjectByName('West gallery');
  for(const year of [1942,2026]){
    mesh.setHall(year,true);
    assert.equal(links.material.map,gallery.material.map);
    assert.equal(links.material.sunlit.userData.nightKind,'galleryLinks');
    assert.equal(links.material.color.getHex(),gallery.material.color.getHex());
    mesh.setHall(year,false);
    assert.equal(links.material,model);
  }
  mesh.updateMatrixWorld();
  const height=(x,z)=>{
    const start=mesh.localToWorld(new THREE.Vector3(x,350,z));
    return new THREE.Raycaster(start,new THREE.Vector3(0,-1,0)).intersectObjects([mesh,links],false)[0]?.point.y??0;
  };
  for(let x=193;x<=250;x++)for(const side of [-1,1])assert.ok(height(side*x,123)>20);
  for(let z=HALL_Z+102;z<=123;z+=10)for(const side of [-1,1])assert.ok(height(side*193,z)>20);
  for(const x of [-150,0,150])assert.ok(height(x,152)<1);
  for(let z=123;z<=164;z+=.5)assert.ok(height(-250,z)>20);
  for(let z=401;z<=407;z+=.5){
    for(const x of [-350,-313,-250])assert.ok(height(x,z)>25);
  }
  assert.ok(height(-220,403)<1);
  assert.ok(height(-230,165)<1);
});

test('palace walk stays clear at eye level and joins both adjacent surfaces',()=>{
  const project=new THREE.Group();
  const mesh=buildPrecincts(project,new THREE.MeshBasicMaterial());
  addAvenue(project,new THREE.MeshBasicMaterial());
  project.updateMatrixWorld();
  function height(x,z){
    const start=mesh.localToWorld(new THREE.Vector3(x,3,z));
    return new THREE.Raycaster(start,new THREE.Vector3(0,-1,0)).intersectObject(project)[0]?.point.y;
  }
  for(const [x,z,h] of [[-37,477.1,.4],[-37,475,.525],[-37.5,472.5,.65],
    [-37.5,395.5,.65],[-150.5,395.5,.65],[-228.5,395.5,.65],
    [-228.5,282.5,.65],[-253.5,282.5,.65],[-256,282,.725],[-258.5,282,.8]]){
    assert.ok(Math.abs(height(x,z)-h)<.001,`surface at ${x},${z}`);
  }
  for(const [x,z,dx,dz,len] of [[-37,473,0,-1,78],[-37,395,-1,0,191],
    [-228,395,0,-1,113],[-228,282,-1,0,31]]){
    const origin=mesh.localToWorld(new THREE.Vector3(x,2.3,z));
    const dir=new THREE.Vector3(dx,0,dz).transformDirection(mesh.matrixWorld);
    assert.equal(new THREE.Raycaster(origin,dir,0,len).intersectObject(project).length,0);
  }
});

test('both south walks have level returns and matching ramp landings',async()=>{
  const {walk,lamps}=await import('../src/promenade.js');
  const {floorAt,walkerCollision}=await import('../src/walking.js');
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld();
  for(const s of [-1,1]){
    for(const [x,z,h] of [[37.5,395.5,.65],[37.5,440.5,.65],[37.5,472.5,.65],[37.5,475,.525],[42.5,475,.525]]){
      const p=pointOnAxis(z,s*x);
      const ray=new THREE.Raycaster(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));
      assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y-h)<.001);
      assert.ok(Math.abs(floorAt(p.x,p.z,true)-h)<.001);
    }
    for(const modern of [true,false]){
      const blocked=walkerCollision({germania:true,modern});
      for(let z=391;z<=486;z++){
        const p=pointOnAxis(z,s*37.5);
        assert.ok(!blocked(p.x,p.z));
      }
    }
    assert.equal(lamps.filter(([x,z])=>x===s*34 && z>405).length,3);
    assert.ok(walk.some(([l,r,t,b])=>l<s*155 && s*155<r && t<395 && b>395));
  }
});

test('the park paths and tree lines stop clear of the oblique crossing',async()=>{
  const {southApproach,parkTrees}=await import('../src/south-approach.js');
  const group=new THREE.Group();
  const park=southApproach(group);
  park.update(new THREE.PerspectiveCamera(),true,0);
  group.updateMatrixWorld();
  for(const [x,z] of parkTrees)assert.ok(Math.abs(z-crossingAt(x))>30);
  for(let x=-110;x<=265;x+=5){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,25,0),new THREE.Vector3(0,-1,0));
    for(const offset of [-20,-16,0,16,20]){
      ray.ray.origin.z=crossingAt(x)+offset;
      const hits=ray.intersectObject(group);
      assert.ok(hits.some(({object})=>object.name==='junction' ||
        (Math.abs(offset)===20 && ['stone','Tiergarten · east walk'].includes(object.name))),[x,offset]);
      if(offset===0 && Math.abs(x)!==65)assert.equal(hits.some(({object})=>object.name==='divider'),Math.abs(x)>65);
    }
  }
});
