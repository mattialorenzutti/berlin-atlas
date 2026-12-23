import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {pan} from '../src/keyboard.js';

function move(keys, angle=0, fast=false){
  const target=new Vector3(), position=new Vector3(0,60,80);
  const controls={target,object:{position},getDistance:()=>100,getAzimuthalAngle:()=>angle};
  pan(controls,new Set(keys),1,fast);
  assert.ok(position.sub(target).distanceTo(new Vector3(0,60,80))<1e-8);
  return target;
}

test('arrow panning follows heading and keeps camera offset',()=>{
  assert.equal(move(['ArrowUp']).z,-35);
  assert.equal(move(['ArrowDown']).z,35);
  assert.equal(move(['ArrowLeft']).x,-35);
  assert.equal(move(['ArrowRight']).x,35);
  assert.equal(move(['ArrowUp'],Math.PI/2).x,-35);
});
test('diagonals preserve speed, opposites cancel and Shift triples speed',()=>{
  assert.ok(Math.abs(move(['ArrowRight','ArrowUp']).length()-35)<1e-8);
  assert.equal(move(['ArrowLeft','ArrowRight']).length(),0);
  assert.equal(move(['ArrowDown'],0,true).length(),105);
});
