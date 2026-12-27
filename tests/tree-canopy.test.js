import test from 'node:test';
import assert from 'node:assert/strict';
import {canopyOptions} from '../src/grove.js';

test('city and avenue share a mipmapped canopy with a solid trunk sample and open edges',()=>{
  const {map,alphaTest}=canopyOptions();
  assert.equal(map,canopyOptions().map);
  assert.ok(map.generateMipmaps);
  const {data,width,height}=map.image;
  const visible=(x,y)=>data[4*(x+y*width)+3]/255>=alphaTest;
  assert.ok(visible(width/2,height/2));
  assert.ok(!visible(0,0));
  let coverage=0;
  for(let i=3;i<data.length;i+=4)coverage+=data[i]/255;
  assert.ok(coverage/(width*height)>alphaTest);
});
