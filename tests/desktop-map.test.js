import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Plane,Raycaster,Vector3} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {changeMap,wheelScale} from '../src/desktop-map.js';

const rect={left:16,top:82,width:1440,height:720};
function setup(tilt){
  const camera=new PerspectiveCamera(45,2,2,220000);
  const controls=new OrbitControls(camera);
  controls.target.set(-1430,3,190);
  controls.minDistance=40;
  controls.maxDistance=155000;
  camera.position.setFromSphericalCoords(2900,tilt,.79).add(controls.target);
  controls.update();
  const plane=new Plane(new Vector3(0,1,0),-3);
  function projected({x,y}){
    const ray=new Raycaster();
    camera.updateMatrixWorld();
    ray.setFromCamera({x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height},camera);
    return ray.ray.intersectPlane(plane,new Vector3());
  }
  return {camera,controls,projected};
}

for(const tilt of [.0001,.7,1.094]){
  test('map pan, zoom and rotation hold the ground anchor at tilt '+tilt,()=>{
    const {camera,controls,projected}=setup(tilt);
    const start={x:960,y:315},end={x:645,y:500};
    const anchor=projected(start),angle=camera.quaternion.clone();
    changeMap(camera,controls,rect,start,end);
    assert.ok(projected(end).distanceTo(anchor)<1e-7);
    assert.ok(camera.quaternion.angleTo(angle)<1e-6);
    assert.ok(Math.abs(controls.getDistance()-2900)<1e-6);
    for(const gesture of [{zoom:.5},{turn:.8,tilt:.13},{zoom:.00001},{zoom:1e6}]){
      changeMap(camera,controls,rect,end,end,gesture);
      assert.ok(projected(end).distanceTo(anchor)<1e-6);
      assert.ok(Math.abs(controls.target.y-3)<1e-7);
      assert.ok(controls.getDistance()>=40-1e-7 && controls.getDistance()<=155000+1e-7);
    }
  });
}

test('sky drags in low architectural views remain finite and bounded',()=>{
  const {camera,controls}=setup(1.55);
  const previous=controls.target.clone();
  changeMap(camera,controls,rect,{x:700,y:85},{x:750,y:110});
  assert.ok(controls.target.distanceTo(previous)<controls.getDistance());
  assert.ok(camera.position.y>0);
});

test('wheel units and trackpad pinch use bounded logarithmic increments',()=>{
  const scale=(deltaY,deltaMode,ctrlKey=false)=>wheelScale({deltaY,deltaMode,ctrlKey},720);
  assert.equal(scale(3,1),scale(48,0));
  assert.ok(scale(-10,0,true)<scale(-10,0));
  assert.equal(scale(-1,2),-.7);
  assert.equal(scale(3000,0),.7);
});
