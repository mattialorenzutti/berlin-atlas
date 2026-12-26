import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {newReichstag,linkEnd,linkX,wallotLocal,bays} from '../src/parliament.js';
import {landmarks} from '../src/landmarks.js';
import {reichstagBody} from '../src/reichstag.js';
import {pointOnAxis} from '../src/alignment.js';
import {walkerCollision} from '../src/walking.js';

test('the two ends of the link meet the 1940 building and the rotated Wallot pavilion',()=>{
  const {group}=newReichstag();
  const link=group.getObjectByName('Conjectural link to Wallot');
  link.material.side=T.DoubleSide;
  const old=new T.Group();
  reichstagBody((g,x,y,z)=>old.add(new T.Mesh(g.translate(x,y,z))));
  old.position.set(wallotLocal.x,0,wallotLocal.z);
  old.rotation.y=wallotLocal.angle;
  old.updateMatrixWorld();
  const ray=new T.Raycaster();
  for(const x of [linkX-4,linkX,linkX+4]){
    ray.ray.origin.set(x,11,189);
    ray.ray.direction.set(0,0,1);
    // Window panes stand proud of the masonry. Test the pavilion itself.
    const face=ray.intersectObject(old).find(hit=>{
      const {width,height,depth}=hit.object.geometry.parameters;
      return width===22 && height===28 && depth===4;
    }).point.z;
    assert.ok(Math.abs(ray.intersectObject(link)[0].point.z-face)<.001);
    assert.ok(Math.abs(face-linkEnd(x))<.001);
    ray.ray.direction.set(0,0,-1);
    const newFace=ray.intersectObject(group.getObjectByName('Rear ranges and rotunda'))[0].point.z;
    assert.equal(newFace,183);
    assert.equal(ray.intersectObject(link)[0].point.z,newFace);
    assert.ok(face-newFace>12 && face-newFace<12.4);
  }
  const bounds=new T.Box3().setFromObject(link);
  assert.ok(Math.abs(bounds.min.y-.5)<.001 && bounds.max.y<19);
  ray.ray.origin.set(linkX,0,189);
  ray.ray.direction.set(0,1,0);
  assert.ok(Math.abs(ray.intersectObject(link)[0].point.y-6.69)<.001);
  for(const modern of [true,false]){
    const blocked=walkerCollision({germania:true,modern});
    const p=pointOnAxis(189,linkX);
    assert.ok(!blocked(p.x,p.z));
  }
});

test('the principal storey replaces the envelope and restores it without changing the footprint',()=>{
  const {group,cutaway,finish}=newReichstag();
  const visible=()=>{const names=[];group.traverseVisible(o=>{if(o.isMesh)names.push(o.name)});return names;};
  const exterior=visible();
  assert.equal(bays.length,26);
  assert.equal(bays.filter(x=>x<103).length,13);
  cutaway(true);
  assert.ok(visible().some(n=>n.startsWith('Chamber')));
  assert.ok(!visible().some(n=>n.startsWith('West elevation')));
  cutaway(false);
  assert.deepEqual(visible(),exterior);
  for(const textures of [true,false]){
    finish(textures);
    group.traverse(o=>{
      if(!o.isMesh)return;
      for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite));
    });
  }
});

test('the 1940 exterior keeps limestone off glass, bronze and sheet metal',()=>{
  const {group,finish}=newReichstag();
  finish(true);
  const skin=group.getObjectByName('West elevation · 13 + 3 + 13');
  const materials=new Map();
  group.traverseVisible(mesh=>{
    if(mesh.isMesh)materials.set(mesh.material.name.split(' · ').at(-1),mesh.material);
  });
  assert.ok(skin.material.map);
  for(const type of ['glass','window']){
    assert.equal(materials.get(type).map,null);
  }
  for(const kind of ['lead','bronze']){
    assert.ok(materials.get(kind).map);
    assert.notEqual(materials.get(kind).map,skin.material.map);
  }
  assert.equal(materials.get('window').sunlit.userData.nightKind,'chamberWindow');
  const passage=group.getObjectByName('Conjectural link to Wallot · link');
  assert.equal(passage.material.sunlit.userData.nightKind,'wallotLink');
  assert.notEqual(passage.material,materials.get('window'));
  assert.ok(materials.get('lead').sunlit.metalness>.5);
  assert.ok(materials.get('glass').sunlit.roughness<skin.material.sunlit.roughness);
});

test('rotunda courses close at the seam and the roof finish survives an era round trip',()=>{
  const {group,finish}=newReichstag();
  const {position:p,normal:n,uv}=group.getObjectByName('Rear ranges and rotunda').geometry.attributes;
  const turns=[];
  for(let i=0;i<p.count;i++){
    if(n.getY(i) || Math.abs(Math.hypot(p.getX(i)-283.5,p.getZ(i)-123)-12)>.001)continue;
    turns.push(uv.getX(i));
    assert.ok(Math.abs(uv.getY(i)-p.getY(i)/8)<.0001);
  }
  assert.equal(Math.min(...turns),0);
  assert.equal(Math.max(...turns),9);
  assert.ok(new Set(turns).size>=64);
  finish(true,1942);
  const roof=group.getObjectByName('Rear ranges and rotunda · lead').material;
  const {map,metalness}=roof.sunlit;
  finish(true,2026);
  assert.ok(roof.sunlit.metalness<metalness);
  assert.equal(roof.map,roof.sunlit.map);
  finish(true,1942);
  assert.equal(roof.sunlit.map,map);
  assert.equal(roof.sunlit.metalness,metalness);
});

test('Wallot keeps glazing and sheet roofs out of the sandstone pass',()=>{
  const scene=new T.Scene();
  landmarks(scene);
  const a=scene.children[1].geometry.attributes.parliamentSurface;
  const types=new Map();
  const c=new T.Color();
  for(let i=0;i<a.count;i+=3){
    const color=c.fromBufferAttribute(a,i).getHex();
    if(!types.has(color))types.set(color,new Set());
    types.get(color).add(a.getW(i));
  }
  for(const [color,type] of [[0x3e5560,1],[0x989a94,2],[0xb7bfba,2],[0xcec4ae,0]]){
    assert.deepEqual(types.get(color),new Set([type]));
  }
});
