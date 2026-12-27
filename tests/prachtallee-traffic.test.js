import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ARCH_DISTANCE,RUNDER_PLATZ} from '../src/alignment.js';
import {lanes,circuit,turn,exit,stationTurn,motorHeight,motorPitch,avenueTrees,crossings,streetFloor,stops} from '../src/prachtallee-plan.js';
import {boulevardStreet} from '../src/boulevard-street.js';

test('right-hand routes clear the island, pass under the arch and reach the station',()=>{
  for(const lane of Object.values(lanes)){
    const {length,pose,north}=circuit(lane);
    assert.equal(pose(1800-north)[0],-lane);
    for(let i=0;i<length;i+=.75){
      const [x,z,a]=pose(i),[u,v]=pose(i+.02);
      assert.ok(Math.hypot(u-x-.02*Math.sin(a),v-z-.02*Math.cos(a))<.00003);
      assert.ok(Math.hypot(x,z-RUNDER_PLATZ.z)>71);
      if(lane===lanes.bike)assert.ok(z<turn+155);
      else if(Math.abs(z-ARCH_DISTANCE)<148)assert.ok(motorHeight(z)+3.4<0);
    }
    if(lane!==lanes.bike){
      for(const z of [turn,ARCH_DISTANCE,exit,stationTurn-1]){
        assert.deepEqual(pose(z-north).slice(0,1),[-lane]);
        const [x,v]=pose(circuit(lane).northbound(z));
        assert.equal(x,lane);
        assert.ok(Math.abs(v-z)<1e-8);
      }
    }
    assert.deepEqual(pose(0),pose(length));
  }
});

test('bus pauses at each platform including the two station stops and resumes without backwards movement',()=>{
  const route=circuit(lanes.bus),seen=new Set();
  for(let t=0;t<route.period-.1;t+=.1){
    const a=route.busDistance(t),b=route.busDistance(t+.1);
    assert.ok(b>=a && b-a<.751);
    if(a===b){
      const [x,z]=route.pose(a);
      assert.ok(stops.some(stop=>Math.abs(stop-z)<1e-8));
      seen.add([Math.sign(x),Math.round(z)].join('/'));
    }
  }
  assert.equal(seen.size,12);
});

test('trees stay clear of the continuous promenade, stations and crossings',()=>{
  for(const [x,z] of avenueTrees){
    assert.ok(Math.abs(x)>39 && Math.abs(Math.abs(x)-lanes.bike)>5);
    assert.ok(crossings.every(v=>Math.abs(z-v)>17));
    assert.equal(streetFloor(x,z),.61);
  }
  assert.equal(streetFloor(0,turn),.53);
  assert.equal(streetFloor(0,ARCH_DISTANCE),null);
});

test('street retrofit is deferred, switches off in 1942 and moves only when time advances',()=>{
  const parent=new T.Group(),update=boulevardStreet(parent),camera=new T.PerspectiveCamera(60,1,.2,4000);
  camera.position.set(36,4,2400);camera.lookAt(22,2,2365);
  const draw=(modern,t)=>update(true,modern,'day',true,camera,t);
  draw(false,0);
  assert.ok(!parent.getObjectByName('Prachtallee · 2026'));
  assert.ok(draw(true,0));
  const park=parent.getObjectByName('Prachtallee · 2026'),bus=park.getObjectByName('Prachtallee · bus');
  const positions=()=>Array.from(bus.instanceMatrix.array.slice(0,bus.count*16));
  const first=positions();
  assert.ok(first.includes(2370));
  draw(true,0);assert.deepEqual(positions(),first);
  draw(true,9);assert.notDeepEqual(positions(),first);
  draw(false,9);assert.equal(park.parent.visible,false);
});

test('tunnel decks are symmetric, level under the arch and tangent at both mouths',()=>{
  assert.equal(motorHeight(turn),.57);
  assert.equal(motorHeight(exit),.57);
  assert.ok(motorHeight(ARCH_DISTANCE)<-7);
  for(const z of [turn,ARCH_DISTANCE,exit])assert.equal(motorPitch(z),0);
  for(let i=0;i<=270;i++){
    assert.ok(Math.abs(motorHeight(turn+i)-motorHeight(exit-i))<1e-8);
    assert.ok(Math.abs(motorPitch(turn+i))<.09);
  }
});

test('all four open ramps descend below the plaza before the roof starts',async()=>{
  const {rampPanels,openLength,rampCentre}=await import('../src/prachtallee-plan.js');
  const {underpass}=await import('../src/prachtallee-tunnel.js');
  const root=new T.Group(),panels=[];
  underpass(root);
  root.updateMatrixWorld();
  rampPanels(60,turn-10,exit+10,(...rect)=>panels.push(rect));
  const covered=(x,z)=>panels.some(([l,r,a,b])=>x>=l && x<=r && z>=a && z<=b);
  for(const [start,dir] of [[turn,1],[exit,-1]])for(const side of [-1,1]){
    const x=side*(rampCentre-1.75);
    for(const distance of [1,37,openLength-1,openLength+1]){
      const z=start+dir*distance;
      assert.equal(covered(x,z),distance>openLength);
      assert.ok(covered(0,z));
      const ray=new T.Raycaster(new T.Vector3(x,10,z),new T.Vector3(0,-1,0));
      const y=ray.intersectObject(root,true)[0].point.y;
      if(distance<openLength)assert.ok(Math.abs(y-motorHeight(z))<.06);
      else assert.ok(y<0 && y-motorHeight(z)>5);
    }
  }
});
