import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {furnitureBarriers,furnitureFloor,parkFurniture,restView} from '../src/park-furniture.js';
import {parkTrees,surfaceHeight} from '../src/tiergarten-plan.js';

test('park benches and racks clear the diagonal walks and existing trees',()=>{
  const historic=furnitureBarriers(false),modern=furnitureBarriers(true);
  assert.ok(historic.length>0 && modern.length>historic.length);
  for(const [edition,barriers] of [[false,historic],[true,modern]]){
    for(const {x,z,w,d} of barriers){
      assert.ok(furnitureFloor(x,z,edition)>0);
      assert.ok(parkTrees.every(([u,v])=>Math.hypot(x-u,z-v)>4));
      for(const side of [-1,1])for(const end of [-1,1]){
        assert.ok(surfaceHeight(x+side*w/2,z+end*d/2,edition)<.1);
      }
    }
  }
});

test('walking heights match the rendered apron and furniture follows edition and light',()=>{
  const root=new T.Group();
  const set=parkFurniture(root);
  const [historic,modern]=root.children;
  assert.equal(historic.visible,true);
  assert.equal(modern.visible,false);
  set(true,'night');
  assert.equal(historic.visible,false);
  assert.equal(modern.visible,true);
  const pool=modern.getObjectByName('Pavement light');
  assert.equal(pool.parent.visible,true);
  assert.equal(pool.material.opacity,1);
  set(true,'late');
  assert.equal(pool.material.opacity,.25);
  set(true,'day');
  assert.equal(pool.parent.visible,false);

  const [, , , x, , z]=restView;
  root.updateMatrixWorld(true);
  const ray=new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0));
  const [hit]=ray.intersectObject(modern.children[0]);
  assert.ok(hit);
  assert.ok(Math.abs(hit.point.y-furnitureFloor(x,z,true))<.0001);
  assert.equal(furnitureFloor(0,800,true),null);
});
