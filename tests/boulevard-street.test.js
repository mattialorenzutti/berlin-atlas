import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lamps,groves,seats,boulevardStreet} from '../src/boulevard-street.js';
import {ARCH_DISTANCE as arch,pointOnAxis} from '../src/alignment.js';
import {boulevardConflict} from '../src/boulevard-plan.js';
import {walkerCollision,floorAt} from '../src/walking.js';

test('street fittings stay outside the 34 solids and separate the two eras',()=>{
  for(const list of [lamps,groves,seats])for(const [x,z] of list)assert.ok(!boulevardConflict(x,z,2,2,true));
  const parent=new T.Group(),update=boulevardStreet(parent);
  const group=parent.children[0];
  update(false,false,'day',true);
  assert.ok(!group.visible);
  const [historic,modern]=group.children;
  update(true,false,'day',true);
  assert.ok(group.visible && historic.visible && !modern.visible);
  update(true,true,'night',true);
  assert.ok(!historic.visible && modern.visible && modern.children[0].visible);
  update(true,true,'day',false);
  assert.ok(!modern.children[0].visible);
});

for(const modern of [false,true])test('continuous sidewalks, cross to portico and pass the arch '+(modern?2026:1942),()=>{
  const blocked=walkerCollision({germania:true,modern,trees:true});
  function check(u,v){
    const {x,z}=pointOnAxis(v,u);
    assert.ok(!blocked(x,z),[u,v].join());
    assert.ok(floorAt(x,z,true,modern)>.25,[u,v].join());
  }
  for(const side of [-1,1]){
    for(let v=1747;v<arch-104;v++)check(side*76,v);
    for(let u=0;u<=76;u++)check(u*side,arch-104);
    for(let v=arch-104;v<arch+160;v++)check(side*10,v);
  }
  const [x,z]=seats[0],seat=pointOnAxis(z,x);
  assert.equal(blocked(seat.x,seat.z),modern);
});

test('terminal aprons reach the south forecourt on both sides of the arch',()=>{
  for(const u of [-125,125])for(let v=arch;v<arch+70;v++){
    const {x,z}=pointOnAxis(v,u);
    assert.ok(floorAt(x,z,true)>.25);
  }
});
