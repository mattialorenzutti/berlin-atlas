import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from 'three';
import {squareBuildings} from '../src/square.js';
import {courtRoofFinishes,seamedRoof,southWings} from '../src/court-roofs.js';
import {wings} from '../src/precincts.js';

function roofGeometry(){
  const geometry=[];
  squareBuildings({
    box(){},drum(){},addPanel(){},add(){},fluted(){},archway(){},
    addRoof(g,x,y,z){geometry.push(g.translate(x,y,z))}
  });
  return geometry;
}

test('southern roof wings align with the existing masses and leave courtyards open',()=>{
  for(const wing of southWings)assert.ok(wings.includes(wing));
  const roofs=roofGeometry();
  const above=(x,z)=>roofs.some(roof=>{
    roof.computeBoundingBox();
    const {min,max}=roof.boundingBox;
    return x>=min.x && x<=max.x && z>=min.z && z<=max.z;
  });
  for(const [x,z] of [[-288,441],[-160,441],[144,441],[249,432],[-313,282],[-313,341],[-313,223]]){
    assert.equal(above(x,z),false);
  }
  for(const {x,z} of southWings)assert.equal(above(x,z),true);
});

test('each roof winds upwards and puts seams along the slope of its wing',()=>{
  for(const [w,d,alongX] of [[60,18,true],[18,60,false]]){
    const roofs=[];
    seamedRoof(g=>roofs.push(g),{x:0,z:0,w,d},0);
    const [skin,seams]=roofs;
    for(const g of roofs){
      const {normal,position,uv}=g.attributes;
      assert.equal(uv.count,position.count);
      for(let i=0;i<normal.count;i++){
        assert.ok(normal.getY(i)>.5);
        assert.ok(Number.isFinite(uv.getX(i)) && Number.isFinite(uv.getY(i)));
      }
    }
    const {position}=seams.attributes;
    const firstSeam=new Box3();
    for(let i=0;i<6;i++)firstSeam.expandByPoint(new Vector3().fromBufferAttribute(position,i));
    const size=firstSeam.getSize(new Vector3());
    assert.ok(alongX ? size.x<.2 && size.z>1 : size.z<.2 && size.x>1);
    assert.ok(size.y>0);
    assert.ok(skin.attributes.position.count<seams.attributes.position.count);
  }
});

test('Materials selects date-specific sheet finishes and restores the plain model',()=>{
  const finish=courtRoofFinishes();
  const early=finish(1942,true),late=finish(2026,true),model=finish(1942,false);
  assert.notDeepEqual(early.map.image.data,late.map.image.data);
  assert.ok(late.sunlit.roughness>early.sunlit.roughness);
  assert.ok(late.sunlit.metalness<early.sunlit.metalness);
  assert.equal(model,finish(2026,false));
  assert.equal(model.map,null);
});

test('square gallery links route their folded metal to the gallery roof group',()=>{
  const roofs=[];
  squareBuildings({
    box(){},drum(){},addPanel(){},add(){},fluted(){},archway(){},
    addRoof(){},addGalleryRoof(g,x,y,z){roofs.push(g.translate(x,y,z))}
  });
  // Two transverse spans, two end pavilions, the palace return and the side returns.
  assert.equal(roofs.length,14);
  for(const roof of roofs){
    roof.computeBoundingBox();
    assert.ok(roof.boundingBox.min.y>=22 && roof.boundingBox.max.y<=31);
    assert.equal(roof.attributes.uv.count,roof.attributes.position.count);
  }
  assert.equal(courtRoofFinishes()(1942,true).map,courtRoofFinishes()(1942,true).map);
});

test('folded hems stay over the roof skin and preserve the two existing batches',()=>{
  for(const wing of southWings){
    const options=wing.x>0?{pitch:2.05,hem:.24,rise:1.5}:{pitch:2.55,hem:.37,rise:2.15};
    const build=hem=>{
      const parts=[];
      seamedRoof(g=>parts.push(g),wing,0,{...options,hem});
      assert.equal(parts.length,2);
      return parts;
    };
    const [skin,seams]=build(options.hem);
    const [,plain]=build(0);
    assert.equal(seams.attributes.position.count,plain.attributes.position.count+24);
    skin.computeBoundingBox();
    seams.computeBoundingBox();
    assert.ok(skin.boundingBox.expandByScalar(.06).containsBox(seams.boundingBox));
    const n=seams.attributes.normal;
    for(let i=0;i<n.count;i++)assert.ok(n.getY(i)>.5);
  }
});
