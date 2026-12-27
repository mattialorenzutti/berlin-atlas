import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {pointOnAxis,RUNDER_PLATZ} from '../src/alignment.js';
import {floorAt,walkerCollision} from '../src/walking.js';
import {armyCommand,memorial,obelisk,tower} from '../src/army-command.js';
import {plazaGate} from '../src/plaza-gate.js';
import {apolloFountain,basinRadius} from '../src/apollo.js';
import {apolloApron} from '../src/apollo-island.js';
import {runderConflict} from '../src/runder-plan.js';

test('gate leaves flank the axis and two pedestrian paths in 1942 only',()=>{
  const gate=plazaGate();
  const height=x=>new THREE.Raycaster(new THREE.Vector3(x,12,405),new THREE.Vector3(0,-1,0))
    .intersectObject(gate)[0]?.point.y;
  for(const modern of [true,false]){
    const blocked=walkerCollision({germania:true,modern});
    for(const x of [0,12,13,21,29,37.5,43]){
      const p=pointOnAxis(405,x);
      // The outermost pier abuts the permanent pylon barrier in both years.
      assert.equal(blocked(p.x,p.z),x===43 || (!modern && !!height(x)),String(x));
    }
  }
  assert.ok(height(13)>7 && height(21)>5);
  assert.ok(!height(0) && !height(37.5));
});

test('OKH tower, obelisk and memorial follow the plan and the stairs match walking',()=>{
  const group=new THREE.Group();
  const add=(g,x,y,z)=>group.add(new THREE.Mesh(g.translate(x,y,z)));
  armyCommand({add,box:(x,y,z,w,h,d)=>add(new THREE.BoxGeometry(w,h,d),x,y,z)});
  const top=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,200,z),new THREE.Vector3(0,-1,0))
    .intersectObject(group)[0].point.y;
  assert.equal(top(tower.x,tower.z),128);
  assert.equal(top(memorial.x,memorial.z),75);
  assert.ok(obelisk.z<tower.z && top(obelisk.x,obelisk.z)>48);
  for(const x of [-64.24,-71.4,-79]){
    const p=pointOnAxis(1261,x);
    assert.ok(Math.abs(top(x,1261)-floorAt(p.x,p.z,true))<.001);
  }
});

test('the fountain is isolated from the ring road and both concave arcades can be entered',()=>{
  const basin=apolloFountain();
  const box=new THREE.Box3().setFromObject(basin);
  assert.equal(box.max.x,basinRadius);
  assert.equal(box.min.z,RUNDER_PLATZ.z-basinRadius);
  assert.ok(box.max.y<22 && box.max.y>19);
  for(const modern of [false,true]){
    for(const x of [-111,111]){
      assert.ok(!runderConflict(x,RUNDER_PLATZ.z,.33,.33,true,modern));
      assert.ok(runderConflict(x,RUNDER_PLATZ.z,.33,.33,false,modern));
      assert.ok(runderConflict(x,RUNDER_PLATZ.z+2.16,.33,.33,true,modern));
    }
  }
});

test('Apollo keeps its four nozzle groups within the basin and the apron follows both walking surfaces',()=>{
  const apron=apolloApron();
  apron.updateMatrixWorld();
  const down=new THREE.Vector3(0,-1,0);
  for(const x of [basinRadius-.25,basinRadius+.3,46.5,50.7,51.3]){
    const hit=new THREE.Raycaster(new THREE.Vector3(x,5,RUNDER_PLATZ.z),down).intersectObject(apron)[0];
    if(x<basinRadius || x>51){
      assert.equal(hit,undefined);
      continue;
    }
    assert.ok(hit);
    const p=pointOnAxis(RUNDER_PLATZ.z,x);
    for(const modern of [false,true]){
      assert.ok(Math.abs(hit.point.y-floorAt(p.x,p.z,true,modern))<.03);
    }
  }
  const basin=apolloFountain();
  const jets=basin.getObjectByName('Four jet groups').geometry.attributes.position;
  const peaks=new Set();
  for(let i=0;i<jets.count;i++){
    const x=jets.getX(i),z=jets.getZ(i);
    assert.ok(Math.hypot(x,z)<basinRadius-4.8);
    if(jets.getY(i)>19)peaks.add(`${Math.sign(x)},${Math.sign(z)}`);
  }
  assert.equal(peaks.size,4);
  const water=basin.getObjectByName('Water').material;
  assert.ok(water.sunlit.normalMap && water.sunlit.roughnessMap);
  assert.equal(water.sunlit.map,water.map);
});
