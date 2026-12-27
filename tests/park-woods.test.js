import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {parkWoods,woodBarriers} from '../src/park-woods.js';
import {parkTrees,trees2026,surfaceHeight} from '../src/tiergarten-plan.js';
import {canopyOptions} from '../src/grove.js';

test('shrubs use layered leaf cutouts at both distances and reuse the tree textures',()=>{
  const parent=new THREE.Group();
  parkWoods(parent);
  const [root]=parent.children;
  for(const near of [true,false]){
    const shrub=root.getObjectByName('Tiergarten · shrub thickets · '+(near?'near':'far'));
    const {geometry,material}=shrub;
    const tree=root.getObjectByName('Oak crown 0');
    assert.ok(material.map && material.map===(near?tree.material.map:canopyOptions().map));
    assert.ok(material.alphaTest>0 && !material.transparent);
    assert.equal(material.sunlit.map,material.map);
    assert.equal(material.sunlit.side,THREE.DoubleSide);
    const {data,width}=material.map.image;
    assert.ok(data[4*(width*width/2+width/2)+3]/255>=material.alphaTest);
    assert.ok(geometry.attributes.uv.count===geometry.attributes.position.count);
    assert.ok((geometry.index??geometry.attributes.position).count/3<=(near?880:140));
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
  }
});

test('both woodland editions keep additional trunks off paths and away from existing trees',()=>{
  const historic=woodBarriers(false),modern=woodBarriers(true);
  assert.ok(historic.length>=4 && modern.length>=4);
  for(const [isModern,trees,existing] of [[false,historic,parkTrees],[true,modern,trees2026]]){
    for(const [i,{x,z,w,d}] of trees.entries()){
      assert.ok(Math.abs(x)>=80 && Math.abs(x)<=275 && z>=640 && z<=1060);
      assert.ok(w>0 && d>0);
      assert.ok(existing.every(([u,v])=>Math.hypot(x-u,z-v)>=9));
      assert.ok(trees.slice(0,i).every(p=>Math.hypot(x-p.x,z-p.z)>=9));
      assert.ok(surfaceHeight(x,z,isModern)<=.1);
      for(let a=0;a<12;a++){
        const angle=a*Math.PI/6;
        assert.ok(surfaceHeight(x+5.5*Math.cos(angle),z+5.5*Math.sin(angle),isModern)<=.1);
      }
    }
  }
  assert.ok(!modern.some(p=>historic.some(q=>p.x===q.x && p.z===q.z)));
});

test('woodland changes its rendered trunks and culls understory with distance',()=>{
  const parent=new THREE.Group(),update=parkWoods(parent);
  const [root]=parent.children,[canopy,...understory]=root.children;
  const eye=new THREE.Vector3(),matrix=new THREE.Matrix4(),position=new THREE.Vector3();
  for(const modern of [false,true,false]){
    const barriers=woodBarriers(modern);
    eye.set(barriers[0].x,2,barriers[0].z);
    assert.ok(update(eye,modern,0,true));
    assert.ok(root.visible);
    assert.ok(understory.some(mesh=>mesh.count>0 && mesh.name.endsWith('near')));
    const rendered=[];
    for(const mesh of canopy.children){
      if(!mesh.name.includes('trunk'))continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        rendered.push(position.setFromMatrixPosition(matrix).clone());
      }
    }
    assert.equal(rendered.length,barriers.length);
    assert.ok(barriers.every(({x,z})=>rendered.some(p=>Math.hypot(x-p.x,z-p.z)<.001)));
    for(const mesh of understory)for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      position.setFromMatrixPosition(matrix);
      assert.ok(surfaceHeight(position.x,position.z,modern)<=.1);
    }
  }
  assert.equal(update(eye.set(0,800,800),false,0,true),false);
  assert.ok(understory.every(mesh=>!mesh.visible && mesh.count===0));
  assert.equal(update(eye,false,0,false),false);
  assert.equal(root.visible,false);
});
