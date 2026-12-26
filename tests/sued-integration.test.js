import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,walkerCollision,floorAt} from '../src/walking.js';
import {pointOnAxis,AXIS_ANGLE} from '../src/alignment.js';
import {stationFront,deck,platform} from '../src/sued-plan.js';

const at=(x,z)=>pointOnAxis(stationFront+z,x);
for(const modern of [false,true])test('Südbahnhof through walk and four platform stairs '+(modern?2026:1942),()=>{
  const blocked=walkerCollision({germania:true,modern});
  function check({x,z},level){
    assert.equal(blocked(x,z),false);
    assert.equal(floorAt(x,z,true,modern),level);
  }
  for(let z=-5;z<=600;z+=.25)check(at(0,z),deck);
  for(const side of [-1,1]){
    for(const z of [132,308])for(let x=0;x<=30;x+=.25)check(at(side*x,z),deck);
    const p={...at(side*30,132),yaw:Math.PI-AXIS_ANGLE};
    for(let i=1;i<=220;i++){
      assert.ok(advance(p,0,1,.1,true,blocked,true,modern));
      if(i===110)check(p,platform);
    }
    check(p,deck);
    const end=at(side*30,308);
    assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<.001);
    const rail=at(side*32,145);
    assert.ok(blocked(rail.x,rail.z));
  }
});
