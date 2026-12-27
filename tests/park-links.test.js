import {Group,Raycaster,Vector3} from 'three';
import {southApproach} from '../src/south-approach.js';
import {pathLights} from '../src/tiergarten-plan.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {pointOnAxis} from '../src/alignment.js';
import {surfaceHeight,surfaces} from '../src/tiergarten-plan.js';
import {floorAt,walkerCollision} from '../src/walking.js';

test('park approaches cross the grass verge at the pedestrian crossings',()=>{
  for(const [side,z] of [[1,772],[1,898],[-1,898],[1,1069],[-1,1069]]){
    assert.ok(surfaceHeight(side*50,z)>.42,[side,z].join());
    assert.ok(surfaceHeight(side*59,z)>.23,[side,z].join());
  }
});
for(const modern of [false,true])test('all eight walks are continuous and unobstructed '+(modern?2026:1942),()=>{
  const paths=surfaces.filter(p=>p.kind==='path');
  assert.equal(paths.length,8);
  const blocked=walkerCollision({germania:true,modern,trees:true});
  for(const {points} of paths){
    const route=points.slice(0,points.length/2).map(([x,z],i)=>[(x+points.at(-1-i)[0])/2,(z+points.at(-1-i)[1])/2]);
    for(let i=1;i<route.length;i++){
      const [a,b]=route[i-1],[c,d]=route[i],n=Math.ceil(Math.hypot(c-a,d-b));
      let last=null;
      for(let j=0;j<=n;j++){
        const u=a+(c-a)*j/n,v=b+(d-b)*j/n,p=pointOnAxis(v,u);
        const height=floorAt(p.x,p.z,true,modern);
        assert.ok(!blocked(p.x,p.z),'obstacle at '+[u,v]);
        assert.ok(height>.22 && (last===null||Math.abs(height-last)<.09),'step at '+[u,v,height,last]);
        assert.ok(Math.abs(height-surfaceHeight(u,v,modern))<.001,'height at '+[u,v]);
        last=height;
      }
    }
  }
});

test('lamp posts, protective return and crossings agree with the active edition',()=>{
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern,trees:false});
    const obstacle=(u,v)=>{
      const {x,z}=pointOnAxis(v,u);
      return blocked(x,z);
    };
    for(const {x,z} of pathLights)assert.equal(obstacle(x,z),modern);
    assert.ok(obstacle(-388.8,821));
    assert.ok(!obstacle(-382,821));
    const root=new Group();
    const park=southApproach(root);
    park.setYear(modern?2026:1942);
    root.updateMatrixWorld();
    const ground=[];
    root.traverseVisible(o=>{
      if(['path','apron','grass','edge','stone','Tiergarten · east walk','crossing','mark',
        'Runder Platz · granite kerbs and drainage'].includes(o.name))ground.push(o);
    });
    const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    for(const side of [-1,1])for(const z of [898,1069]){
      for(let i=0;i<31;i++){
        const u=side*(32.35+i);
        down.ray.origin.set(u,1,z);
        const top=down.intersectObjects(ground,false)[0]?.point.y;
        if(!modern && i<2)continue;
        assert.ok(Math.abs(top-surfaceHeight(u,z,modern))<.001,[u,z,top,modern].join());
      }
    }
  }
});
