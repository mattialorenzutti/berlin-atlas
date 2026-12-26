import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,BoxGeometry,MeshBasicMaterial} from 'three';
import {packMap} from '../scripts/startup-map.mjs';
import {startupLayer} from '../src/startup-map.js';
import {boxInstances} from '../src/city-overview.js';

test('first map includes the four terrain layers and shares the city solid resources',()=>{
  const data=Uint8Array.from(packMap()).buffer;
  assert.ok(data.byteLength<1.5*1024**2);
  const geometry=new BoxGeometry(),material=new MeshBasicMaterial();
  const layer=startupLayer(data,(records,root)=>{
    const boxes=boxInstances(geometry,material,records);
    root.add(boxes);
    return boxes;
  });
  assert.equal(layer.count,641813-3589);
  assert.equal(layer.layer.children.length,5);
  const [buildings,...terrain]=layer.layer.children;
  assert.ok(buildings.count>10000);
  assert.deepEqual(terrain.map(mesh=>mesh.renderOrder),[-5,-4,-3,-2]);
  assert.ok(terrain.every(mesh=>mesh.geometry.attributes.position.count>0));
  const parent=new Group();
  parent.add(layer.layer);
  let own=0,shared=0;
  for(const asset of [buildings,...terrain.flatMap(mesh=>[mesh.geometry,mesh.material])])
    asset.addEventListener('dispose',()=>own++);
  for(const asset of [geometry,material])asset.addEventListener('dispose',()=>shared++);
  layer.dispose();
  assert.equal(own,9);
  assert.equal(shared,0);
  assert.equal(parent.children.length,0);
  assert.throws(()=>startupLayer(data.slice(0,-2)),/Invalid initial map/);
});
