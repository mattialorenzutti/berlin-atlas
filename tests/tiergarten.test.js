import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {controls,checks,fit} from '../scripts/ullstein-registration.mjs';
import {parkTrees,surfaces,southJunction,walkEdge,avenuePlans} from '../src/tiergarten-plan.js';
import {pointOnAxis,crossingAt,conflicts} from '../src/scenario.js';
import {floorAt,walkerCollision} from '../src/walking.js';
import {addAvenue,buildPrecincts} from '../src/germania.js';
import {southApproach} from '../src/south-approach.js';
import {wings} from '../src/precincts.js';
import {runderBlocks,runderContext,inside} from '../src/runder-plan.js';
import {RUNDER_PLATZ} from '../src/alignment.js';

test('Ullstein registration preserves distances, orientation and independent checks',()=>{
  const f=fit();
  assert.ok(Math.abs(f.scale-2.50845)<.0001);
  for(const p of [...checks,...controls]){
    const [u,v]=f.pixels(f.metres(p.px));
    assert.ok(Math.hypot(u-p.px[0],v-p.px[1])<1e-8);
  }
  for(const c of controls)assert.ok(f.residual(c)<4);
  assert.ok(f.residual(checks[0])<5);
  assert.ok(f.residual(checks[1])<4);
  // The more distant round plaza must not be forced into the local fit.
  assert.ok(f.residual(checks[2])>15 && f.residual(checks[2])<20);
  assert.ok(Math.abs(f.metres([697,367])[1]-southJunction)<1);
  assert.ok(Math.abs(f.scale*36-2*walkEdge)<1);
  assert.ok(f.metres([850,131])[0]>0);
});

test('park carriageways and diagonal walks clear the proposed wings and trees',()=>{
  for(const {kind,points} of surfaces){
    if(!['street','path','fillet'].includes(kind))continue;
    const shape=points.map(([x,z])=>new THREE.Vector2(x,z));
    const triangles=THREE.ShapeUtils.triangulateShape(shape,[]);
    for(const indices of triangles){
      const triangle=new THREE.Triangle(...indices.map(i=>new THREE.Vector3(...points[i],0)));
      for(const {x,z,w,d} of wings){
        if(z+d/2<1000||z-d/2>1550)continue;
        const box=new THREE.Box3(new THREE.Vector3(x-w/2,z-d/2,-1),new THREE.Vector3(x+w/2,z+d/2,1));
        assert.ok(!box.intersectsTriangle(triangle),kind+' next to '+[x,z]);
      }
      for(const [x,z] of parkTrees){
        const tree=new THREE.Vector3(x,z,0);
        assert.ok(triangle.closestPointToPoint(tree,new THREE.Vector3()).distanceTo(tree)>3,kind+' near tree '+[x,z]);
      }
    }
  }
});

test('new roads, median and footways agree with walking heights and clear the city mask',()=>{
  const project=new THREE.Group(),root=new THREE.Group();
  southApproach(root);
  addAvenue(project,new THREE.MeshBasicMaterial());
  project.updateMatrixWorld();
  const blocked=walkerCollision({germania:true,modern:false});
  for(const [x,z,expected] of [[0,800,.48],[21,800,.4],[40,800,.46],[0,southJunction,.4],
    [-225,1096,.28],[128,1123,.28],[289,1114,.27],[-448,1140,.27],[159,1401,.31],
    [140,938,.24],[-199,866,.24],[0,crossingAt(0)+19,.4],[-371,1231,.21],[-450,469,.32]]){
    const p=pointOnAxis(z,x);
    assert.ok(conflicts(p.x,p.z,1,1),[x,z].join());
    assert.ok(!blocked(p.x,p.z));
    const ray=new THREE.Raycaster(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0));
    const world=new THREE.Raycaster(new THREE.Vector3(p.x,2,p.z),new THREE.Vector3(0,-1,0));
    const y=Math.max(ray.intersectObject(root).find(h=>h.object.visible)?.point.y??0,world.intersectObject(project)[0]?.point.y??0);
    assert.ok(Math.abs(y-expected)<.001,'mesh at '+[x,z]+' = '+y);
    assert.ok(Math.abs(floorAt(p.x,p.z,true)-expected)<.001);
    assert.equal(floorAt(p.x,p.z,false),0);
  }
});

test('all six approaches connect to the ring and remain walkable under the replacement mask',()=>{
  const root=new THREE.Group(),project=new THREE.Group();
  southApproach(root);
  addAvenue(project,new THREE.MeshBasicMaterial());
  project.updateMatrixWorld();
  const blocked=walkerCollision({germania:true,modern:false});
  function verify(x,z,kind){
    const p=pointOnAxis(z,x);
    const ray=new THREE.Raycaster(new THREE.Vector3(x,3,z),new THREE.Vector3(0,-1,0));
    const road=new THREE.Raycaster(new THREE.Vector3(p.x,3,p.z),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObject(root).find(h=>h.object.visible),lane=road.intersectObject(project)[0];
    const high=(lane?.point.y??0)>(hit?.point.y??0)?lane:hit;
    assert.ok(high,[x,z]);
    assert.equal(high===lane?'avenue':high.object.name,kind,[x,z].join());
    assert.ok(Math.abs(high.point.y-floorAt(p.x,p.z,true))<.001);
    assert.equal(blocked(p.x,p.z),false);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  for(const [x,v] of [[0,1],[0,-1],[5,4],[5,-4],[-5,4],[-5,-4]]){
    for(let radius=69;radius<=140;radius+=2){
      const k=radius/Math.hypot(x,v);
      // Sample the lane beside the central reservation.
      verify(x===0?15:x*k,RUNDER_PLATZ.z+v*k,x===0&&radius>74?'avenue':radius<86?'ring':'street');
    }
  }
  verify(40,1530,'stone');
  const centre=pointOnAxis(RUNDER_PLATZ.z);
  assert.ok(blocked(centre.x,centre.z),'Apollo basin');
  verify(173,1600,'street');
  verify(-198,1510,'street');
  verify(-204,1650,'street');
  // Both intersections and the two lanes around the broken median.
  verify(247,1692,'street');
  verify(247,1698,'divider');
  verify(247,1704,'street');
  verify(319,1716,'street');
  verify(480,1755,'street');
  verify(290,1816,'street');
  verify(113,1832,'street');
  verify(269,1900,'street');
  verify(420,1952,'street');
});

test('oblique building footprints clear the carriageways, including the narrow tips',()=>{
  const roads=surfaces.filter(s=>['ring','street','fillet'].includes(s.kind)).map(s=>s.points).concat(avenuePlans);
  const side=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
  for(const {name,outer} of [...runderBlocks,...runderContext])for(const lane of roads){
    assert.ok(!outer.some(p=>inside(lane,...p))&&!lane.some(p=>inside(outer,...p)),name);
    outer.forEach((a,i)=>{
      const b=outer[(i+1)%outer.length];
      lane.forEach((c,j)=>{
        const d=lane[(j+1)%lane.length];
        assert.ok(side(a,b,c)*side(a,b,d)>=0||side(c,d,a)*side(c,d,b)>=0,name);
      });
    });
  }
});

test('all traced courts are open in the 3D roofs, masked in the city and clear for walking',()=>{
  const mesh=buildPrecincts(new THREE.Group(),new THREE.MeshBasicMaterial());
  mesh.updateMatrixWorld();
  const blocked=walkerCollision({germania:true,modern:false});
  for(const {name,outer,holes,h} of [...runderBlocks,...runderContext]){
    const shape=ring=>ring.map(p=>new THREE.Vector2(...p));
    const vertices=[outer,...holes].flat();
    const triangles=THREE.ShapeUtils.triangulateShape(shape(outer),holes.map(shape));
    const large=triangles.map(t=>new THREE.Triangle(...t.map(i=>new THREE.Vector3(...vertices[i],0))))
      .sort((a,b)=>b.getArea()-a.getArea())[0];
    const centroid=large.getMidpoint(new THREE.Vector3());
    const centres=holes.map(ring=>[0,1].map(k=>ring.reduce((s,p)=>s+p[k],0)/ring.length));
    for(const [i,[x,z]] of [[centroid.x,centroid.y],...centres].entries()){
      const p=pointOnAxis(z,x),roof=i===0;
      const ray=new THREE.Raycaster(new THREE.Vector3(p.x,60,p.z),new THREE.Vector3(0,-1,0));
      const hit=ray.intersectObject(mesh).find(h=>h.object.visible);
      assert.ok(conflicts(p.x,p.z,1,1),name);
      assert.equal(blocked(p.x,p.z),roof,name);
      if(roof){
        const auditorium=name==='West crescent' && Math.hypot(x+143,z-RUNDER_PLATZ.z)<15;
        assert.ok(Math.abs(hit.point.y-(auditorium?34.19:h))<.001,name);
      }
      else{
        assert.equal(hit,undefined,name);
        assert.equal(floorAt(p.x,p.z,true),.2,name);
      }
    }
  }
});

test('the southeast street frontage and the long yard follow the registered Ullstein outlines',()=>{
  const f=fit();
  const matches=(ring,pixels)=>{
    for(const px of pixels){
      const [x,z]=f.metres(px);
      assert.ok(ring.some(([u,v])=>Math.hypot(u-x,v-z)<7),px.join());
    }
  };
  const court=runderBlocks.find(b=>b.name==='Long court');
  const island=runderBlocks.find(b=>b.name==='East island');
  matches(island.outer,[[768,586],[830,600]]);
  matches(court.outer,[[763,599],[826,614],[808,673],[751,646]]);
  matches(court.holes[0],[[785,612],[801,616],[789,658],[774,650]]);
});

test('park lamps leave the walks, crossings and tree crowns clear in both eras',async()=>{
  const {avenueLights,trees2026,surfaceHeight}=await import('../src/tiergarten-plan.js');
  assert.equal(avenueLights.length,66);
  for(const modern of [false,true]){
    const blocked=walkerCollision({germania:true,modern});
    for(const [x,z] of avenueLights){
      const p=pointOnAxis(z,x);
      assert.ok(blocked(p.x,p.z));
      assert.ok((modern?trees2026:parkTrees).every(([u,v])=>Math.hypot(x-u,z-v)>5));
      assert.equal(surfaceHeight(x,z,modern),.46);
    }
    for(let x=-40;x<=40;x++){
      for(const z of [898,1069]){
        const p=pointOnAxis(z,x);
        assert.ok(!blocked(p.x,p.z));
        if(modern && Math.abs(x)<33)assert.ok(floorAt(p.x,p.z,true,true)<.46);
      }
    }
  }
});
