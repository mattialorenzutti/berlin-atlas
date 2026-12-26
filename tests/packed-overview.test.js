import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {needsOverviewClassification} from '../src/geography.js';
import {overviewRecords} from '../src/city-overview.js';
import {customBuilding} from '../src/landmarks.js';
import {conflicts} from '../src/scenario.js';
import {location} from '../src/stream.js';

test('ordinary packed tiles preserve rooftop heights and the box dimensions used for walking',()=>{
  const tile=location(392,5818,1);
  tile.packedBoxes=new Int16Array([110,-185,345,-40,127]);
  assert.deepEqual(overviewRecords(tile),Float32Array.of(1022.75,1988.75,23.5,14.5,12.7));
});

test('tiles skipped at city startup contain no scenario conflicts or custom buildings',()=>{
  const bytes=readFileSync(new URL('../public/data/overview.bin',import.meta.url));
  const packed=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/2);
  const index=JSON.parse(readFileSync(new URL('../public/data/city.json',import.meta.url),'utf8'));
  let offset=0,skipped=0;
  for(const [x,y,count] of index.tiles){
    const east=(x-391)*1000,north=(5820-y)*1000,end=offset+5*count;
    if(needsOverviewClassification(packed,offset,end,east,north)){
      offset=end;
      continue;
    }
    for(;offset<end;offset+=5){
      const left=packed[offset],top=packed[offset+1],right=packed[offset+2],bottom=packed[offset+3];
      const cx=east+(left+right)/20,cz=north+(top+bottom)/20;
      const w=(right-left)/10,d=(bottom-top)/10;
      if(customBuilding(cx,cz,w,d) || conflicts(cx,cz,w,d))assert.fail(`Skipped building at ${cx}, ${cz}`);
    }
    skipped+=count;
  }
  assert.equal(offset,packed.length);
  assert.ok(skipped>index.count*.9);
});
