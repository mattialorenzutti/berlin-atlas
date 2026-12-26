import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {HALL,HALL_Z,WALLOT,hallPoint,crossingAt,RUNDER_PLATZ,pointOnAxis} from '../src/alignment.js';
import {places} from '../src/landmarks.js';
import {buildPrecincts} from '../src/germania.js';
import {returns,returnPosts} from '../src/square.js';
import {walkerCollision,floorAt} from '../src/walking.js';
import {basin,northPoint} from '../src/north-plan.js';
import {conflicts} from '../src/scenario.js';

test('the 1942 north sector preserves the urban anchors and the two map ratios',()=>{
  assert.deepEqual(WALLOT,{x:-1181,z:40,angle:-.0292});
  for(const key of ['x','z','angle'])assert.equal(places.reichstag[key],WALLOT[key]);
  assert.ok(Math.abs(pointOnAxis(RUNDER_PLATZ.z).z-1293)<1);
  const along=(crossingAt(0)-HALL_Z)/(RUNDER_PLATZ.z-HALL_Z);
  assert.ok(Math.abs(along-.44)<.01);
  // Compare in the raster frame of the Senate map, including its small rotation.
  const dx=WALLOT.x-HALL.x,dz=WALLOT.z-HALL.z;
  const ratio=(3.09374*dz-.05469*dx)/(3.09374*dx+.05469*dz);
  assert.ok(Math.abs(ratio-152/85)<.03);
  assert.ok(Math.abs(basin.z-HALL.z+401)<1e-6);
  const station=northPoint(0,-1351);
  assert.ok(conflicts(station.x,station.z,1,1));
});
test('the assembled district keeps the dome, lateral galleries and colonnades aligned',()=>{
  const mesh=buildPrecincts(new T.Group(),new T.MeshBasicMaterial());
  mesh.updateMatrixWorld(true);
  const centre=mesh.getObjectByName('Große Halle · exterior').getWorldPosition(new T.Vector3());
  assert.ok(centre.distanceTo(new T.Vector3(HALL.x,0,HALL.z))<1e-5);
  for(const [i,name] of ['West gallery','East gallery'].entries()){
    const g=mesh.getObjectByName(name);
    const bounds=g.geometry.boundingBox??(g.geometry.computeBoundingBox(),g.geometry.boundingBox);
    const a=returns[i];
    assert.ok(Math.abs(bounds.max.z+HALL_Z-(a.z-a.d/2))<1);
    assert.equal(a.z+a.d/2,123);
    assert.equal(a.x,(i?1:-1)*193);
  }
  for(const modern of [true,false]){
    const blocked=walkerCollision({germania:true,modern});
    for(const post of returnPosts){
      const p=pointOnAxis(post.z,post.x);
      assert.ok(blocked(p.x,p.z));
    }
    for(let z=186;z<350;z+=2){
      const p=hallPoint(z,0);
      assert.ok(!blocked(p.x,p.z));
      assert.equal(floorAt(p.x,p.z,true,modern),.54);
      assert.ok(conflicts(p.x,p.z,1,1));
    }
  }
});

test('the eastern passage reaches the rotunda and clears the new entrance steps',async()=>{
  const {rotundaZ,rotundaLanding,parliamentWest,parliament,galleries}=await import('../src/square.js');
  const {gallery:g,pavilion:p}=galleries[1];
  assert.equal(g.z,rotundaZ);
  assert.equal(p.x+p.w/2,parliamentWest);
  assert.equal(rotundaZ,parliament.z-parliament.d/2+146);
  // The 1942 outline changes width close to v=245 on the Senate sheet.
  assert.ok(Math.abs(rotundaZ-126)<6.2);
  assert.ok(Math.abs(parliamentWest+66-316)<4);
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern});
    let previous=.54;
    for(let x=rotundaLanding-6;x<parliamentWest-.4;x+=.12){
      const q=pointOnAxis(rotundaZ,x);
      assert.ok(!blocked(q.x,q.z),'entrance path '+x);
      const floor=floorAt(q.x,q.z,true,modern);
      assert.ok(Math.abs(floor-previous)<.19);
      previous=floor;
    }
    assert.equal(previous,3.32);
  }
});

test('the garden and the approach to the quay replace present-day fragments only within the site',()=>{
  for(const [u,v] of [[-328,57],[-395,136],[-677,129],[-640,-20],[-659,390],[341,60],[459,31]]){
    const p=pointOnAxis(v,u);
    assert.ok(conflicts(p.x,p.z,2,2),[u,v].join(','));
  }
  const beyond=pointOnAxis(400,-840);
  assert.ok(!conflicts(beyond.x,beyond.z,2,2));
});
