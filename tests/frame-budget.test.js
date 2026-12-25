import test from 'node:test';
import assert from 'node:assert/strict';
import {frameBudget} from '../src/frame-budget.js';
import {motionResolution} from '../src/motion-resolution.js';

test('a missing timer preserves the FPS path and never invents a GPU number',()=>{
  const budget=frameBudget(null);
  assert.equal(budget.render(()=>42,100,true),42);
  assert.equal(budget.sample(101,true,1).gpu,undefined);
  const first=budget.sample(102,true,.6).quality;
  assert.ok(first>0 && first<1);
  for(let i=0;i<12;i++)budget.sample(110+i,true,.6);
  assert.equal(budget.sample(200,true,.6).quality,0);
  assert.ok(budget.sample(220,true,1).quality>0);
});

test('timestamps never block rendering, expire after idle and require sustained pressure',async()=>{
  let resolve,calls=0,draws=0;
  const budget=frameBudget({begin(){calls++},end:()=>new Promise(done=>resolve=done)});
  const draw=()=>draws++;
  budget.render(draw,0,true);
  for(let i=1;i<20;i++)budget.render(draw,i,true);
  assert.equal(calls,1);
  assert.equal(draws,20);
  resolve({delta:21});
  await new Promise(setImmediate);
  const sample=budget.sample(30,true,1);
  assert.equal(sample.gpu,21);
  assert.ok(sample.pressure<17);
  for(let i=0;i<12;i++)budget.render(draw,40+i,true);
  resolve({delta:20});
  await new Promise(setImmediate);
  const second=budget.sample(60,true,1);
  assert.ok(second.pressure>17.67);
  const controller=motionResolution(false);
  for(let i=0;i<=12;i++)controller.sample(i*16,true,second.pressure);
  assert.equal(controller.scale(),.9);
  assert.equal(budget.sample(900,true,1).gpu,undefined);
});

test('failed timer queries cannot interrupt a draw or hide rendering errors',async()=>{
  const budget=frameBudget({begin(){},end(){return Promise.reject(Error('device lost'))}});
  assert.throws(()=>budget.render(()=>{throw Error('scene')},1,true),/scene/);
  await new Promise(setImmediate);
  assert.equal(budget.render(()=>7,30,true),7);
});
