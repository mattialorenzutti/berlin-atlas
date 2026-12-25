import test from 'node:test';
import assert from 'node:assert/strict';
import {motionResolution} from '../src/motion-resolution.js';

function simulate(compact){
  const controller=motionResolution(compact);
  let time=0;
  controller.sample(time,true);
  return (frames,ms=1000/60,moving=true)=>{
    let scale;
    for(let i=0;i<frames;i++)scale=controller.sample(time+=ms,moving);
    return scale;
  };
}

test('mobile raises detail slowly on stable frames and caps at the full drawing buffer',()=>{
  const advance=simulate(true);
  assert.equal(advance(59),.75);
  assert.equal(advance(1),.825);
  assert.equal(advance(60),.9);
  assert.equal(advance(600),1);
});

test('desktop ignores isolated hitches but reacts to sustained missed deadlines',()=>{
  const advance=simulate(false);
  advance(1,119);
  assert.equal(advance(11),1);
  assert.equal(advance(12,25),.9);
  assert.equal(advance(119),.9);
  assert.equal(advance(1),1);
});

test('idle restores full quality without charging pauses to the next gesture',()=>{
  const advance=simulate(true);
  assert.equal(advance(120,33),.6);
  assert.equal(advance(1,160,false),1);
  assert.equal(advance(1,3000),.6);
  assert.equal(advance(119),.6);
  assert.equal(advance(1),.675);
  advance(11,33);
  assert.equal(advance(1,800),.675);
  assert.equal(advance(1,33),.675);
});
