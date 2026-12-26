import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {treeIndex} from '../src/trees.js';
import {customBuilding,landmarks} from '../src/landmarks.js';

test('tree blocks contain valid local positions and positive dimensions',()=>{
  const buf=readFileSync('public/data/trees.bin');
  const data=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length);
  let count=0;
  for(const {n,start} of treeIndex(data).values()){
    count+=n;
    for(let i=start;i<start+n*6;i+=6){
      assert.ok(buf.readUInt16LE(i)<2500 && buf.readUInt16LE(i+2)<2500);
      assert.ok(buf[i+4] && buf[i+5]);
    }
  }
  assert.ok(count>900000);
  assert.throws(()=>treeIndex(data.slice(0,-1)));
});

test('custom buildings replace exactly six LoD2 records',()=>{
  const city=JSON.parse(readFileSync('public/data/city.json'));
  const bounds=readFileSync('public/data/overview.bin');
  let i=0,count=0;
  for(const [x,y,n] of city.tiles){
    for(let j=0;j<n;j++,i+=10){
      const a=bounds.readInt16LE(i),b=bounds.readInt16LE(i+2);
      const c=bounds.readInt16LE(i+4),d=bounds.readInt16LE(i+6);
      if(customBuilding((x-391)*1000+(a+c)/20,(5820-y)*1000+(b+d)/20,(c-a)/10,(d-b)/10))count++;
    }
  }
  assert.equal(count,6);
});

test('landmarks have finite meshes and stay within expected height ranges',()=>{
  const scene=new THREE.Scene();
  landmarks(scene);
  const tops=scene.children.map(mesh=>new THREE.Box3().setFromObject(mesh).max.y);
  assert.deepEqual(tops.map(Math.round),[26,51,368]);
});

test('Reichstag includes four towers, west steps and two open courtyards',()=>{
  const scene=new THREE.Scene();
  landmarks(scene);
  const building=scene.children[1];
  building.updateMatrixWorld();
  const elevation=(x,z)=>{
    const start=building.localToWorld(new THREE.Vector3(x,80,z));
    const ray=new THREE.Raycaster(start,new THREE.Vector3(0,-1,0));
    return ray.intersectObject(building)[0]?.point.y;
  };
  for(const z of [-59.7,59.7]) for(const x of [-39,37]){
    assert.ok(elevation(x+3,z)>37);
  }
  for(const z of [-35,35])assert.ok(elevation(0,z)<1);
  assert.ok(elevation(-59,0)>elevation(-68,0));
  assert.ok(elevation(-51,0)>33);
});

test('Alexanderplatz façades follow five LoD2 buildings and fit their wall heights',async()=>{
  const {decode}=await import('../src/geography.js');
  const {facadeMesh}=await import('../src/facades.js');
  const tile=readFileSync('public/data/detail/392_5820.bin');
  const {walls}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),1000,0);
  assert.equal(new Set(walls.map(w=>w.cx)).size,5);
  assert.equal(new Set(walls.filter(w=>w.entry).map(w=>w.cx)).size,5);
  const matrix=new THREE.Matrix4();
  for(const wall of walls){
    const mesh=facadeMesh([wall]);
    assert.ok(mesh.count>0);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      const y=matrix.elements[13],h=matrix.elements[5];
      assert.ok(y-h/2>=wall.bottom-.001 && y+h/2<=wall.top+.001);
    }
  }
});

test('Wallot roof replaces Foster in the 1942 view without closing either court',()=>{
  const scene=new THREE.Scene(),update=landmarks(scene),camera=new THREE.PerspectiveCamera();
  const building=scene.children[1];
  const height=()=>new THREE.Box3().setFromObject(building).max.y;
  update(camera,true);
  assert.equal(scene.children[2].visible,false);
  assert.equal(Math.round(height()),75);
  for(const z of [-35,35]){
    const p=building.localToWorld(new THREE.Vector3(0,85,z));
    const ray=new THREE.Raycaster(p,new THREE.Vector3(0,-1,0));
    assert.ok(ray.intersectObject(building)[0].point.y<1);
  }
  update(camera,false);
  assert.equal(scene.children[2].visible,true);
  assert.equal(Math.round(height()),51);
});

test('historic paving switches finishes and protects the east colonnades',async()=>{
  const {historicSquare}=await import('../src/historic-square.js');
  const {conflicts,pointOnAxis}=await import('../src/scenario.js');
  const {eastLinks}=await import('../src/square.js');
  const {group,setMaterials}=historicSquare();
  const floor=group.children[0],texture=floor.material.map;
  assert.ok(texture.isDataTexture);
  setMaterials(false);
  assert.equal(floor.material.map,null);
  setMaterials(true);
  assert.equal(floor.material.map,texture);
  for(const {x,z} of eastLinks){
    const p=pointOnAxis(z,x);
    assert.ok(conflicts(p.x,p.z,1,1));
  }
  const ray=new THREE.Raycaster(new THREE.Vector3(0,10,281),new THREE.Vector3(0,-1,0));
  assert.ok(Math.abs(ray.intersectObject(group)[0].point.y-.54)<.001);
});

test('1942 lanterns flank the hall and leave the stairs and widening clear',async()=>{
  const {historicSquare}=await import('../src/historic-square.js');
  const {steps,treadEdge}=await import('../src/hall-exterior.js');
  const {group}=historicSquare();
  const flight=new THREE.Box3(
    new THREE.Vector3(-steps.width/2,0,treadEdge(steps.count)),
    new THREE.Vector3(steps.width/2,12,steps.foot)
  );
  const fixtures=group.children[1].geometry.attributes.position;
  const point=new THREE.Vector3();
  for(let i=0;i<fixtures.count;i++){
    point.fromBufferAttribute(fixtures,i);
    assert.ok(!flight.containsPoint(point),'fixture on stairs at '+point.toArray());
  }
  function height(x,z){
    const ray=new THREE.Raycaster(new THREE.Vector3(x,15,z),new THREE.Vector3(0,-1,0));
    return ray.intersectObject(group)[0].point.y;
  }
  for(const side of [-1,1]){
    for(let z=-14;z<=154;z+=24)assert.ok(height(side*172,z)>3);
    for(const x of [100,124,148,172])assert.ok(Math.abs(height(side*x,172)-.54)<1e-5);
    assert.ok(height(side<0?-225:199,196)>3);
  }
});

test('Reichstag west wings have five arched bays and Foster glazing leaves an open oculus',()=>{
  const scene=new THREE.Scene(),update=landmarks(scene),camera=new THREE.PerspectiveCamera();
  const building=scene.children[1],panes=building.getObjectByName('Foster · glazing');
  building.updateMatrixWorld();
  const surface=building.geometry.attributes.parliamentSurface;
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      const start=building.localToWorld(new THREE.Vector3(-55,12,side*34+i*6.52+.45));
      const direction=new THREE.Vector3(1,0,0).transformDirection(building.matrixWorld);
      const hit=new THREE.Raycaster(start,direction).intersectObject(building,false)[0];
      assert.equal(surface.getW(hit.face.a),1);
    }
  }
  const position=panes.geometry.attributes.position;
  let rim=Infinity,radius=0;
  for(let i=0;i<position.count;i++){
    const r=Math.hypot(position.getX(i),position.getZ(i));
    rim=Math.min(rim,r);
    radius=Math.max(radius,r);
  }
  assert.ok(rim>4.9 && rim<5.1);
  assert.ok(radius>19.9 && radius<=20);
  update(camera,true,true);
  assert.equal(panes.visible,false);
  update(camera,false,true);
  assert.equal(panes.visible,true);
});

test('2026 paving fills both former basins and stops at the lawns and crossing with both finishes',async()=>{
  const {historicSquare}=await import('../src/historic-square.js');
  const {lawns,crossing}=await import('../src/civic-square.js');
  const {civicPaving,setMaterials}=historicSquare();
  civicPaving.updateMatrixWorld();
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0));
  function paved(x,z){
    ray.ray.origin.set(x,5,z);
    return ray.intersectObject(civicPaving).length>0;
  }
  for(const enabled of [true,false]){
    setMaterials(enabled);
    assert.equal(civicPaving.visible,true);
    assert.equal(Boolean(civicPaving.material.map),enabled);
    for(const [[x,z],,[a,b]] of lawns){
      assert.ok(!paved((x+a)/2,(z+b)/2));
      assert.ok(paved(x-1,z+1));
    }
    assert.ok(!paved(crossing.x,crossing.z));
    assert.ok(paved(crossing.x,crossing.z+crossing.d/2+1));
    assert.ok(paved(0,237.5));
    assert.ok(paved(35,235));
    assert.ok(paved(0,210));
  }
});

test('mobile landscape range keeps crossing triangles intact and restores all outer triangles',async()=>{
  const {landscapeVertices}=await import('../src/geography.js');
  const remote=[4200,0,4200,2,4210,2],cross=[-4100,0,4200,2,4210,2],local=[1,2,3,4,5,6];
  const xy=new Int16Array([...remote,...cross,...local]);
  const {vertices,centreCount}=landscapeVertices(xy,0,true);
  assert.equal(centreCount,6);
  const planar=Array.from(vertices).filter((_,i)=>i%3!==1);
  assert.deepEqual(planar,[...cross,...local,...remote]);
  assert.equal(landscapeVertices(xy,0,false).centreCount,9);
});

test('Reichstag masonry has consistent scale on perpendicular faces and unwrapped shafts',async()=>{
  const {masonryUV}=await import('../src/reichstag-stone.js');
  const wall=new THREE.BoxGeometry(3.675,3.675,3.675).toNonIndexed();
  masonryUV(wall);
  const {uv}=wall.attributes;
  for(let i=0;i<uv.count;i+=3){
    const area=(uv.getX(i+1)-uv.getX(i))*(uv.getY(i+2)-uv.getY(i))-
      (uv.getY(i+1)-uv.getY(i))*(uv.getX(i+2)-uv.getX(i));
    assert.ok(Math.abs(Math.abs(area)-1)<1e-5);
  }
  const shaft=new THREE.CylinderGeometry(.86,1,7.35,12,1,true).toNonIndexed();
  const before=shaft.attributes.uv.clone();
  masonryUV(shaft,1);
  for(let j=0;j<before.count;j++){
    assert.equal(shaft.attributes.uv.getX(j),before.getX(j)*2);
    assert.ok(Math.abs(Math.abs(shaft.attributes.uv.getY(j))-1)<1e-5);
  }
});
