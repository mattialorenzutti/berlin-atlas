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
