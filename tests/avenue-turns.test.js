import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {avenueTurns,turnLength,turnPose,turns} from '../src/avenue-turns.js';
import {sideStreets} from '../src/boulevard-public-realm.js';
import {lanes} from '../src/prachtallee-plan.js';

test('protected turn paths join the existing side streets with continuous headings',()=>{
  assert.ok(turns.some(({side,z})=>side===-1 && Math.abs(z-2046.78)<.01));
  assert.deepEqual(new Set(turns.map(({side})=>side)),new Set([-1,1]));
  for(const turn of turns){
    const {side,z,d,outer,stopZ}=turn;
    assert.ok(z>=2000 && z<=3600);
    assert.ok(sideStreets.some(street=>street.z===z && Math.sign(street.x)===side &&
      street.d===d && 60+street.w===Math.abs(outer)));
    assert.equal(stopZ,z+side*15);
    assert.deepEqual(turnPose(turn,0),[side*lanes.car,z+side*10,side<0?0:Math.PI]);
    const [endX,endZ,endYaw]=turnPose(turn,turnLength(turn));
    assert.ok(Math.abs(endX-outer)<1e-9);
    assert.equal(endZ,z);
    assert.equal(endYaw,side*Math.PI/2);
    for(let s=-1;s<turnLength(turn);s+=.25){
      const [x,v,yaw]=turnPose(turn,s),[nextX,nextZ]=turnPose(turn,s+.001);
      assert.ok(Math.abs(nextX-x-.001*Math.sin(yaw))<1e-7);
      assert.ok(Math.abs(nextZ-v-.001*Math.cos(yaw))<1e-7);
    }
  }
});

test('local street signals protect bus and bike from conflicting car turns',()=>{
  const root=new T.Group(),update=avenueTurns(root);
  const signals=root.children.find(child=>child.name==='Prachtallee · protected local street signals');
  const {z}=turns[0],offset=Math.round(z/10);
  const active=phase=>{
    update(phase-offset,'day',{z});
    return signals.children.filter(lamp=>lamp.material.color.getHex()!==0x242929).map(lamp=>lamp.name);
  };
  assert.deepEqual(active(0),['red','green','green','green']);
  assert.deepEqual(active(24),['red','amber','amber','amber']);
  assert.deepEqual(active(27),['red','red','red','red']);
  assert.deepEqual(active(40),['green arrow','red','red','red']);
  assert.deepEqual(active(49.99),['green arrow','red','red','red']);
  assert.deepEqual(active(50),['red','red','red','red']);
  assert.deepEqual(active(60),['red','green','green','green']);
});
