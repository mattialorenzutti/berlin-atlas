import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,
  PerspectiveCamera,PlaneGeometry,Scene,Texture,Vector3} from 'three';
import {uniform,vec3} from 'three/tsl';
import {markWater} from '../src/water-geometry.js';
import {riverBanks} from '../src/water-banks.js';
import {inReflection,waterways} from '../src/webgpu-waterways.js';

test('the river mirror uses world bounds and leaves room for the skyline behind the shore',()=>{
  const eye=new Vector3(10,2,0);
  const block=new Group();
  const facade=new Mesh(new BoxGeometry(20,20,40));
  block.add(facade);
  block.position.z=-500;
  facade.scale.z=4;
  block.updateMatrixWorld();
  assert.ok(inReflection(facade,eye,90));
  block.position.z=-800;
  block.updateMatrixWorld();
  assert.ok(!inReflection(facade,eye,90));
  assert.ok(inReflection(facade,eye,720));
  block.position.z=-14000;
  block.updateMatrixWorld();
  assert.ok(!inReflection(facade,eye,720));
});

test('reflected instances use the whole batch and distant pedestrians drop out first',()=>{
  const eye=new Vector3();
  const batch=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),1);
  batch.setMatrixAt(0,new Matrix4().makeTranslation(0,0,200));
  assert.ok(inReflection(batch,eye,90));
  batch.userData.visitors=true;
  assert.ok(!inReflection(batch,eye,90));
  assert.ok(inReflection(batch,eye,200));
  batch.position.z=1500;
  batch.updateMatrixWorld();
  assert.ok(!inReflection(batch,eye,720));
});

test('a distant river reuses its material and releases the bank texture with its tile',()=>{
  const light={noise:new Texture(),clock:uniform(0),late:uniform(0),dark:uniform(0),
    direction:vec3(0,1,0),glow:vec3(1),horizon:vec3(1),zenith:vec3(1)};
  // No renderer methods should be needed until a mirror is in range.
  const water=waterways({},new Scene(),light,false);
  const camera=new PerspectiveCamera();
  camera.position.y=1200;
  const river=new Mesh(new PlaneGeometry(40,80).rotateX(-Math.PI/2),new MeshBasicMaterial());
  markWater(river,'river');
  const draw=()=>{
    water.begin(camera);
    const result=water.surface(river.material,river);
    water.capture(camera,'day',false,false,[]);
    return result;
  };
  const surface=draw();
  assert.ok(surface.colorNode?.isNode);
  light.late.value=1;
  assert.equal(draw(),surface);
  let released=0;
  const mask=riverBanks(river.geometry);
  for(const resource of [surface,mask.map])resource.addEventListener('dispose',()=>released++);
  river.geometry.dispose();
  assert.equal(released,2);
});
