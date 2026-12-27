import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {pointOnAxis} from '../src/alignment.js';
import {riverGardens,riverSites} from '../src/river-gardens.js';
import {buildNorth} from '../src/north.js';
import {floorAt,starts,walkerCollision} from '../src/walking.js';

const sites=riverSites.map(({x,z,base,east})=>({...pointOnAxis(z,x),base,east}));
const routes=[[-434,64,103],[362,134,166]];

test('Spree paving, planting pits and walking heights share the same surfaces',()=>{
  const group=new T.Group();
  const terrace=riverGardens(group);
  const [grass,walk]=group.children;
  assert.equal(group.children.length,2);
  const ray=new T.Raycaster();
  function check({x,z},surface,y){
    ray.ray.origin.set(x,1,z);
    ray.ray.direction.set(0,-1,0);
    const hit=ray.intersectObjects(group.children)[0];
    assert.ok(hit && hit.object===surface,[x,z].join());
    assert.ok(Math.abs(hit.point.y-y)<.001);
    for(const modern of [true,false])
      assert.ok(Math.abs(hit.point.y-floorAt(x,z,true,modern))<.001);
  }
  for(const site of sites){
    check(site,grass,site.base);
    for(let i=0;i<8;i++){
      const t=i*Math.PI/4;
      check({x:site.x+.6*Math.cos(t),z:site.z+.6*Math.sin(t)},grass,site.base);
    }
  }
  // The stone resumes on both sides of the pits across the walk.
  for(const [u,v] of [[-539,-99.5],[342,-52.25]]){
    for(const side of [-1,1])check(pointOnAxis(v+1.25*side,u),walk,.19);
  }
  for(const [u,start,end] of routes){
    for(let v=start;v<=end;v+=.25)check(pointOnAxis(v,u),walk,.19);
  }
  // The parliamentary path overlaps the lower floor of the east passage.
  check(pointOnAxis(-79,245),walk,.19);
  const plain=group.children.map(mesh=>mesh.material);
  for(const enabled of [true,false,true]){
    terrace.setMaterials(enabled);
    for(const [i,mesh] of group.children.entries()){
      assert.ok(mesh.userData.noSunCast);
      assert.equal(mesh.geometry.groups.length,0);
      if(enabled)assert.ok(mesh.material.sunlit.normalMap && mesh.material.sunlit.map);
      else assert.equal(mesh.material,plain[i]);
    }
  }
});

test('both banks block only visible trunks and keep the walks clear in both editions',()=>{
  assert.equal(sites.length,76);
  assert.equal(new Set(sites.map(p=>[p.x,p.z].join())).size,76);
  const east=sites.filter(p=>p.east);
  assert.equal(east.length,13);
  east.forEach(({x,z},i)=>assert.deepEqual({x,z},pointOnAxis(-71+18.75*i,342)));
  for(const modern of [true,false]){
    const blocked=walkerCollision({germania:true,modern,trees:true});
    const hidden=walkerCollision({germania:true,modern,trees:false});
    const start=starts(true,modern).find(p=>p.view==='spree-walk');
    assert.deepEqual({x:start.x,z:start.z},pointOnAxis(103,-434));
    assert.ok(!blocked(start.x,start.z));
    for(const {x,z} of sites){
      assert.ok(blocked(x,z));
      assert.ok(!hidden(x,z));
    }
    for(const [u,start,end] of routes)for(let v=start;v<=end;v+=.25){
      const p=pointOnAxis(v,u);
      assert.ok(!blocked(p.x,p.z));
    }
  }
});

test('ten Spree rows retain their positions and colours through zoom and edition changes',()=>{
  const project=new T.Group(),camera=new T.PerspectiveCamera();
  const north=buildNorth(project,new T.MeshBasicMaterial({vertexColors:true}));
  const east=project.getObjectByName('Spree · east row'),west=project.getObjectByName('Spree · west rows');
  assert.equal(east.children.length,18);
  assert.equal(west.children.length,24);
  function sample(y,modern,bank){
    const p=bank===east ? pointOnAxis(41.5,362) : pointOnAxis(28,-434);
    camera.position.set(p.x,y,p.z);
    north.update(camera,modern,'day',2);
    const samples=[];
    for(const mesh of bank.children){
      assert.ok(mesh.isInstancedMesh);
      if(!mesh.visible || !mesh.name.includes('crown'))continue;
      const trunk=bank.getObjectByName(mesh.name.replace('crown','trunk'));
      assert.ok(trunk.visible);
      assert.equal(mesh.count,trunk.count);
      for(let i=0;i<mesh.count;i++){
        const crown=new T.Matrix4(),base=new T.Matrix4(),color=new T.Color();
        mesh.getMatrixAt(i,crown);
        trunk.getMatrixAt(i,base);
        mesh.getColorAt(i,color);
        assert.deepEqual(crown,base);
        const index=sites.findIndex(({x,z,base:y,east:onEast})=>onEast===(bank===east) &&
          Math.hypot(x-base.elements[12],y-base.elements[13],z-base.elements[14])<.001);
        assert.ok(index>=0 && !samples[index]);
        samples[index]={matrix:crown.elements,tint:color.getHex(),kind:mesh.name.split(' ')[0]};
      }
    }
    return samples.filter(Boolean);
  }
  for(const bank of [east,west]){
    const first=sample(2,false,bank),current=sample(2,true,bank);
    assert.equal(first.length,bank===east?13:63);
    assert.equal(current.length,first.length);
    assert.ok(new Set(first.map(t=>t.tint)).size>8);
    assert.ok(new Set(first.map(t=>t.matrix[5])).size>8);
    assert.equal(bank.getObjectByName('Lime crown 0').material.userData.foliage.value,2);
    assert.ok(first.every(tree=>tree.kind==='Lime'));
    const kinds=current.map(t=>t.kind);
    if(bank===east)assert.deepEqual(kinds,[...Array(4).fill('Ash'),...Array(9).fill('Oak')]);
    else assert.deepEqual(kinds,[
      ...Array(10).fill('Oak'),...Array(12).fill('HorseChestnut'),...Array(13).fill('Plane'),
      ...Array(17).fill('Oak'),...Array(6).fill('Plane'),...Array(5).fill('HorseChestnut')
    ]);
    for(const h of [110,650,2]){
      assert.deepEqual(sample(h,true,bank),current);
      assert.deepEqual(sample(h,false,bank),first);
    }
    const trunk=bank.getObjectByName('Lime trunk 0'),bark=trunk.material;
    assert.ok(bark.map && bark.sunlit.normalMap);
    north.setMaterials(false);
    assert.equal(trunk.material.map,null);
    north.setMaterials(true);
    assert.equal(trunk.material,bark);
    north.trees.visible=false;
    north.update(camera);
    assert.ok(!east.visible && !west.visible);
    north.trees.visible=true;
    assert.deepEqual(sample(2,false,bank),first);
    assert.ok(east.visible && west.visible);
  }
});
