import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {Box3,PerspectiveCamera,Vector3} from 'three';
import {packTerrain} from '../scripts/terrain-packs.mjs';
import {decodeTerrain,visibleTerrain} from '../src/terrain-stream.js';

const layerNames=['green','roads','water','bridges'];
const read=name=>readFileSync(new URL('../public/data/'+name+'.bin',import.meta.url));
const unpack=compressed=>{
  const bytes=gunzipSync(compressed);
  return decodeTerrain(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
};

test('terrain packs retain each triangle and its water angles exactly once',()=>{
  const layers=layerNames.map(read);
  const flow=read('water-flow');
  const files=packTerrain(layers,flow);
  const manifest=JSON.parse(files.get('index.json'));
  const overview=unpack(files.get('overview.pack'));
  assert.deepEqual(Buffer.from(overview.angles),flow);

  const seen=new Map();
  function record(index,xy,offset,angles,change){
    const key=index+':'+xy.subarray(offset,offset+6)+':'+(index===2?angles.subarray(offset/2,offset/2+3):'');
    const count=(seen.get(key)??0)+change;
    if(count)seen.set(key,count);
    else seen.delete(key);
  }
  overview.coordinates.forEach((xy,index)=>{
    assert.deepEqual(Buffer.from(xy.buffer,xy.byteOffset,xy.byteLength),layers[index]);
    for(let offset=0;offset<xy.length;offset+=6)record(index,xy,offset,overview.angles,1);
  });
  for(const [id,x0,z0,x1,z1] of manifest){
    const {coordinates,angles}=unpack(files.get(id+'.pack'));
    coordinates.forEach((xy,index)=>{
      for(let offset=0;offset<xy.length;offset+=6){
        for(let i=offset;i<offset+6;i+=2){
          assert.ok(xy[i]>=x0 && xy[i]<=x1);
          assert.ok(xy[i+1]>=z0 && xy[i+1]<=z1);
        }
        record(index,xy,offset,angles,-1);
      }
    });
  }
  assert.equal(seen.size,0);
});

test('viewport selection includes long triangles and switches to the overview at high zoom-out',()=>{
  const camera=new PerspectiveCamera(45,1,1,20000);
  camera.position.set(0,100,0);
  camera.up.set(0,0,-1);
  camera.lookAt(0,0,0);
  const controls={target:new Vector3(),getDistance:()=>camera.position.length()};
  const crossing={id:'1_0',bounds:new Box3(new Vector3(-3,-.15,-3),new Vector3(4000,0,50))};
  const remote={id:'2_2',bounds:new Box3(new Vector3(4000,-.15,4000),new Vector3(6000,0,6000))};
  assert.deepEqual(visibleTerrain([crossing,remote],camera,controls),[crossing]);
  camera.position.y=15000;
  assert.deepEqual(visibleTerrain([crossing,remote],camera,controls),[{id:'overview'}]);
});

test('evicted water stops animating while the next river inherits the existing clock',async ()=>{
  const {waterMotion}=await import('../src/water-motion.js');
  const {Group,Mesh}=await import('three');
  const camera=new PerspectiveCamera(45,1,1,1000);
  camera.position.set(0,10,15);
  camera.lookAt(0,0,0);
  function patch(){
    const group=new Group(),water=new Mesh();
    water.userData.waterKind='river';
    water.userData.waterBounds=[new Box3(new Vector3(-10,0,-10),new Vector3(10,0,10))];
    group.add(water);
    return group;
  }
  const motion=waterMotion(true);
  const first=patch(),second=patch();
  motion.add(first);
  motion.update(camera,0,true,true);
  assert.equal(motion.update(camera,100,false,true),true);
  motion.remove(first);
  assert.equal(motion.update(camera,200,false,true),false);
  motion.add(second);
  motion.update(camera,300,false,true);
  motion.update(camera,400,false,true);
  assert.equal(first.children[0].userData.waterTime,.1);
  assert.equal(second.children[0].userData.waterTime,.2);
});
