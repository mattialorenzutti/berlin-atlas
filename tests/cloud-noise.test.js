import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cloudNoise} from '../src/cloud-noise.js';

test('the WebGPU cloud volume is a reproducible, filterable single-channel tile',()=>{
  const texture=cloudNoise(),copy=cloudNoise();
  assert.notEqual(texture,copy);
  assert.equal(texture.isData3DTexture,true);
  assert.equal(texture.format,T.RedFormat);
  assert.equal(texture.type,T.UnsignedByteType);
  assert.equal(texture.colorSpace,T.NoColorSpace);
  assert.equal(texture.generateMipmaps,false);
  assert.equal(texture.minFilter,T.LinearFilter);
  assert.equal(texture.magFilter,T.LinearFilter);
  for(const wrap of [texture.wrapS,texture.wrapT,texture.wrapR])assert.equal(wrap,T.RepeatWrapping);
  const {data,width,height,depth}=texture.image;
  assert.ok(data instanceof Uint8Array && width===height && width===depth && width<=64);
  assert.equal(data.length,width**3);
  assert.deepEqual(data,copy.image.data);
  let mean=0,lo=255,hi=0;
  for(const sample of data){
    mean+=sample;
    lo=Math.min(lo,sample);
    hi=Math.max(hi,sample);
  }
  mean/=255*data.length;
  assert.ok(mean>.45 && mean<.55 && lo<38 && hi>217);
});

test('the density varies smoothly across all three seams',()=>{
  const {data,width:n}=cloudNoise().image;
  for(const stride of [1,n,n*n]){
    let edge=0,inside=0;
    for(let i=0;i<data.length;i++){
      if(Math.floor(i/stride)%n===0)edge+=Math.abs(data[i]-data[i+(n-1)*stride]);
      else inside+=Math.abs(data[i]-data[i-stride]);
    }
    const step=inside/(n*n*(n-1));
    assert.ok(step>2 && step<30);
    assert.ok(edge/(n*n)<step*1.5);
  }
});
