import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {hallExterior} from '../src/hall-exterior.js';
import {trial} from '../src/paving-test.js';

test('portico trial switches lit finishes without replacing the stonework or losing year changes',()=>{
  const model=new THREE.MeshBasicMaterial({vertexColors:true});
  const hall=hallExterior(model,new THREE.BoxGeometry());
  hall.update(1942,true);
  const meshes=['Portico steps','Travertine shafts','Portico plinths'].map(name=>hall.group.getObjectByName(name));
  const ramps=hall.group.getObjectByName('Side ramps').material.sunlit;
  const base=meshes.map(m=>m.material.sunlit);
  const geometry=meshes.map(m=>m.geometry);
  const stone=new THREE.Texture(),light=new THREE.Texture();
  const apply=hall.installPortico({stone,light});
  const shader=material=>{
    const program={...THREE.ShaderLib.standard,uniforms:{}};
    material.onBeforeCompile(program);
    return program;
  };
  apply('stone','day');
  const materials=meshes.map(m=>m.material.sunlit);
  for(const material of materials){
    const program=shader(material);
    assert.equal(program.uniforms.porticoStone.value,stone);
    assert.doesNotMatch(program.fragmentShader,/texture2D\(porticoBounce/);
  }
  apply('bounce','day');
  const day=meshes.map(m=>m.material.sunlit.color.clone());
  const programs=meshes.map(({material},i)=>{
    assert.notEqual(material.sunlit.customProgramCacheKey(),materials[i].customProgramCacheKey());
    const program=shader(material.sunlit);
    assert.match(program.fragmentShader,/texture2D\(porticoBounce/);
    assert.equal(program.uniforms.porticoBounce.value,light);
    assert.equal(program.uniforms.porticoLate.value,0);
    return program;
  });
  hall.update(2026,true);
  apply('bounce','late');
  for(const [i,m] of meshes.entries()){
    assert.ok(!day[i].equals(m.material.sunlit.color));
    assert.equal(programs[i].uniforms.porticoLate.value,1);
    assert.equal(m.geometry,geometry[i]);
  }
  assert.equal(programs[1].uniforms.aged.value,1);
  assert.equal(hall.group.getObjectByName('Side ramps').material.sunlit,ramps);
  apply('base','day');
  meshes.forEach((m,i)=>assert.equal(m.material.sunlit,base[i]));
  hall.update(2026,false);
  for(const mesh of meshes)assert.equal(mesh.material,model);
});

test('portico benchmark measures the original, travertine and bounced light in sequence',()=>{
  const modes=['base','stone','bounce'];
  const next=trial(modes);
  for(let i=0;i<144;i++)assert.equal(next(20*i).mode,modes[Math.floor(i/48)]);
  assert.deepEqual(next(2880).rates,[50,50,50]);
});

test('rotating the first finish keeps measured FPS under the correct labels',()=>{
  const next=trial(['base','stone','bounce'],1);
  let time=0;
  for(const [mode,ms] of [['stone',16],['bounce',20],['base',10]]){
    for(let i=0;i<48;i++){
      assert.equal(next(time).mode,mode);
      time+=ms;
    }
  }
  assert.deepEqual(next(time),{mode:undefined,rates:[100,62.5,50]});
});
