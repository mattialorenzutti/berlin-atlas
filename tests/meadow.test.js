import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {southApproach} from '../src/south-approach.js';

test('Tiergarten shares filtered meadow and grass detail across both eras without changing the diagram',()=>{
  const root=new T.Group(),park=southApproach(root);
  const beds=root.children[0].children.filter(m=>['grass','lawn','park'].includes(m.name));
  const plain=beds.map(m=>m.material);
  const colors=plain.map(m=>m.color.getHex());
  park.setMaterials(true);
  const lit=beds[0].material.sunlit;
  assert.ok(lit?.isMeshLambertMaterial);
  const byKind=new Map();
  for(const year of [1942,2026]){
    park.setYear(year);
    const types=new Set();
    for(const [i,mesh] of beds.entries()){
      if(!mesh.visible)continue;
      types.add(mesh.name);
      const {material,geometry}=mesh;
      assert.equal(material.color.getHex(),colors[i]);
      assert.equal(material.map,null);
      assert.equal(material.sunlit.map,lit.map);
      assert.equal(material.sunlit.normalMap,lit.normalMap);
      if(!byKind.has(mesh.name))byKind.set(mesh.name,material);
      assert.ok(material===byKind.get(mesh.name));
      const {position,uv}=geometry.attributes;
      for(let j=0;j<position.count;j++){
        assert.equal(uv.getX(j),position.getX(j));
        assert.equal(uv.getY(j),-position.getZ(j));
      }
    }
    assert.deepEqual(types,new Set(year===1942?['park','grass']:['park','grass','lawn']));
  }
  const {map,normalMap}=lit;
  assert.equal(map.colorSpace,T.SRGBColorSpace);
  assert.equal(normalMap.colorSpace,T.NoColorSpace);
  for(const [tex,period] of [[map,128],[normalMap,8]]){
    assert.ok(tex.image.width<=256 && tex.image.height<=256);
    assert.deepEqual(tex.repeat.toArray(),[1/period,1/period]);
    assert.equal(tex.wrapS,T.RepeatWrapping);
    assert.equal(tex.wrapT,T.RepeatWrapping);
    assert.ok(tex.generateMipmaps);
    assert.equal(tex.minFilter,T.LinearMipmapLinearFilter);
  }
  park.setMaterials(false);
  beds.forEach((mesh,i)=>assert.equal(mesh.material,plain[i]));
});

test('moisture and warmth survive filtering while grass slopes stay upright',async()=>{
  const {meadowMap,meadowFinish}=await import('../src/meadow.js');
  const {map,normalMap}=meadowFinish(0x708650).sunlit;
  assert.equal(map,meadowMap());
  const {width,data}=map.image,patches=[];
  for(let y=0;y<width;y+=16)for(let x=0;x<width;x+=16){
    let warmth=0;
    for(let j=y;j<y+16;j++)for(let i=x;i<x+16;i++){
      const k=(j*width+i)*4;
      warmth+=data[k]-data[k+2];
    }
    patches.push(warmth/256);
  }
  assert.ok(Math.max(...patches)-Math.min(...patches)>25);
  const slopes=normalMap.image.data;
  let min=255,max=0;
  for(let k=0;k<slopes.length;k+=4){
    min=Math.min(min,slopes[k]);
    max=Math.max(max,slopes[k]);
    assert.ok(slopes[k+2]>190);
  }
  assert.ok(min<95 && max>160);
});
