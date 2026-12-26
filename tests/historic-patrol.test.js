import test from 'node:test';
import assert from 'node:assert/strict';
import {patrolPlan} from '../src/historic-patrol.js';
import {walkingPose} from '../src/pedestrian-motion.js';

test('1942 soldiers stay on the stone and retain spacing through full circuits',()=>{
  const {people,byPerson,advance}=patrolPlan();
  assert.equal(people.length,39);
  assert.ok(people.every(p=>p.uniform));
  const actors=[...byPerson.values()];
  assert.equal(actors.filter(a=>a.stationary).length,18);
  for(let step=0;step<=4000;step++){
    advance(step*.25);
    for(const [i,a] of actors.entries()){
      assert.ok(Math.abs(a.x)<182 && a.z>=192 && a.z<=378);
      assert.equal(walkingPose(a,step*.25).base,.54);
      if(a.stationary)assert.equal(a.x,people[i].x);
      for(let j=0;j<i;j++){
        const b=actors[j];
        assert.ok((a.x-b.x)**2+(a.z-b.z)**2>1);
      }
    }
  }
  assert.ok(actors.some((a,i)=>Math.abs(a.x-people[i].x)>10));
});
