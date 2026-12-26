import test from 'node:test';
import assert from 'node:assert/strict';
import {markers,register,local} from '../scripts/fig5-registration.mjs';
import {river} from '../src/north-plan.js';

for(const key of ['hall','reich'])test('Figure 5 registration using '+key+' preserves scale and maps model points back to pixels',()=>{
  const f=register(key);
  const [a,b,c,d,u,v]=f.matrix;
  assert.equal(a,d);
  assert.equal(b,-c);
  for(const k of [key,'round']){
    const {m:[x,z],px:[i,j]}=markers[k];
    assert.ok(Math.hypot(a*x+c*z+u-i,b*x+d*z+v-j)<1e-9);
  }
  for(const p of river.slice(1,-1)){
    const [x,z]=local(p),[i,j]=f.pixels([x,z]);
    const [X,Z]=f.metres([i,j]);
    assert.ok(Math.hypot(X-x,Z-z)<1e-8);
    assert.ok(j>markers.hall.px[1]&&j<478);
  }
  // The alternative figure differs from the 1942 placement. Preserve
  // that discrepancy when switching registration anchors.
  const [scale,residual]=key==='hall'?[8.54321,113.27]:[7.85938,138.98];
  assert.ok(Math.abs(f.scale-scale)<.0001);
  assert.ok(Math.abs(f.residual-residual)<.01);
});
