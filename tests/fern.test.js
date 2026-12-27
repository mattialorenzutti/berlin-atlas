import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {fernGeometry} from '../src/fern.js';

for(const detail of [true,false]){
  test((detail?'near':'far')+' woodland fern grows from one root and stays inside the planted footprint',()=>{
    const geometry=fernGeometry(detail);
    const {position,normal,color}=geometry.attributes;
    const indices=geometry.index.array;
    assert.ok(indices.length/3<=(detail?640:192));
    assert.equal(position.count,normal.count);
    assert.equal(position.count,color.count);
    const linked=Array.from({length:position.count},()=>new Set());
    const point=i=>new Vector3().fromBufferAttribute(position,i);
    for(let i=0;i<indices.length;i+=3){
      const [a,b,c]=indices.subarray(i,i+3);
      linked[a].add(b);
      linked[b].add(c);
      linked[c].add(a);
      assert.ok(point(b).sub(point(a)).cross(point(c).sub(point(a))).lengthSq()>1e-12);
    }
    assert.ok(point(0).length()===0);
    const reached=new Set([0]);
    for(const i of reached)for(const child of linked[i])reached.add(child);
    assert.equal(reached.size,position.count);
    let radius=0,height=0,light=0;
    for(const i of reached){
      const {x,y,z}=point(i);
      radius=Math.max(radius,Math.hypot(x,z));
      height=Math.max(height,y);
      assert.ok(y>=0);
      const n=new Vector3().fromBufferAttribute(normal,i);
      assert.ok(Math.abs(n.length()-1)<1e-5 && n.y>0);
      assert.ok(color.getY(i)>color.getX(i) && color.getY(i)>color.getZ(i));
      light=Math.max(light,color.getY(i));
    }
    assert.ok(radius>.85 && radius<1.3);
    assert.ok(height>.57 && height<.9);
    assert.ok(light>color.getY(0)*1.8);
    geometry.dispose();
  });
}

test('the far fern keeps the same arch tips and base as the detailed plant',()=>{
  const near=fernGeometry(true),far=fernGeometry(false);
  function tips(geometry){
    const {position}=geometry.attributes;
    const counts=new Uint8Array(position.count);
    for(const i of geometry.index.array)counts[i]++;
    const points=[];
    for(let i=0;i<counts.length;i++)if(counts[i]===1)
      points.push(new Vector3().fromBufferAttribute(position,i).toArray().join(','));
    return new Set(points);
  }
  const fine=tips(near);
  const shared=[...tips(far)].filter(tip=>fine.has(tip));
  assert.ok(shared.length>=6);
  near.dispose();
  far.dispose();
});
