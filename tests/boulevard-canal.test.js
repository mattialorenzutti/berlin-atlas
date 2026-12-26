import assert from 'node:assert/strict';
import test from 'node:test';
import {canalBarrier,canalFloor} from '../src/boulevard-canal.js';
import {RUNDER_PLATZ} from '../src/alignment.js';
import {boulevardStart,surfaceHeight} from '../src/tiergarten-plan.js';

test('the road and both walks keep their heights across the skew canal',()=>{
  for(const z of [1719,boulevardStart-1,boulevardStart,boulevardStart+1,1838,1878]){
    assert.equal(canalFloor(0,z),.4);
    const walk=z<boulevardStart?39+37*(z-1694)/56:76;
    for(const x of [-walk,walk]){
      assert.equal(canalFloor(x,z),.46);
      assert.equal(canalBarrier(x,z),false);
    }
  }
  for(const x of [-90,90])assert.equal(surfaceHeight(x,boulevardStart-.1),.46);
});

test('bridge edges and quays are solid while the exposed canal stays open',()=>{
  for(const [x,z] of [[-79,1735],[-91.55,1754],[91.55,1850],[-115,1695],[102,1852]]){
    assert.equal(canalBarrier(x,z),true,`${x},${z}`);
  }
  for(const [x,z] of [[-110,1711],[99,1876]])assert.equal(canalFloor(x,z),null);
  for(const [x,z] of [[-110,1691],[100,1896]])assert.equal(canalFloor(x,z),.31);
});

test('the round plaza apron extends underneath both crescent arcades',()=>{
  for(const x of [-113,113])for(const modern of [false,true]){
    assert.equal(surfaceHeight(x,RUNDER_PLATZ.z,modern),.275);
  }
});
