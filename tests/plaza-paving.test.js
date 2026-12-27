import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {historicSquare} from '../src/historic-square.js';
import {civicSquare} from '../src/civic-square.js';
import {plazaPaving} from '../src/plaza-paving.js';
import {ambientOcclusion} from '../src/occlusion.js';
import {trial} from '../src/paving-test.js';

test('paving shares a filtered stone variation field and reuses the packed occlusion sample',()=>{
  const source=new THREE.MeshBasicMaterial();
  const apply=plazaPaving([source],new THREE.Texture(),new THREE.Texture(),new THREE.Texture());
  const ao=ambientOcclusion();
  let field;
  for(const mode of ['pbr','parallax']){
    apply(mode,2);
    const lit=source.sunlit;
    ao.prepare(lit);
    const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    lit.onBeforeCompile(shader);
    const map=shader.uniforms.stoneVariation.value;
    assert.equal(map,field??=map);
    assert.ok(map.generateMipmaps && map.wrapS===THREE.RepeatWrapping && map.wrapT===map.wrapS);
    assert.equal(map.colorSpace,THREE.NoColorSpace);
    assert.match(shader.fragmentShader,/properties.r - 1.0/);
    assert.doesNotMatch(shader.fragmentShader,/texture2D\( aoMap/);
    assert.match(shader.fragmentShader,/atlasVisibility\(-vViewPosition/);
  }
  // Coarse mips should keep broad wear while fine joints blend away.
  const {data,width}=field.image;
  const means=[];
  for(let y=0;y<width;y+=16)for(let x=0;x<width;x+=16){
    let sum=0;
    for(let j=y;j<y+16;j++)for(let i=x;i<x+16;i++)sum+=data[(j*width+i)*4+2];
    means.push(sum/256);
  }
  assert.ok(Math.max(...means)-Math.min(...means)>80);
});

test('the scan covers both square floors and the crossing without overlay geometry',()=>{
  const historic=historicSquare(),civic=civicSquare(true);
  const floors=[historic.group.children[0],historic.civicPaving,civic.group.getObjectByName('Großer Platz · transverse walk')];
  const sources=[...historic.pavingMaterials,civic.crossingMaterial];
  const base=sources.map(s=>s.sunlit);
  const geometry=floors.map(m=>m.geometry);
  const maps=[new THREE.Texture(),new THREE.Texture(),new THREE.Texture()];
  const apply=plazaPaving(sources,...maps);
  const set=enabled=>{historic.setMaterials(enabled);civic.setMaterials(enabled)};
  set(true);
  for(const mode of ['pbr','parallax']){
    apply(mode,2.2);
    for(const [i,mesh] of floors.entries()){
      const m=mesh.material.sunlit;
      assert.equal(m.userData.granite,mode);
      assert.equal(mesh.geometry,geometry[i]);
      assert.equal(m.map,maps[0]);
      assert.equal(m.normalMap,maps[1]);
      assert.equal(m.aoMap,maps[2]);
      assert.equal(m.roughnessMap,maps[2]);
      assert.equal(m.vertexColors,sources[i].vertexColors);
      assert.ok(m.color.equals(sources[i].color));
      assert.equal(m.polygonOffset,sources[i].polygonOffset);
      assert.equal(m.map.colorSpace,THREE.SRGBColorSpace);
      assert.equal(m.normalMap.colorSpace,THREE.NoColorSpace);
      assert.equal(m.roughnessMap.colorSpace,THREE.NoColorSpace);
      assert.equal(m.map.repeat.x*5,1);
    }
  }
  set(false);
  for(const mesh of floors)assert.equal(mesh.material.map,null);
  set(true);
  for(const mesh of floors)assert.equal(mesh.material.sunlit.map,maps[0]);
  apply('base',2.2);
  for(const [i,mesh] of floors.entries())assert.equal(mesh.material.sunlit,base[i]);
});

test('parallax fades with camera distance and aerial views reuse the plain PBR program',()=>{
  const source=new THREE.MeshBasicMaterial();
  const apply=plazaPaving([source],new THREE.Texture(),new THREE.Texture(),new THREE.Texture());
  apply('pbr',2);
  const pbr=source.sunlit;
  apply('parallax',2);
  const near=source.sunlit;
  assert.notEqual(near.customProgramCacheKey(),pbr.customProgramCacheKey());
  function fragment(material){
    const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
    material.onBeforeCompile(shader);
    return shader.fragmentShader;
  }
  assert.match(fragment(near),/smoothstep\(6.0,12.0,distanceM\)/);
  assert.match(fragment(near),/if\(distanceM<12.0\)[^]*textureLod/);
  assert.doesNotMatch(fragment(pbr),/textureLod/);
  for(const y of [12.54,70,1500]){
    apply('parallax',y);
    assert.equal(source.sunlit,pbr);
  }
  apply('parallax',2);
  assert.equal(source.sunlit,near);
});

test('each finish gets eight warm-up frames then forty measured intervals',()=>{
  const next=trial();
  let t=0;
  for(const [mode,ms] of [['base',10],['pbr',16],['parallax',20]]){
    for(let i=0;i<48;i++){
      assert.equal(next(t).mode,mode);
      t+=i<8?100:ms;
    }
  }
  assert.deepEqual(next(t),{mode:undefined,rates:[100,62.5,50]});
});
