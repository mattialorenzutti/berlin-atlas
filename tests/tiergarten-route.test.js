import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Raycaster,Vector3} from 'three';
import {AXIS_ANGLE,crossingAt,pointOnAxis} from '../src/alignment.js';
import {conflicts} from '../src/scenario.js';
import {southApproach} from '../src/south-approach.js';
import {eastCorners,dropStart,dropEnd} from '../src/tiergarten-plan.js';
import {advance,floorAt,walkerCollision} from '../src/walking.js';

const root=new Group(),park=southApproach(root);
const groundNames=new Set(['stone','junction','path','grass','park','crossing','mark','apron','edge',
  'Runder Platz · granite kerbs and drainage','Tiergarten · east walk']);

for(const modern of [false,true]){
  const year=modern?2026:1942;
  const blocked=walkerCollision({germania:true,modern,trees:true});
  function probe(requireMask=true){
    park.setYear(year);
    root.updateMatrixWorld();
    const ground=[];
    root.traverseVisible(o=>{if(groundNames.has(o.name))ground.push(o)});
    const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
    return (u,v,expected)=>{
      const {x,z}=pointOnAxis(v,u),location=[u,v].join();
      if(requireMask)assert.ok(conflicts(x,z,1,1),'outside replacement area at '+location);
      assert.ok(!blocked(x,z),'obstacle at '+location);
      const height=floorAt(x,z,true,modern);
      ray.ray.origin.set(u,1,v);
      const top=ray.intersectObjects(ground,false)[0]?.point.y;
      assert.ok(Math.abs(top-height)<.001,'mesh/floor at '+[location,top,height]);
      if(expected!==undefined)assert.ok(Math.abs(height-expected)<.001,'floor at '+[location,height,expected]);
      return height;
    };
  }

  test('east walk from the gateway to the Tiergarten and back, '+year,()=>{
    const check=probe();
    for(let z=477;z<=898;z++)check(40,z);
    // Include the old buried flare, both ends of the ramp and the oblique returns.
    check(40,477+32*4/11,.46);
    for(const v of [477,477.01,477.75,478.49,478.5,478.51])check(40,v,Math.min(.46,.4+.04*(v-477)));
    for(const dir of [-1,1]){
      for(const offset of [30.99,31.01])check(40,crossingAt(40)+dir*offset,.46);
      let last=.4;
      for(let i=150;i<=200;i++){
        const h=check(40,crossingAt(40)+dir*i/10);
        assert.ok(h>=last-.0001 && h-last<.005,'abrupt kerb at '+[dir,i,h,last]);
        last=h;
      }
      assert.ok(Math.abs(last-.46)<.001);
    }
    const p={...pointOnAxis(477,40),yaw:-AXIS_ANGLE};
    for(const direction of [1,-1]){
      for(let i=0;i<842;i++)assert.ok(advance(p,0,-direction,.5/8,true,blocked,true,modern));
      const end=pointOnAxis(direction===1?898:477,40);
      assert.ok(Math.hypot(p.x-end.x,p.z-end.z)<.001,'drift on the 421 m walk');
    }
  });

  test('park entrances and crossing heights, '+year,()=>{
    const check=probe();
    for(const z of [772,898]){
      for(let i=160;i<=248;i++){
        const x=i/4,gravel=z===772?.26:.24;
        check(x,z,x<43.4?.46:x<44.4?.46+.03*(x-43.4):x<=55?.49:.49+(gravel-.49)*(x-55)/7);
      }
    }
    if(!modern){
      check(54,crossingAt(54),.4);
      check(33.45,898,.47);
      return;
    }
    for(const dir of [-1,1]){
      for(let x=40;x<=54;x+=.25)check(x,crossingAt(x)+dir*21,.46);
      for(let i=0;i<=210;i++)check(54,crossingAt(54)+dir*i/10,.43+.03*Math.min(1,Math.max(0,i/10-16)));
    }
    for(const z of [x=>crossingAt(x)-35,x=>crossingAt(x)+35,()=>898]){
      for(let x=8;x<=40;x+=.25)check(x,z(x),.43+.03*Math.min(1,Math.max(0,x-32)));
    }
  });

  test('the east lawn meets park level and both gravel ramps, '+year,()=>{
    // The grass runs beyond the street replacement mask into the park.
    const check=probe(false);
    for(const z of [510,589,709,769,775,894,902,921]){
      let last=check(54.75,z,.42);
      for(let i=0;i<=28;i++){
        const current=check(55+i/4,z);
        assert.ok(Math.abs(last-current)<.014,'lawn step at '+[55+i/4,z]);
        last=current;
      }
    }
    for(const z of [510,589,709,921])check(62,z,.06);
    for(const [v,r] of [[772,2],[898,3]]){
      for(const dir of [-1,1])for(const x of [55,58,61.75]){
        const inside=check(x,v+dir*(r-.01)),outside=check(x,v+dir*(r+.01));
        assert.ok(inside>outside && inside-outside<.071,'exposed path edge at '+[x,v,dir]);
      }
    }
  });

  test('granite closes the visible ends of kerbs and ramps, '+year,()=>{
    park.setYear(year);
    root.updateMatrixWorld();
    const edge=root.getObjectsByProperty('name','Runder Platz · granite kerbs and drainage').find(o=>o.visible);
    const ray=new Raycaster();
    function hit(x,y,z,dx,dz){
      ray.ray.direction.set(dx,0,dz);
      ray.ray.origin.set(x,y,z).addScaledVector(ray.ray.direction,-.5);
      assert.ok(Math.abs(ray.intersectObject(edge,false)[0]?.distance-.5)<.001,[x,y,z].join());
    }
    hit(45,.455,710,-1,0);
    for(const [v,r] of [[772,2],[898,3]])for(const dir of [-1,1])hit(55,.455,v+dir*r,0,-dir);
    for(const [side,curve] of eastCorners.entries()){
      for(const k of [dropStart,dropEnd]){
        const [x,z]=curve[k],angle=k*Math.PI/(2*(curve.length-1));
        const nx=Math.cos(angle),nz=(side?1:-1)*Math.sin(angle);
        const sign=(k===dropStart)===(side===0)?-1:1;
        hit(x+nx*.12,.485,z+nz*.12,-nz*sign,nx*sign);
      }
    }
    if(modern){
      hit(33.25,.487,902,0,1);
      hit(57,.487,crossingAt(57)+17.25,1,0);
    }
  });
}

test('the paved field shares the slab finish and the five inserts only belong to 2026',()=>{
  const walk=root.getObjectByName('Tiergarten · east walk');
  const pads=root.getObjectByName('Tiergarten · crossing pads');
  park.setMaterials(false);
  const plain=walk.material;
  park.setMaterials(true);
  assert.ok(walk.material.sunlit.vertexColors);
  assert.equal(walk.material.sunlit.normalMap,root.getObjectByName('stone').material.sunlit.normalMap);
  assert.equal(walk.material,pads.material);
  for(const mesh of [walk,pads]){
    assert.ok(mesh.userData.noSunCast);
    assert.equal(mesh.geometry.groups.length,0);
    const {position,normal,color}=mesh.geometry.attributes;
    assert.equal(color.count,position.count);
    for(let i=0;i<position.count;i++)assert.ok(normal.getY(i)>.9,'inverted or collapsed face');
  }
  assert.ok((walk.geometry.index.count+pads.geometry.index.count)/3<6000);
  park.setYear(1942);
  assert.ok(walk.visible && !pads.visible);
  park.setYear(2026);
  assert.ok(walk.visible && pads.visible);
  const {position}=pads.geometry.attributes;
  const landings=new Set();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),d=z-crossingAt(x);
    if(x>51){
      assert.ok(x<=56.5 && Math.abs(d)>17 && Math.abs(d)<19);
      landings.add('side'+Math.sign(d));
    }else{
      assert.ok(x>33 && x<=36.5);
      if(z>=895 && z<=901)landings.add('park');
      else{
        assert.ok(Math.abs(d)>32 && Math.abs(d)<38);
        landings.add('avenue'+Math.sign(d));
      }
    }
  }
  assert.equal(landings.size,5);
  park.setMaterials(false);
  assert.equal(walk.material,plain);
});
