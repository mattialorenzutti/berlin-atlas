import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mapPosition,mapGesture} from '../src/touch-map.js';
import {isAppleTouch,renderRatio} from '../src/lighting.js';

for(const [width,height] of [[393,740],[844,300]]){
  test('map drag and pinch keep the ground anchor and bearing '+width,()=>{
    const camera=new PerspectiveCamera(32,width/height,5,24000);
    const controls=new OrbitControls(camera);
    controls.target.set(-1450,0,-220);
    camera.position.fromArray(mapPosition(controls.target.toArray(),2600));
    controls.minDistance=40;
    controls.maxDistance=4000;
    controls.update();
    const rect={left:13,top:49,width,height};
    const shift=mapGesture(camera,controls);
    const anchor=new Vector3(-1410,0,-156);
    const project=()=>{
      camera.updateMatrixWorld();
      const p=anchor.clone().project(camera);
      return {x:rect.left+width*(1+p.x)/2,y:rect.top+height*(1-p.y)/2,span:100};
    };
    const angle=camera.quaternion.clone();
    for(const [span,radius] of [[100,2600],[200,1300],[1,4000],[20000,40]]){
      const from=project();
      const to={x:from.x+13,y:from.y-11,span};
      shift(from,to,rect);
      assert.ok(Math.abs(controls.getDistance()-radius)<1e-6);
      assert.equal(controls.target.y,0);
      assert.ok(camera.quaternion.angleTo(angle)<1e-6);
      assert.ok(Math.hypot(project().x-to.x,project().y-to.y)<1e-5);
    }
  });
}

test('WebGL phone quality is bounded and the depth fallback is specific to Apple touch devices',()=>{
  assert.equal(isAppleTouch({userAgent:'iPhone'}),true);
  assert.equal(isAppleTouch({userAgent:'Macintosh',maxTouchPoints:5}),true);
  assert.equal(isAppleTouch({userAgent:'Macintosh',maxTouchPoints:0}),false);
  assert.equal(isAppleTouch({userAgent:'Android',maxTouchPoints:10}),false);
  assert.equal(renderRatio(393,710,3,true,4096,true),2.5);
  const ratio=renderRatio(1024,1366,3,true,4096,true);
  assert.ok(1024*1366*ratio**2<=1900001);
});
