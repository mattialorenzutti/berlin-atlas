import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {windowGeometries} from '../src/webgpu.js';

test('WebGPU shares bay vertices while keeping window origins local to each building and LOD',()=>{
  const windows=windowGeometries();
  const near=new T.BoxGeometry(),far=new T.PlaneGeometry();
  const stone=new T.MeshBasicMaterial();
  const a=new T.InstancedMesh(near,stone,2),b=new T.InstancedMesh(near,stone,2);
  for(const [mesh,side] of [[a,1],[b,-1]]){
    for(let i=0;i<2;i++){
      const m=new T.Matrix4().makeRotationY(i*.4).scale(new T.Vector3(1.2,1,1));
      mesh.setMatrixAt(i,m.setPosition((i+7)*side,i,405+side));
    }
  }
  const first=windows(a),second=windows(b);
  assert.notEqual(first,second);
  assert.equal(first.attributes.position,second.attributes.position);
  assert.equal(first.index,near.index);
  assert.equal(near.attributes.bayOrigin,undefined);
  for(const [mesh,view] of [[a,first],[b,second]]){
    const attr=view.attributes.bayOrigin;
    assert.ok(attr.data.isInstancedInterleavedBuffer);
    assert.equal(attr.data.array,mesh.instanceMatrix.array);
    for(let i=0;i<2;i++){
      const m=new T.Matrix4();
      mesh.getMatrixAt(i,m);
      assert.deepEqual(new T.Vector3().fromBufferAttribute(attr,i),new T.Vector3().setFromMatrixPosition(m));
    }
    mesh.geometry=far;
    const reduced=windows(mesh);
    assert.equal(reduced.attributes.bayOrigin,attr);
    assert.equal(reduced.attributes.position,far.attributes.position);
    assert.equal(far.attributes.bayOrigin,undefined);
    mesh.geometry=near;
    assert.equal(windows(mesh),view);
  }
});
