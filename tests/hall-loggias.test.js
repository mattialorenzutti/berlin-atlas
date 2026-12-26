import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {hallExterior} from '../src/hall-exterior.js';
import {floorAt,walkerCollision} from '../src/walking.js';
import {hallPoint,HALL_Z,pointOnAxis} from '../src/alignment.js';
import {parliament} from '../src/square.js';
import {conflicts} from '../src/scenario.js';
import {stairEdge,sidePlan} from '../src/hall-loggias.js';
import {wings} from '../src/precincts.js';

test('atlas galleries have mirrored footprints and the basin portico has two separate rows',()=>{
  const {group}=hallExterior(new T.MeshBasicMaterial());
  const west=new T.Box3().setFromObject(group.getObjectByName('West gallery'));
  const east=new T.Box3().setFromObject(group.getObjectByName('East gallery'));
  assert.equal(west.min.x,-east.max.x);
  assert.equal(east.max.y,west.max.y);
  assert.ok(Math.abs(east.max.z-east.min.z-205.32)<.01);
  const north=group.getObjectByName('Basin loggia');
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,1),0,61);
  const hits=x=>{
    ray.ray.origin.set(x,20,-220);
    return ray.intersectObject(north).map(hit=>hit.point.z);
  };
  for(let j=-6;j<=6;j++){
    const row=hits(j*8.8);
    assert.ok(row.some(z=>Math.abs(z+192)<2)&&row.some(z=>Math.abs(z+163)<2));
    if(j<6)assert.equal(hits(j*8.8+4.4).length,0);
  }
});

test('both covered passages have metric soffit joints and metal finishes for each year',()=>{
  const model=new T.MeshBasicMaterial();
  const {group,update}=hallExterior(model);
  for(const name of ['West gallery','East gallery']){
    const soffit=group.getObjectByName(name+' soffit');
    const roof=group.getObjectByName(name+' sheet roof');
    const {position,normal,uv}=soffit.geometry.attributes;
    const i=Array.from({length:normal.count},(_,index)=>index).find(index=>normal.getY(index)===-1);
    assert.ok(Math.abs(uv.getX(i)-position.getX(i)/6)<1e-5);
    assert.ok(Math.abs(uv.getY(i)+(position.getZ(i)+HALL_Z)/3)<1e-5);
    update(1942,true);
    const original=roof.material.sunlit;
    assert.equal(soffit.material.sunlit.userData.nightKind,'hallGallery');
    assert.equal(original.metalness,.53);
    update(2026,true);
    assert.ok(roof.material.sunlit.roughness>original.roughness);
    assert.notEqual(roof.material.map,soffit.material.map);
    update(2026,false);
    assert.equal(roof.material,model);
    assert.equal(soffit.material,model);
  }
});

test('steps and collision boundaries follow the three passages in the atlas',()=>{
  const {group}=hallExterior(new T.MeshBasicMaterial());
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  const blocked=walkerCollision({germania:true,modern:false});
  for(const [name,u,v,dx,dz] of [['West gallery',-244.01,4.5,1,0],
    ['East gallery',244.01,4.5,-1,0],['Basin loggia',4.4,-210.01,0,1]]){
    const mesh=group.getObjectByName(name);
    for(let i=1;i<=152;i++){
      const x=u+dx*i*.1,z=v+dz*i*.1,p=hallPoint(z,x);
      assert.ok(!blocked(p.x,p.z),name+' '+i);
      ray.ray.origin.set(x,7,z);
      const hit=ray.intersectObject(mesh)[0];
      assert.ok(hit && Math.abs(floorAt(p.x,p.z,true)-hit.point.y)<.05,name+' floor '+i);
    }
  }
  for(const [u,v] of [[0,-192],[-208,0],[208,0],[-228,72]]){
    const p=hallPoint(v,u);
    assert.ok(blocked(p.x,p.z));
  }
  for(const w of wings.filter(w=>w.x>0 && w.z-w.d/2<HALL_Z+102 && w.z+w.d/2>HALL_Z-102)){
    assert.ok(w.x-w.w/2>244);
  }
});

test('the parliamentary wing leaves both eastern stairs and the return to the plaza clear',()=>{
  assert.deepEqual(sidePlan(1).posts,sidePlan(-1).posts.map(([x,z])=>[-x,z]));
  assert.ok(parliament.z-parliament.d/2 > HALL_Z+102);
  assert.ok(parliament.x-parliament.w/2-5.76>stairEdge);
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern});
    const clear=(u,v)=>{
      const {x,z}=pointOnAxis(v,u);
      assert.ok(conflicts(x,z,1,1),'exclude present-day structures at '+[u,v]);
      assert.ok(!blocked(x,z),'passage at '+[u,v]);
    };
    for(let z=HALL_Z-100;z<=-60;z+=2)clear(249,z);
    for(let x=249;x>=238;x--)clear(x,-60);
    for(let z=-60;z<=94;z+=2)clear(238,z);
    for(let x=238;x>=170;x--)clear(x,94);
  }
});
