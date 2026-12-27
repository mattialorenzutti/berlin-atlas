import test from 'node:test';
import assert from 'node:assert/strict';
import {avenueFlow} from '../src/avenue-flow.js';
import {phaseAt} from '../src/avenue-clock.js';
import {turns} from '../src/avenue-turns.js';
import {crossings,stops} from '../src/prachtallee-plan.js';
import {pointOnAxis} from '../src/alignment.js';
import {floorAt,starts,walkerCollision} from '../src/walking.js';

test('Ten signal cycles serve both directions without blocking active crossings',()=>{
  const flow=avenueFlow(),served=new Set(),exits=new Set();
  const half={car:2.32,bus:6,bike:1.05};
  for(let frame=0;frame<6000;frame++){
    const t=frame/10;
    for(const arrival of flow.update(t)){
      assert.ok(arrival.elapsed>=-1e-6 && arrival.elapsed<6.000001);
      served.add([arrival.side,arrival.z].join());
    }
    for(const lane of flow.lanes){
      const queue=lane.vehicles.filter(v=>!v.branch).sort((a,b)=>a.s-b.s);
      for(const v of lane.vehicles)if(v.branch)exits.add(v.branch);
      for(const [i,v] of queue.entries()){
        const [x,z]=lane.pose(v),r=half[v.type];
        if(i)assert.ok(v.s-queue[i-1].s>=2*r,'vehicle spacing');
        for(const c of crossings){
          const phase=phaseAt(t,c);
          if(phase>=41.5 && phase<56)assert.ok(Math.abs(Math.abs(z-c)-10)>=r+1.1,'pedestrian crossing');
        }
        for(const street of turns){
          const phase=phaseAt(t,street.z);
          if(street.side===Math.sign(x) && v.type!=='car' && phase>=40 && phase<=50)
            assert.ok(Math.abs(z-street.z)>=r+8,'protected right turn');
        }
        if(v.type==='bike')for(const stop of stops){
          const phase=phaseAt(t,stop);
          if(phase>=25 && phase<31)assert.ok(Math.abs(Math.abs(z-stop)-10)>=1.8,'passenger access');
        }
      }
    }
  }
  assert.equal(served.size,stops.length*2);
  assert.deepEqual(exits,new Set(turns));
});

test('Walking access and platform heights are specific to 2026',()=>{
  const blocked=walkerCollision({germania:true,modern:true});
  const at=(x,z)=>{const p=pointOnAxis(z,x);return blocked(p.x,p.z)};
  for(const side of [-1,1])for(const z of stops){
    const p=pointOnAxis(z,side*27.55);
    assert.equal(floorAt(p.x,p.z,true,true),.696);
    assert.notEqual(floorAt(p.x,p.z,true,false),.696);
    assert.ok(at(28.24*side,z-8*side));
    assert.ok(!at(27.55*side,z));
  }
  const access=modern=>starts(true,modern).filter(p=>/^Prachtallee · (crossing|bus stop)$/.test(p.label));
  assert.equal(access(false).length,0);
  assert.equal(access(true).length,2);
  for(const p of access(true))assert.ok(!blocked(p.x,p.z));
});
