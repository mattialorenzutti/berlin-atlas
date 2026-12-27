import test from 'node:test';
import assert from 'node:assert/strict';
import {BufferGeometry,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,RedFormat} from 'three';
import {riverBanks} from '../src/water-banks.js';

function surface(points,layer){
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(points.flatMap(([x,z])=>[x,-.07,z]),3));
  if(layer)geometry.userData.waterTiles=layer;
  return geometry;
}

function sample({map,uv},x,z){
  const {width,height,data}=map.image;
  const col=Math.max(0,Math.min(width-1,Math.floor((x*uv.x+uv.z)*width)));
  const row=Math.max(0,Math.min(height-1,Math.floor((z*uv.y+uv.w)*height)));
  return data[row*width+col];
}

test('local indexed reaches have a padded R8 mask with no cracks along the diagonal',()=>{
  const reach=surface([[-55,7],[-23,7],[-23,39],[-55,39]]);
  reach.setIndex([2,1,0,0,2,3]);
  const mask=riverBanks(reach);
  assert.equal(mask.map.format,RedFormat);
  assert.equal(mask.map.minFilter,LinearMipmapLinearFilter);
  assert.equal(mask.map.magFilter,LinearFilter);
  assert.equal(mask.map.generateMipmaps,true);
  assert.equal(mask.metresPerTexel,1);
  for(let z=6;z<=39;z++)for(let x=-56;x<=-23;x++){
    const inside=x>=-55&&x<-23&&z>=7&&z<39;
    assert.equal(sample(mask,x+.5,z+.5),inside?255:0);
  }
  reach.dispose();
});

test('streamed triangles stitch both ways, skipping duplicate uploads and disposed neighbors',()=>{
  const layer={};
  const a=surface([[-64,-64],[64,-64],[64,64]],layer);
  const b=surface([[-64,-64],[64,64],[-64,64]],layer);
  const first=riverBanks(a);
  assert.equal(sample(first,-18,18),0);
  const initial=first.map.version;
  const second=riverBanks(b);
  assert.equal(first.map.version,initial+1);
  for(const mask of [first,second]){
    for(let x=-62;x<64;x+=4){
      assert.equal(sample(mask,x,x),255);
      assert.equal(sample(mask,x,-x),255);
    }
  }
  b.dispose();
  riverBanks(b);
  assert.equal(first.map.version,initial+1);
  a.dispose();
  b.dispose();
  assert.equal(sample(riverBanks(b),18,-18),0);
  b.dispose();
});

test('city mask stays bounded and fades to neutral at the cropped edges',()=>{
  const city=surface([[-30000,0],[30000,0],[0,80]]);
  for(const compact of [false,true]){
    const mask=riverBanks(city,compact);
    assert.equal(mask.map.image.width,compact?1024:2048);
    assert.ok(mask.map.image.height<64);
    assert.equal(sample(mask,0,16),255);
    assert.equal(sample(mask,0,-16),0);
    const fade=sample(mask,4096-16*mask.metresPerTexel,-16);
    assert.ok(fade>0&&fade<255);
    assert.equal(sample(mask,-29000,-16),255);
    assert.equal(sample(mask,29000,-16),255);
  }
  city.dispose();
});

test('work is cached per geometry and quality, with textures freed on geometry disposal',()=>{
  const geometry=surface([]);
  const full=riverBanks(geometry),compact=riverBanks(geometry,true);
  assert.equal(riverBanks(geometry),full);
  assert.equal(riverBanks(geometry,true),compact);
  assert.notEqual(full.map,compact.map);
  assert.equal(full.map.image.data.length,1);
  assert.equal(sample(full,0,0),255);
  let released=0;
  for(const {map} of [full,compact])map.addEventListener('dispose',()=>released++);
  geometry.dispose();
  geometry.dispose();
  assert.equal(released,2);
  assert.notEqual(riverBanks(geometry),full);
  geometry.dispose();
});
