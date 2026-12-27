import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {roadFinish} from '../src/street.js';
import {relief} from '../src/plaza-light.js';
import {southApproach} from '../src/south-approach.js';
import {linearPark} from '../src/prachtallee.js';

test('matte paving skips the roughness texture and retains the original relief',()=>{
  const map=new T.DataTexture(new Uint8Array([220,220,220,255,96,96,96,255,179,179,179,255]),3,1);
  const full=relief(map,.04);
  const matte=relief(map,.04,{roughness:false});
  assert.equal(matte.roughnessMap,undefined);
  assert.deepEqual(matte.normalMap.image.data,full.normalMap.image.data);
  assert.equal(full.roughnessMap.image.data[7],255);
});

function checkDetail(material,metres){
  assert.equal(material.map.colorSpace,T.SRGBColorSpace);
  assert.equal(material.normalMap.colorSpace,T.NoColorSpace);
  for(const map of [material.map,material.normalMap,material.roughnessMap].filter(Boolean)){
    assert.deepEqual(map.repeat.toArray(),[1/metres,1/metres]);
    assert.equal(map.wrapS,T.RepeatWrapping);
    assert.equal(map.wrapT,T.RepeatWrapping);
    assert.equal(map.minFilter,T.LinearMipmapLinearFilter);
    assert.ok(map.generateMipmaps && map.anisotropy>=2);
  }
}

test('asphalt keeps its flat colour and a single dry aggregate finish',()=>{
  const basic=roadFinish(),lit=basic.sunlit;
  assert.ok(basic.isMeshBasicMaterial);
  assert.equal(basic.color.getHex(),0x808084);
  assert.ok(lit?.isMeshStandardMaterial);
  assert.equal(roadFinish().sunlit,lit);
  assert.equal(lit.userData.asphalt,true);
  assert.equal(lit.map,basic.map);
  assert.equal(lit.metalness,0);
  assert.ok(lit.color.r<basic.color.r);
  checkDetail(lit,16);
  assert.equal(lit.roughnessMap.colorSpace,T.NoColorSpace);
  const roughness=lit.roughnessMap.image.data;
  let low=1,high=0;
  for(let i=1;i<roughness.length;i+=4){
    const value=roughness[i]*lit.roughness/255;
    low=Math.min(low,value);
    high=Math.max(high,value);
  }
  assert.ok(low>.65 && high-low>.1 && high<=1);
});

test('walks share metre-aligned staggered paving across eras, leaving gravel unchanged',()=>{
  const root=new T.Group(),approach=southApproach(root);
  const stone=root.getObjectByName('stone'),plain=stone.material;
  approach.setMaterials(true);
  const lit=stone.material.sunlit;
  assert.ok(lit?.isMeshLambertMaterial);
  checkDetail(lit,4);
  assert.equal(lit.map,root.getObjectByName('apron').material.sunlit.map);
  assert.equal(root.getObjectByName('path').material.sunlit,undefined);
  const {position,uv}=stone.geometry.attributes;
  for(let i=0;i<position.count;i++){
    assert.equal(uv.getX(i),position.getX(i));
    assert.equal(uv.getY(i),-position.getZ(i));
  }
  const {data,width}=lit.map.image;
  const tone=(u,v)=>data[4*(Math.floor(width*v)*width+Math.floor(width*u))];
  assert.ok(tone(.25,.0625)<tone(.125,.0625));
  assert.ok(tone(.25,.1875)>tone(.125,.1875));
  approach.setYear(2026);
  approach.setMaterials(false);
  assert.equal(stone.material,plain);
  approach.setMaterials(true);
  assert.equal(stone.material.sunlit,lit);

  const avenue=new T.Group();
  linearPark(avenue,[]);
  const promenade=avenue.getObjectByName('2026 · pedestrian promenade').material;
  assert.equal(promenade.sunlit.normalMap,lit.normalMap);
  assert.equal(promenade.sunlit.map,lit.map);
  assert.deepEqual(promenade.map.repeat.toArray(),[.18,.18]);
  assert.deepEqual(stone.material.map.repeat.toArray(),[.25,-.25]);
  assert.equal(avenue.getObjectByName('2026 · carriageways').material,roadFinish());
});
