import test from 'node:test';
import assert from 'node:assert/strict';
import {preferredEngine} from '../src/renderer-choice.js';

test('WebGPU is the default for the atlas and its public views',()=>{
  for(const search of ['','?pool=late','?view=reichstag','?history=late','?view=sony','?engine=unknown']){
    assert.equal(preferredEngine(new URLSearchParams(search)),'webgpu');
  }
});

test('explicit engine choices take priority and existing WebGL studies still open',()=>{
  for(const key of ['atmosphere','portico','steps','paving']){
    const query=new URLSearchParams(key+'=late');
    assert.equal(preferredEngine(query),'webgl');
    for(const engine of ['webgl','webgpu','babylon']){
      query.set('engine',engine);
      assert.equal(preferredEngine(query),engine);
    }
  }
  assert.equal(preferredEngine(new URLSearchParams('engine=webgl&pool=late')),'webgl');
});
