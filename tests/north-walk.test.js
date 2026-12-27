import test from 'node:test';
import assert from 'node:assert/strict';
import {northPoint,northConflict} from '../src/north-plan.js';
import {moabitWings,moabitObstacles} from '../src/moabit.js';
import {floorAt,walkerCollision,starts} from '../src/walking.js';

for(const modern of [false,true])test('Northern walking routes '+(modern?2026:1942),()=>{
  const blocked=walkerCollision({germania:true,modern,trees:true});
  function check(x,z,wall=false){
    const p=northPoint(x,z);
    assert.equal(blocked(p.x,p.z),wall,[x,z].join(','));
    return floorAt(p.x,p.z,true,modern);
  }
  const spawns=starts(true,modern).filter(p=>/Moabit|Nordbahnhof/.test(p.label));
  assert.equal(spawns.length,3);
  for(const {x,z,label} of spawns)assert.ok(!blocked(x,z),label);
  let last=.375;
  for(let z=-1260;z>=-1292;z-=.25){
    const y=check(0,z);
    assert.ok(y>=last && y-last<.18);
    last=y;
  }
  assert.equal(last,2.4);
  check(0,-1295,true);
  check(-2.52,-1290,true);
  for(const side of [-1,1]){
    for(let z=-1320;z>=-1600;z--)check(side*347,z);
    check(side*329,-1496,true);
    if(modern)assert.ok(Math.abs(check(18*side,-1272)-1.3875)<1e-6);
  }
  for(let z=-60;z>=-1140;z--)check(-687.5,z);
  for(let x=-890;x<=-443;x++)check(x,-600);
  for(const {x,z} of moabitObstacles)check(x,z,modern);
  for(const {x,z} of moabitWings){
    check(x,z,true);
    const p=northPoint(x,z);
    assert.ok(northConflict(p.x,p.z,1,1));
  }
});
