import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,MeshBasicMaterial,Vector3} from 'three';
import {southWings} from '../src/court-roofs.js';
import {addGermaniaFacades} from '../src/germania-facades.js';
import {gardenWings,palaceBlocks,palaceWindows} from '../src/palace.js';

test('secondary bays stay clear of adjoining wings and keep their window rhythm at distance',()=>{
  const update=addGermaniaFacades(new Group(),new MeshBasicMaterial());
  const spans=[...southWings,...gardenWings,...palaceBlocks];
  const meshes=update.group.children.filter(mesh=>mesh.name==='Southern courts and palace garden wings');
  assert.ok(meshes.length>0);
  update.setFinishes(2026,true);
  const matrix=new Matrix4(),point=new Vector3();
  const camera={position:new Vector3()};
  const windowPositions=geometry=>{
    const {position,pane}=geometry.attributes;
    const positions=[];
    for(let i=0;i<position.count;i++){
      if(pane.getX(i))positions.push([position.getX(i),position.getY(i),position.getZ(i)]);
    }
    return positions;
  };
  for(const mesh of meshes){
    camera.position.copy(mesh.boundingSphere.center).applyMatrix4(update.group.matrixWorld);
    update(camera);
    const detailed=mesh.geometry;
    assert.ok(detailed.getAttribute('finishId'));
    assert.equal(mesh.material.uniforms.modern.value,1);
    const {position}=detailed.attributes;
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      for(let j=0;j<position.count;j++){
        point.fromBufferAttribute(position,j).applyMatrix4(matrix);
        assert.ok(!spans.some(({x,z,w,d,h})=>point.y<h-.001 &&
          Math.abs(point.x-x)<w/2-.001 && Math.abs(point.z-z)<d/2-.001),
        `bay vertex inside an adjoining mass at ${point.toArray()}`);
      }
    }
    camera.position.copy(mesh.boundingSphere.center).add(new Vector3(0,mesh.boundingSphere.radius+350,0))
      .applyMatrix4(update.group.matrixWorld);
    update(camera);
    assert.notEqual(mesh.geometry,detailed);
    assert.deepEqual(windowPositions(mesh.geometry),windowPositions(detailed));
  }
});

test('palace garden and court glazing fits onto the existing window backing',()=>{
  const backing=[],finishes=[];
  palaceWindows((...box)=>backing.push(box));
  palaceWindows((...box)=>finishes.push(box),true);
  const glass=finishes.filter(([, , , , , ,finish])=>finish===1);
  assert.ok(glass.length>100);
  for(const [x,y,z,w,h,d] of glass){
    assert.ok(backing.some(([bx,by,bz,bw,bh,bd,tone])=>y===by && h<bh && tone===.18 &&
      (x===bx && w<bw && Math.abs(z-bz)+d/2<bd/2+.045 ||
        z===bz && d<bd && Math.abs(x-bx)+w/2<bw/2+.045)));
  }
  assert.equal(finishes.filter(([, , , , , ,finish])=>finish===2).length,2*glass.length);
});

test('arcade glazing and finishes survive the pavilion detail transition',()=>{
  const model=new MeshBasicMaterial();
  const update=addGermaniaFacades(new Group(),model);
  const batches=update.group.children.filter(mesh=>mesh.name==='Square-facing arcades');
  assert.ok(batches.length>0);
  update.setFinishes(2026,true);
  const camera={position:new Vector3()};
  const panes=({attributes:{position,pane}})=>{
    const points=[];
    for(let i=0;i<position.count;i++){
      if(pane.getX(i))points.push([position.getX(i),position.getY(i),position.getZ(i)]);
    }
    return points;
  };
  for(const mesh of batches){
    camera.position.copy(mesh.boundingSphere.center).applyMatrix4(update.group.matrixWorld);
    update(camera);
    const detailed=mesh.geometry,finish=mesh.material;
    assert.ok(panes(detailed).length>0);
    camera.position.copy(mesh.boundingSphere.center).add(new Vector3(0,0,mesh.boundingSphere.radius+300))
      .applyMatrix4(update.group.matrixWorld);
    update(camera);
    assert.notEqual(mesh.geometry,detailed);
    assert.deepEqual(panes(mesh.geometry),panes(detailed));
    assert.equal(mesh.material,finish);
    update.setFinishes(2026,false);
    update(camera);
    assert.equal(mesh.material,model);
    update.setFinishes(2026,true);
  }
});
