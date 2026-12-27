import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {forecourtStudy,gardens} from '../src/forecourt.js';

const {proposal,reflectors}=forecourtStudy(new T.Group(),new T.Group());
const rim=proposal.getObjectByName('Water gardens · stone coping');

test('pool limestone is lit only, with aligned grain, relief and rougher joints in one batch',()=>{
  assert.ok(reflectors.includes(rim));
  assert.equal(rim.material.map,null);
  const {map,normalMap,roughnessMap,roughness}=rim.material.sunlit;
  assert.ok(map && normalMap && roughnessMap);
  assert.equal(map.colorSpace,T.SRGBColorSpace);
  assert.ok(roughness>.8);
  for(const tex of [map,normalMap,roughnessMap]){
    assert.equal(tex.image.width,map.image.width);
    assert.equal(tex.image.height,map.image.height);
    assert.ok(tex.generateMipmaps);
    assert.equal(tex.minFilter,T.LinearMipmapLinearFilter);
    assert.equal(tex.wrapS,T.RepeatWrapping);
  }
  const {width,height,data}=map.image;
  const row=width*4*(height/2);
  for(let joint=row;joint<row+width*4;joint+=width){
    assert.ok(data[joint]+50<data[joint+64]);
    assert.ok(roughnessMap.image.data[joint+1]>roughnessMap.image.data[joint+65]);
    assert.ok(normalMap.image.data[joint]<100);
  }
});

test('both pool axes use full stones and carry joints continuously over the edge',()=>{
  const {position:p,uv,normal}=rim.geometry.attributes;
  assert.equal(p.count,gardens.length*4*36);
  for(let start=0;start<p.count;start+=36){
    const bounds=new T.Box3(),top=new Map();
    let maxU=0;
    for(let i=start;i<start+36;i++){
      const point=new T.Vector3().fromBufferAttribute(p,i);
      bounds.expandByPoint(point);
      if(normal.getY(i)===1){
        top.set(point.toArray().join(),[uv.getX(i),uv.getY(i)]);
        maxU=Math.max(maxU,uv.getX(i));
      }
    }
    const size=bounds.getSize(new T.Vector3()),blocks=maxU*4;
    assert.equal(blocks,Math.round(Math.max(size.x,size.z)/1.28));
    let shared=0;
    for(let i=start;i<start+36;i++){
      if(normal.getY(i)!==0 || (size.x>size.z?normal.getX(i):normal.getZ(i)))continue;
      const edge=top.get(new T.Vector3().fromBufferAttribute(p,i).toArray().join());
      if(edge){
        assert.deepEqual([uv.getX(i),uv.getY(i)],edge);
        shared++;
      }
    }
    assert.ok(shared>=4);
  }
});
