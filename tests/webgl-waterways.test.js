import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {lighting} from '../src/lighting.js';

test('waterways share a clipped reflection and leave the flat map intact',()=>{
  const scene=new THREE.Scene(),root=new THREE.Group();
  scene.background=new THREE.Color();
  scene.fog=new THREE.Fog(0,1000,2000);
  scene.add(root);
  function surface(waterKind,y,depthWrite){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({depthWrite}));
    mesh.userData={waterKind,waterTime:1,waterNear:true,waterRange:360,waterBounds:[{max:{y}}]};
    root.add(mesh);
    return mesh;
  }
  const river=surface('river',-.07,false),basin=surface('basin',.36,true);
  const plain=river.material,wall=new THREE.Mesh(new THREE.BoxGeometry());
  root.add(wall);
  const camera=new THREE.PerspectiveCamera(65,1.6,.3,2000);
  camera.position.set(0,4,18);
  camera.lookAt(0,0,0);
  const original={};
  let output=original,captures=0,flat=false;
  const renderer={shadowMap:{},getDrawingBufferSize:v=>v.set(2000,1000),
    getRenderTarget:()=>output,setRenderTarget:target=>{output=target},
    render(world,view){
      if(view===camera){
        assert.equal(output,original);
        if(flat)return assert.equal(river.material,plain);
        assert.equal(river.material.depthWrite,false);
        assert.equal(river.receiveShadow,true);
        assert.equal(basin.material.depthWrite,true);
        assert.equal(river.material.uniforms.waveTime.value,river.userData.waterTime);
        assert.equal(basin.material.uniforms.basin.value,1);
        return;
      }
      captures++;
      assert.equal(output.width,1280);
      assert.equal(output.height,640);
      assert.equal(renderer.shadowMap.enabled,false);
      assert.ok(view.layers.test(wall.layers));
      assert.ok(!view.layers.test(river.layers));
      assert.ok(!view.layers.test(basin.layers));
      assert.equal(wall.receiveShadow,false);
      const at=y=>new THREE.Vector3(0,y,0).project(view).z;
      assert.ok(at(.2)<-1 && at(.6)>-1);
    }};
  const draw=lighting(scene,renderer,[root],false);
  const render=(idle,setting='day')=>draw(camera,new THREE.Vector3(),setting,false,false,idle);
  render(false);
  assert.equal(river.material,plain);
  assert.equal(river.receiveShadow,false);
  assert.equal(wall.layers.mask,1);
  assert.equal(renderer.shadowMap.enabled,true);
  river.userData.waterTime=2;
  render(true);
  assert.equal(captures,1);
  render(true,'late');
  camera.position.x++;
  render(true,'late');
  assert.equal(captures,3);
  river.userData.waterNear=basin.userData.waterNear=false;
  render(false);
  flat=true;
  render(false,'flat');
  assert.equal(captures,3);
});
