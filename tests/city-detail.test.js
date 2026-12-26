import assert from 'node:assert/strict';
import test from 'node:test';
import {Frustum,Matrix4,PerspectiveCamera,Vector3,WebGPUCoordinateSystem} from 'three';
import {cityDetailPool,mobileDetailTiles} from '../src/city-detail.js';
import {location} from '../src/stream.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('mobile detail follows the close camera and scales down during motion',()=>{
  const tiles=[];
  for(let x=387;x<=395;x++){
    for(let y=5816;y<=5824;y++)tiles.push(location(x,y,1));
  }
  for(const aspect of [.56,1.8]){
    const camera=new PerspectiveCamera(55,aspect,1,5500);
    camera.coordinateSystem=WebGPUCoordinateSystem;
    camera.updateProjectionMatrix();
    const frustum=new Frustum(),projection=new Matrix4();
    for(const focus of [tiles[30],tiles[44]]){
      camera.position.copy(focus.center).add(new Vector3(0,3100,1));
      camera.lookAt(focus.center);
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
        camera.coordinateSystem);
      const select=(distance,moving,quality)=>mobileDetailTiles(tiles,frustum,camera.position,focus.center,distance,moving,quality);
      const idle=select(3100,false,1);
      assert.equal(idle[0],focus);
      assert.ok(idle.length>2 && idle.length<=6);
      assert.ok(idle.every(tile=>frustum.intersectsBox(tile.box)));
      assert.deepEqual(select(3100,true,1),idle.slice(0,2));
      assert.deepEqual(select(3100,true,.1),idle.slice(0,1));
      assert.deepEqual(select(10000,false,1),[]);
    }
  }
});

test('mobile detail aborts obsolete work and replaces it within the request budget',async()=>{
  const requests=[],warnings=[];
  const loader=(id,signal)=>new Promise((resolve,reject)=>{
    requests.push({id,signal,resolve});
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  });
  const {update,stats}=cityDetailPool(loader,()=>{},warning=>warnings.push(warning));
  update(['first','second','third']);
  assert.deepEqual(requests.map(request=>request.id),['first','second']);
  assert.equal(stats().pending,2);
  update(['second','fourth']);
  assert.ok(requests[0].signal.aborted);
  assert.equal(requests[1].signal.aborted,false);
  await tick();
  assert.deepEqual(requests.map(request=>request.id),['first','second','fourth']);
  assert.equal(stats().pending,2);
  requests[1].resolve({release:()=>{},bytes:10});
  requests[2].resolve({release:()=>{},bytes:10});
  await tick();
  assert.deepEqual(stats(),{requested:2,pending:0,visible:2,cached:0,residentBytes:20});
  assert.deepEqual(warnings,[]);
});

test('mobile detail reuses recently visible tiles and disposes cached geometry over budget',async()=>{
  const loads=[],releases=[];
  const {update,stats}=cityDetailPool(async id=>{
    loads.push(id);
    return {release:()=>releases.push(id),bytes:10};
  },()=>{},assert.fail,{cacheTiles:2,cacheBytes:20});
  update(['first','second']);
  await tick();
  update(['second','third']);
  await tick();
  assert.deepEqual(releases,['first']);
  update(['second']);
  update(['third']);
  assert.deepEqual(loads,['first','second','third']);
  assert.equal(stats().cached,1);
  update(['fourth']);
  await tick();
  assert.deepEqual(releases,['first','second']);
  assert.deepEqual(stats(),{requested:1,pending:0,visible:1,cached:1,residentBytes:20});
});
