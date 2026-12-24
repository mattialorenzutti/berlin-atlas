import * as THREE from 'three';
import {groveLevel} from '../src/grove.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {civicSquare,groves,lawns} from '../src/civic-square.js';
import {square} from '../src/square.js';
import {river} from '../src/north-plan.js';
import {pointOnAxis} from '../src/alignment.js';

test('civic gardens preserve the two pedestrian axes and avoid the covered Spree',()=>{
  const area=lawns.reduce((sum,points)=>sum+points.reduce((s,[x,z],i)=>{
    const [a,b]=points[(i+1)%points.length];
    assert.ok(Math.abs(x-square.x)<square.w/2 && Math.abs(z-square.z)<square.d/2);
    assert.ok(Math.abs(x)>=19 && Math.abs(z-281)>=15);
    return s+(x*b-z*a)/2;
  },0),0);
  assert.equal(area,38306);
  assert.equal(groves.length,80);
  const [[x1,z1],[x2,z2]]=river.slice(1,-1);
  for(const [x,z] of groves){
    assert.ok(lawns.some(points=>points.every(([a,b],i)=>{
      const [c,d]=points[(i+1)%points.length];
      return (c-a)*(z-b)-(d-b)*(x-a)>0;
    })),[x,z].join(','));
    const p=pointOnAxis(z,x);
    assert.ok(p.z-(z1+(p.x-x1)*(z2-z1)/(x2-x1))>30);
  }
});

test('the 2026 layer starts hidden, with separate trees and finite instance transforms',()=>{
  const {group,trees}=civicSquare();
  assert.equal(group.visible,false);
  assert.equal(trees.parent,group);
  group.traverse(o=>{
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite));
  });
});


test('garden trees change detail without moving, duplicating or leaving the 2026 layer',()=>{
  const {group,trees,updateTrees,setMaterials}=civicSquare();
  const camera=new THREE.PerspectiveCamera();
  assert.equal(updateTrees(camera),false);
  group.visible=true;
  assert.deepEqual([79.9,80,299.9,300].map(groveLevel),[0,1,1,2]);
  const expected=groves.map(([x,z])=>[x,z].join()).sort();
  function visible(){
    const occupied=[];
    const matrix=new THREE.Matrix4();
    trees.traverseVisible(m=>{
      if(!m.name.includes('crown'))return;
      assert.ok(m.boundingSphere.radius>0);
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);
        const [x,y,z]=matrix.elements.slice(12,15);
        assert.ok(Math.abs(y-.55)<1e-6);
        const level=groveLevel(Math.hypot(x-camera.position.x,z-camera.position.z,6-camera.position.y));
        assert.ok(m.name.endsWith(' '+level));
        occupied.push([x,z].join());
      }
    });
    return occupied.sort();
  }
  for(const [x,y,z,near] of [[-177,3,250,true],[0,140,270,false],[0,850,310,false],[145,6,257,true]]){
    camera.position.set(x,y,z);
    assert.equal(updateTrees(camera),near);
    assert.deepEqual(visible(),expected);
  }
  const trunk=trees.getObjectByName('Plane trunk 0');
  setMaterials(false);
  assert.equal(trunk.material.map,null);
  setMaterials(true);
  assert.ok(trunk.material.sunlit.normalMap);
  trees.visible=false;
  assert.equal(updateTrees(camera),false);
  assert.deepEqual(visible(),[]);
});

test('leaf cutouts have holes and the remote crown has a lower geometry budget',()=>{
  const {trees}=civicSquare();
  const canopy=i=>trees.getObjectByName('Oak crown '+i);
  const {material}=canopy(0);
  assert.ok(material.sunlit.alphaTest>0);
  const values=material.map.image.data.filter((_,i)=>i%4===3);
  assert.ok(values.includes(255) && values.includes(0));
  const faces=[0,1,2].map(i=>{
    const g=canopy(i).geometry;
    return (g.index ?? g.attributes.position).count/3;
  });
  assert.ok(faces[0]>faces[1] && faces[1]>faces[2]);
});
