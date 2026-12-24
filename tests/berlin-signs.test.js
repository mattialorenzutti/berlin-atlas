import test from 'node:test';
import assert from 'node:assert/strict';
import {maps,posts,routeInfo,stele} from '../src/berlin-signs.js';
import {lawns} from '../src/civic-square.js';

test('wide Berlin information steles and signposts stand off the lawns',()=>{
  assert.deepEqual(stele,{width:.81,height:2.42,depth:.16});
  assert.equal(maps.length,2);
  assert.equal(posts.length,3);
  for(const {x,z} of [...maps,...posts])checkPaving(x,z);
});

function checkPaving(x,z){
  for(const [[left,top],,[right,bottom]] of lawns)
    assert.ok(x<left || x>right || z<top || z>bottom,`route on grass at ${x},${z}`);
}

test('walking distances include turns and each blade points along the first leg',()=>{
  for(const post of posts)for(const route of post.routes){
    const {points,angle,metres}=routeInfo(post,route);
    let length=0;
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[a,b]=points[i],d=Math.hypot(a-x,b-z);
      assert.ok(d>0);
      if(i===1){
        assert.ok(Math.abs(Math.cos(angle)-(a-x)/d)<1e-6);
        assert.ok(Math.abs(-Math.sin(angle)-(b-z)/d)<1e-6);
      }
      for(let t=0;t<d;t++)checkPaving(x+(a-x)*t/d,z+(b-z)*t/d);
      length+=d;
    }
    assert.equal(metres%10,0);
    assert.ok(Math.abs(length-metres)<=5);
  }
});
