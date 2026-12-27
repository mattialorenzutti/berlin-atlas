import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {pilotGenus} from '../src/pilot-trees.js';
import {treeIndex} from '../src/trees.js';
import {municipalHabit,plantGrove,streetGrove} from '../src/grove.js';
import {AXIS_ANGLE,AXIS_ORIGIN} from '../src/alignment.js';
import {eastPlanting} from '../src/pilot-planting.js';
import {parkTrees,surfaceHeight} from '../src/tiergarten-plan.js';

test('municipal tree genera match the two 60 m corridors, also in Float32 instance matrices',()=>{
  const data=readFileSync(new URL('../public/data/trees.bin',import.meta.url));
  const buf=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
  const index=treeIndex(buf),view=new DataView(buf);
  const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
  const park={},river={};
  for(const tile of index.values()){
    if(tile.x< -7 || tile.x> -4 || tile.z< -2 || tile.z>2)continue;
    for(let i=tile.start;i<tile.start+6*tile.n;i+=6){
      const x=tile.x*250+view.getUint16(i,true)/10,z=tile.z*250+view.getUint16(i+2,true)/10;
      const u=(x-AXIS_ORIGIN.x)*c-(z-AXIS_ORIGIN.z)*s;
      const v=(x-AXIS_ORIGIN.x)*s+(z-AXIS_ORIGIN.z)*c;
      const isPark=Math.hypot(u-40,Math.max(477-v,0,v-898))<=60;
      const isRiver=Math.hypot(u-342,Math.max(-71-v,0,v-154))<=60;
      const genus=pilotGenus(x,z);
      assert.equal(Boolean(genus),isPark||isRiver);
      if(!genus)continue;
      const counts=isPark?park:river;
      counts[genus]=(counts[genus]??0)+1;
      assert.equal(pilotGenus(Math.fround(x),Math.fround(z)),genus);
      assert.deepEqual(municipalHabit(x,z),municipalHabit(Math.fround(x),Math.fround(z)));
    }
  }
  assert.deepEqual(park,{Fagus:44,Quercus:42,Acer:32,Carpinus:22,Tilia:15,Betula:2,Pinus:2});
  assert.deepEqual(river,{Quercus:29,Fraxinus:14,Platanus:4,Ulmus:3});
});

test('the surveyed beech keeps its tint and one crown at street and map distances',()=>{
  // Anlagenbäume 00008100_00289791, after decimetre quantization.
  const x=-1490.2,z=411.1,height=22,width=8;
  assert.equal(pilotGenus(x,z),'Fagus');
  const {seed,tint}=municipalHabit(x,z);
  const mesh=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),1);
  const matrix=new T.Matrix4().makeRotationY(seed*.73).scale(new T.Vector3(width,height,width));
  mesh.setMatrixAt(0,matrix.setPosition(x,0,z));
  mesh.setColorAt(0,tint);
  const initial=mesh.instanceMatrix.array.slice();
  const tiles=new Map([[{x:-6,z:1},{mesh}]]),near=new T.Group(),update=streetGrove(near,1);
  for(const y of [2,100,2,100]){
    update(tiles,new T.Vector3(x,y,z));
    const active=near.children.filter(o=>o.visible);
    if(y>80){
      assert.equal(active.length,0);
      assert.deepEqual(mesh.instanceMatrix.array,initial);
      continue;
    }
    assert.deepEqual(active.map(o=>o.name),['Street Beech trunk','Street Beech crown']);
    assert.equal(mesh.instanceMatrix.array[5],0);
    const [trunk,crown]=active;
    assert.deepEqual(crown.instanceMatrix.array,trunk.instanceMatrix.array);
    assert.deepEqual(crown.instanceColor.array,mesh.instanceColor.array);
    assert.ok(Math.abs(crown.instanceMatrix.array[5]*14-height)<.001);
  }
});

test('the east walk keeps one trunk per site and a distinct planting for each era',()=>{
  const sites=parkTrees.filter(([x,z])=>x===50 && z>=477 && z<=898);
  const group=new T.Group(),trees=plantGrove(group,sites,eastPlanting);
  function sample(y,modern){
    trees.update(new T.Vector3(40,y,699),null,modern);
    const records=[];
    for(const obj of group.children){
      if(!obj.visible || !obj.name.includes('trunk'))continue;
      const crown=group.getObjectByName(obj.name.replace('trunk','crown'));
      assert.equal(crown.count,obj.count);
      for(let i=0;i<obj.count;i++){
        const m=new T.Matrix4();
        obj.getMatrixAt(i,m);
        const [x,base,z]=m.elements.slice(12);
        assert.ok(Math.abs(base-.06+.012-surfaceHeight(x,z,modern))<.001);
        records.push([z,obj.name.split(' ')[0],m.toArray()]);
      }
    }
    return records.sort((a,b)=>a[0]-b[0]);
  }
  const now=sample(2,true),then=sample(2,false);
  assert.equal(now.length,23);
  assert.deepEqual(now.map(t=>t[0]),then.map(t=>t[0]));
  assert.deepEqual(new Set(now.map(t=>t[1])),new Set(['Lime','Hornbeam','Beech','Maple','Oak']));
  for(const y of [100,330,2])assert.deepEqual(sample(y,true),now);
  assert.deepEqual(sample(2,false),then);
});
