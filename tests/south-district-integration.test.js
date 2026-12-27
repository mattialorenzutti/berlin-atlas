import {courtRim} from '../src/south-district-plan.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {pointOnAxis} from '../src/alignment.js';
import {stationFront} from '../src/sued-plan.js';
import {conflicts} from '../src/scenario.js';
import {starts,walkerCollision,floorAt} from '../src/walking.js';
import {districtPads} from '../src/south-district-pads.js';

test('station-quarter walks connect to the forecourt in both years',()=>{
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern,trees:true});
    const entries=starts(true,modern).filter(p=>['West · Circular court','East · Station quarter'].includes(p.label));
    assert.equal(entries.length,2);
    for(const {x,z} of entries)assert.ok(!blocked(x,z));
    for(const [from,to,v] of [[-225,-164,-514.5],[162,325,-514.5],[-165,210,-39],
      [-586,-150,-379],[-232,213,-182]]){
      let previous=.5;
      for(let offset=from;offset<=to;offset++){
        const {x,z}=pointOnAxis(stationFront+v,offset);
        const height=floorAt(x,z,true,modern);
        const where=JSON.stringify({modern,offset,v,height});
        assert.ok(!blocked(x,z),where);
        assert.ok(height>=.4 && Math.abs(height-previous)<.18,where);
        previous=height;
      }
    }
  }
});
test('the city mask covers the connecting roads and plazas, leaving the outer city intact',()=>{
  for(const tile of districtPads){
    for(const s of [-.49,0,.49])for(const t of [-.49,0,.49]){
      const p=pointOnAxis(tile.z+tile.d*s,tile.x+tile.w*t);
      assert.ok(conflicts(p.x,p.z,1,1));
    }
  }
  for(const [x,z] of [[-805,-750],[760,-590],[-860,6]]){
    const p=pointOnAxis(stationFront+z,x);
    assert.ok(!conflicts(p.x,p.z,1,1));
  }
});

test('the curved return follows the visible court and keeps its east mouth open',()=>{
  const {x,z,inner,gap}=courtRim;
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern,trees:true});
    for(const angle of [0,.18,gap+.09,Math.PI/2,Math.PI,Math.PI*1.5]){
      const p=pointOnAxis(z+Math.sin(angle)*inner,x+Math.cos(angle)*inner);
      assert.equal(blocked(p.x,p.z),angle>=gap);
    }
  }
});
