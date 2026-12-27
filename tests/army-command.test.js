import test from 'node:test';
import assert from 'node:assert/strict';
import {armyCommand,memorialFinishes,memorialFloor,memorialPiers,tower} from '../src/army-command.js';

function geometry(){
  const boxes=[],reliefs=[];
  armyCommand({
    box:(...p)=>boxes.push(p),
    add:(g,x,y,z)=>{
      if(g.type!=='BufferGeometry')return;
      g.translate(x,y,z);
      g.computeBoundingBox();
      reliefs.push(g);
    }
  });
  return {boxes,reliefs};
}

test('each projecting wing carries one landscape 18 by 6 metre relief facing the axis',()=>{
  const {boxes,reliefs}=geometry();
  assert.equal(reliefs.length,2);
  for(const v of [1164,1358]){
    assert.ok(boxes.some(([x,y,z,,h,d])=>x===-47.8 && y===38 && z===v && h===6 && d===18));
    const g=reliefs.find(({boundingBox:{min,max}})=>min.z>=v-9 && max.z<=v+9);
    assert.ok(g);
    const {min,max}=g.boundingBox;
    assert.ok(min.y>=35 && max.y<=41);
    assert.ok(max.x> -47.4 && max.x< -46.6);
    const {position,normal,uv}=g.attributes;
    assert.equal(uv.count,position.count);
    for(let i=0;i<normal.count;i++)assert.ok(normal.getX(i)>0);
  }
});

test('the seventeen portico bays remain clear of the new door leaves and reveals',()=>{
  const {boxes}=geometry();
  const clear=boxes.filter(([x,y,,w,h])=>x+w/2> -83.9 && x-w/2< -80 && y+h/2>4.51 && y-h/2<59);
  assert.equal(memorialPiers.length,18);
  for(let i=1;i<memorialPiers.length;i++){
    const v=(memorialPiers[i-1].z+memorialPiers[i].z)/2;
    assert.ok(clear.every(([,,z,,,d])=>Math.abs(z-v)-d/2>=2.5-1e-6));
  }
});

test('memorial finish details preserve the clear openings and the stair plane',()=>{
  const relief=[],detail=[];
  function capture(list){
    const box=(x,y,z,w,h,d)=>list.push({x,y,z,w,h,d});
    const add=(g,x,y,z)=>{
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      box(x,y,z,max.x-min.x,max.y-min.y,max.z-min.z);
    };
    return {box,add,bronze:add};
  }
  memorialFinishes({relief:capture(relief),detail:capture(detail)});
  const front=[...relief,...detail].filter(({x,y,w,h})=>x+w/2> -83.9 && x-w/2< -80 && y+h/2>4.51 && y-h/2<59);
  for(let i=1;i<memorialPiers.length;i++){
    const v=(memorialPiers[i-1].z+memorialPiers[i].z)/2;
    assert.ok(front.every(({z,d})=>Math.abs(z-v)-d/2>=2.5-1e-6));
  }
  const nosings=detail.filter(({d})=>d===166);
  assert.equal(nosings.length,28);
  for(const {x,y,z,h} of nosings)assert.ok(y+h/2<memorialFloor(x,z));
});

test('short tower elevations retain three vertical strips with fifteen office floors',()=>{
  const {boxes}=geometry();
  for(const side of [-1,1]){
    const windows=boxes.filter(([x,,z,w,h,d])=>Math.abs(x-tower.x-side*27.3)<1e-6 &&
      Math.abs(z-tower.z)<=5 && w===.28 && h===3.9 && d===2.66);
    assert.equal(windows.length,45);
    assert.equal(new Set(windows.map(b=>b[1])).size,15);
  }
});
