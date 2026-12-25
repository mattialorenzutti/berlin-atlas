import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {historicSquare} from '../src/historic-square.js';
import {civicSquare} from '../src/civic-square.js';

test('both eras share the granite, with opposing bevels at staggered and wrapped joints',()=>{
  const {group,civicPaving,setMaterials}=historicSquare();
  const floor=group.children[0];
  const {map,normalMap,roughnessMap}=floor.material.sunlit;
  assert.equal(map.colorSpace,THREE.SRGBColorSpace);
  for(const detail of [normalMap,roughnessMap]){
    assert.equal(detail.colorSpace,THREE.NoColorSpace);
    assert.equal(detail.format,THREE.RGFormat);
    assert.ok(detail.repeat.equals(map.repeat));
    assert.equal(detail.wrapS,THREE.RepeatWrapping);
    assert.equal(detail.wrapT,THREE.RepeatWrapping);
    assert.ok(detail.generateMipmaps);
  }
  const {width,data}=normalMap.image;
  const index=(x,y)=>2*(x+y*width);
  for(const [x,y] of [[0,64],[256,64],[128,192]]){
    assert.ok(data[index((x+width-2)%width,y)]>170);
    assert.ok(data[index(x+1,y)]<85);
    assert.ok(roughnessMap.image.data[index(x,y)+1]>roughnessMap.image.data[index(x+64,y)+1]);
  }
  assert.ok(data[index(64,width-2)+1]>170);
  assert.ok(data[index(64,1)+1]<85);
  setMaterials(false);
  for(const mesh of [floor,civicPaving])assert.equal(mesh.material.map,null);
  setMaterials(true);
  for(const mesh of [floor,civicPaving]){
    assert.equal(mesh.material.sunlit.normalMap,normalMap);
    assert.equal(mesh.material.sunlit.roughnessMap,roughnessMap);
  }
});

test('the transverse walk keeps its five-metre joints aligned across courses',()=>{
  const {group,setMaterials}=civicSquare(true);
  const path=group.getObjectByName('Großer Platz · transverse walk');
  assert.ok(path.userData.noSunCast);
  setMaterials(true);
  const {map,normalMap}=path.material.sunlit;
  assert.equal(map.repeat.x*5,1);
  const {width,data}=normalMap.image;
  for(const y of [64,192])assert.ok(data[(width*y+1)*2]<85);
  setMaterials(false);
  assert.equal(path.material.map,null);
});
