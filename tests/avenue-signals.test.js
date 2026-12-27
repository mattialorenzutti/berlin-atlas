import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {avenueSignals,signalBarriers} from '../src/avenue-signals.js';
import {phaseAt} from '../src/avenue-clock.js';
import {crossings,lanes} from '../src/prachtallee-plan.js';

test('each avenue junction has collision bounds clear of the motor lanes, cycle tracks and zebras',()=>{
  assert.equal(signalBarriers.length,12*crossings.length);
  for(const z of crossings){
    const poles=signalBarriers.filter(p=>Math.abs(p.z-z)<17);
    for(const side of [-1,1]){
      assert.equal(poles.filter(p=>Math.sign(p.x)===side).length,6);
    }
    for(const {x,z:centre,w,d} of poles){
      const u=Math.abs(x);
      assert.ok(u+w/2<20 || u-w/2>27);
      assert.ok(Math.abs(u-lanes.bike)>(3+w)/2);
      for(const offset of [-10,10])assert.ok(Math.abs(centre-z-offset)>(4.25+d)/2);
    }
  }
});

test('heads follow their junction phase and hide at distance',()=>{
  const root=new Group(),update=avenueSignals(root);
  const z=crossings[1],junction=root.children[1],eye=new Vector3(26,2,z);
  const time=(60-phaseAt(0,z))%60;
  for(const [phase,vehicle,pedestrian] of [
    [0,'green','red'],[26.99,'green','red'],[27,'amber','red'],[30,'red','red'],
    [41,'red','green'],[56.99,'red','green'],[57,'red','red'],[60,'green','red']
  ]){
    update(time+phase,'night',eye);
    assert.equal(junction.visible,true);
    const visible=junction.children.filter(m=>m.visible).map(m=>m.name);
    assert.deepEqual(visible.filter(name=>name.includes('vehicle')||name.includes('pedestrian')),[
      'Prachtallee · vehicle '+vehicle,'Prachtallee · pedestrian '+pedestrian
    ]);
  }
  update(time,'day',new Vector3(0,400,z));
  assert.ok(root.children.every(junction=>!junction.visible));
});

test('crossing pedestrians walk on both zebras and clear the lanes before green',()=>{
  const root=new Group(),update=avenueSignals(root);
  const z=crossings[2],junction=root.children[2],eye=new Vector3(27,2,z);
  const crowd=junction.getObjectByName('Prachtallee · crossing pedestrians');
  const time=(60-phaseAt(0,z))%60;
  update(time+41,'day',eye);
  assert.equal(crowd.visible,false);
  update(time+45,'day',eye);
  assert.equal(crowd.visible,true);
  const geometry=crowd.geometry,positions=geometry.attributes.position;
  const active=geometry.index.array.subarray(0,geometry.drawRange.count);
  const first=positions.array.slice();
  const bands=new Set();
  for(const i of active){
    const x=positions.getX(i),offset=positions.getZ(i)-z;
    assert.ok(Math.abs(x)>17.5 && Math.abs(x)<34.5);
    assert.ok(Math.abs(Math.abs(offset)-10)<1.2);
    bands.add([Math.sign(x),Math.sign(offset)].join('/'));
  }
  assert.equal(bands.size,4);
  update(time+46,'day',eye);
  assert.notDeepEqual(positions.array,first);
  update(time+56.01,'day',eye);
  assert.equal(crowd.visible,false);
});
