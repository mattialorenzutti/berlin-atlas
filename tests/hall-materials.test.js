import test from 'node:test';
import assert from 'node:assert/strict';
import {castBronze,roofCopper} from '../src/hall-materials.js';

test('roof copper and cast bronze retain mipmaps and expose varied patina only in the civic finish',()=>{
  for(const create of [roofCopper,castBronze]){
    const pair=create();
    const [early,late]=pair;
    assert.equal(create(),pair);
    assert.equal(early.image.width,late.image.width);
    assert.equal(early.image.height,late.image.height);
    assert.deepEqual(early.repeat.toArray(),late.repeat.toArray());
    assert.ok(early.generateMipmaps && late.generateMipmaps);
    assert.ok(early.image.width*early.image.height<=512*512);

    let patina=0,exposed=0,historic=0;
    for(let i=0;i<late.image.data.length;i+=4){
      const r=late.image.data[i],g=late.image.data[i+1];
      if(g-r>24)patina++;
      if(r>g)exposed++;
      if(early.image.data[i+1]-early.image.data[i]>24)historic++;
    }
    const count=late.image.data.length/4;
    assert.ok(patina/count>.1);
    assert.ok(exposed/count>.05);
    assert.equal(historic,0);
  }
});
