import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCH_DISTANCE} from '../src/alignment.js';
import {boulevardBlocks} from '../src/boulevard-plan.js';
import {stationFront,stationSite} from '../src/sued-plan.js';
import {districtPads} from '../src/south-district-pads.js';
import {districtLots,districtPoint,districtWings} from '../src/south-district-plan.js';

const tolerance=1e-6;
const covers=({x,z,w,d},point)=>
  Math.abs(x-point.x)<=w/2+tolerance && Math.abs(z-point.z)<=d/2+tolerance;
const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2-tolerance &&
  Math.abs(a.z-b.z)<(a.d+b.d)/2-tolerance;
const wingsAt=(px,py)=>districtWings.filter(wing=>covers(wing,districtPoint(px,py)));

test('the district crop is registered to the avenue and the two monumental anchors',()=>{
  assert.deepEqual(districtPoint(369,88),{x:0,z:ARCH_DISTANCE});
  assert.deepEqual(districtPoint(369,377),{x:0,z:stationFront});
  assert.equal(districtPoint(379,88).x,28);
  assert.ok(districtPoint(369,89).z>ARCH_DISTANCE);
});

test('the February lots have disjoint wings that clear the avenue, station and perimeter road',()=>{
  const lots=new Map(districtLots.map(lot=>[lot.name,lot]));
  assert.equal(lots.size,15);
  const avenueEnd=Math.max(...boulevardBlocks.map(({bounds})=>bounds[3]));
  for(const [index,wing] of districtWings.entries()){
    const {x,z,w,d,h,lot}=wing;
    assert.ok([x,z,w,d,h].every(Number.isFinite) && w>0 && d>0 && h>0,lot);
    assert.ok(z-d/2>=ARCH_DISTANCE+60 && z-d/2>avenueEnd,lot);
    assert.ok(x+w/2<=-168 || x-w/2>=203,lot);
    assert.ok(stationSite.every(site=>!overlaps(wing,site)),lot);
    assert.ok(districtWings.slice(index+1).every(other=>!overlaps(wing,other)),lot);
    for(const xx of [x-w/2,x+w/2])for(const zz of [z-d/2,z+d/2]){
      assert.ok(covers(lots.get(lot),{x:xx,z:zz}),lot);
      assert.ok(districtPads.some(pad=>covers(pad,{x:xx,z:zz})),`${lot} at (${xx}, ${zz})`);
    }
  }
});

test('the trace retains the round west court, comb gaps and distinct east courts',()=>{
  const center=districtPoint(285,204);
  for(const {x,z,w,d} of districtWings){
    const dx=Math.max(0,Math.abs(x-center.x)-w/2);
    const dz=Math.max(0,Math.abs(z-center.z)-d/2);
    assert.ok(Math.hypot(dx,dz)>38);
  }
  for(let px=285;px<=315;px+=1)assert.equal(wingsAt(px,204).length,0);
  for(const [px,py] of [[100,187],[164,280],[164,325],[164,348],[468,205],[517,202],[543,288]]){
    assert.equal(wingsAt(px,py).length,0,`${px}, ${py}`);
  }
  for(const [px,py,lot] of [[100,179,'SW03'],[60,280,'SW07'],[164,337,'SW08'],
    [305,188,'SW06'],[501,202,'SE02'],[452,262,'SE03'],[461,349,'SE05']]){
    assert.ok(wingsAt(px,py).some(wing=>wing.lot===lot),`${lot} at (${px}, ${py})`);
  }
});
