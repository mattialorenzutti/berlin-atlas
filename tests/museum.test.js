import {pointOnAxis} from '../src/alignment.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {atriumLevel,museumEntrance,museumPoint,museumFloor,museumBlocked} from '../src/museum.js';
import {historicSquare} from '../src/historic-square.js';
import {advance,walkerCollision,museumPose,museumLiftDestination,museumLiftAt,floorAt} from '../src/walking.js';

test('the central passage stays clear across the pavilion',()=>{
  const blocked=walkerCollision({germania:true,modern:true});
  for(let z=13;z<=103;z++)for(let x=-8;x<=8;x++){
    assert.equal(museumBlocked(x,z),false);
    assert.equal(museumFloor(x,z),null);
    const q=pointOnAxis(z,x);
    assert.equal(blocked(q.x,q.z),false);
  }
});

for(const side of [-1,1])test('stairs and lift stay on the same side of the oculus, side '+side,()=>{
  const pose=(r,s)=>museumPose('',r,s,0,0,side);
  const blocked=walkerCollision({germania:true,modern:true});
  const p=pose(15.8,70);
  for(const direction of [-1,1]){
    for(let i=0;i<125;i++){
      const station=(direction<0?70:50)+direction*i*.16;
      p.yaw=pose(15.8,station+direction*.08).yaw;
      assert.ok(advance(p,0,-direction,.05,false,blocked,true,true));
      const goal=pose(15.8,station+direction*.16);
      assert.ok(Math.hypot(p.x-goal.x,p.z-goal.z)<.001);
    }
    assert.equal(floorAt(p.x,p.z,true,true),direction<0?atriumLevel:.54);
    assert.equal(floorAt(p.x,p.z,true,false),.54);
    assert.equal(floorAt(p.x,p.z,true,true,false),.54);
  }
  for(const [station,stop] of [[59.7,'surface'],[53.3,'atrium']]){
    const q=pose(20.3,station);
    assert.equal(museumLiftAt(q.x,q.z),stop);
    assert.equal(blocked(q.x,q.z),false);
    const other=museumLiftDestination(q.x,q.z);
    const target=pose(20.3,stop==='surface'?53.3:59.7);
    assert.equal(other.x,target.x);
    assert.equal(other.z,target.z);
  }
});

test('pavilion cuts only the civic apron and has a continuous floor below it',()=>{
  const {civicPaving,setGardens,group}=historicSquare();
  const name='Großer Platz · continuous forecourt paving';
  const civic=civicPaving.getObjectByName(name),historic=group.getObjectByName(name);
  const pair=museumEntrance(new T.Group());
  pair.updateMatrixWorld();
  const stairs=pair.getObjectsByProperty('name','Museum · limestone');
  assert.equal(stairs.length,2);
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  setGardens(true);
  for(const side of [-1,1])for(const r of [13.6,15.8,18])for(let i=0;i<220;i++){
    const {x,z}=museumPoint(r,46.97+i*.1);
    ray.ray.origin.set(side*x,6,z);
    assert.equal(ray.intersectObject(civic).length,0);
    assert.ok(ray.intersectObject(historic).length);
    const hit=ray.intersectObjects(stairs)[0];
    assert.ok(hit && Math.abs(hit.point.y-museumFloor(side*x,z))<.001,'station '+(46.97+i*.1));
  }
  setGardens(false);
  assert.equal(civic.geometry,historic.geometry);
});
