import {museumBlocked,museumFloor} from '../src/museum.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {plazaFlow} from '../src/plaza-flow.js';
import {marketBarriers} from '../src/market-plan.js';
import {walkingPose} from '../src/pedestrian-motion.js';

const walker=(x,z,dir=1)=>({x,z,angle:dir*Math.PI/2,pose:'walk',base:.54});

test('pairs and solo visitors keep circulating on paving past the idle timeout',()=>{
  const people=[];
  for(let i=0;i<10;i++){
    const x=-160+32*i,dir=i%2?1:-1;
    people.push(walker(x,280,dir));
    if(i%3)people.push(walker(x+1,280.65,dir));
  }
  people.push(walker(49,281),{...walker(62,284),pose:'stand'});
  const flow=plazaFlow(people);
  assert.equal(flow.groups.length,11);
  assert.equal(flow.actors.length,17);
  for(let frame=0;frame<=2400;frame++){
    flow.advance(frame/10);
    for(const {x,z} of flow.actors){
      assert.ok(!museumBlocked(x,z) && museumFloor(x,z)===null);
      assert.ok(!marketBarriers.some(r=>Math.abs(x-r.x)<r.w/2 && Math.abs(z-r.z)<r.d/2));
    }
    for(const {members:[a,b]} of flow.groups){
      if(b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<3);
    }
  }
  assert.ok(flow.groups.every(g=>g.visits>=3));
  assert.ok(flow.groups.some(g=>g.stops>0));
});

test('night pace is slower and a suspended tab does not teleport walkers',()=>{
  function run(night){
    const flow=plazaFlow([walker(110,281)]);
    const [actor]=flow.actors;
    for(let i=0;i<=200;i++)flow.advance(i/10,night);
    const before=walkingPose(actor,20);
    flow.advance(600,night);
    assert.ok(Math.hypot(actor.x-before.x,actor.z-before.z)<.5);
    return before.x;
  }
  const night=run(true);
  assert.ok(night>125 && night<run(false));
});
