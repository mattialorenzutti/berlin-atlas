import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {grassTufts} from '../src/turf.js';

for(const compact of [true,false]){
  test('grass detail fades across metre boundaries on '+(compact?'mobile':'desktop'),()=>{
    const parent=new THREE.Group();
    const blades=grassTufts(parent,[[[-50,-50],[50,-50],[50,50],[-50,50]]],[],compact);
    const mesh=parent.children[0],matrix=new THREE.Matrix4();
    const limits=mesh.geometry.attributes.bladeRange;
    function visibleAt(x){
      blades.update(new THREE.Vector3(x,1.7,0));
      assert.ok(mesh.count>0 && mesh.count<=limits.count);
      const visible=new Map();
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,matrix);
        const [u,y,v]=matrix.elements.slice(12,15);
        const cutoff=limits.getX(i);
        // Evaluate both sets of instances at the exact same cell boundary.
        if(Math.hypot(1-u,1.7-y,v)<cutoff)visible.set(u+','+v,cutoff);
      }
      return visible;
    }
    const left=visibleAt(.9999),right=visibleAt(1.0001);
    assert.deepEqual(left,right);
    const ranges=new Set(left.values());
    assert.ok(ranges.size>=20);
    assert.ok(Math.max(...ranges)>(compact?15:26));
    blades.update(new THREE.Vector3(1,35,0));
    assert.equal(mesh.visible,false);
  });
}
