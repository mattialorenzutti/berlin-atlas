import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,MeshBasicMaterial} from 'three';
import {hallBanners} from '../src/hall-banners.js';

function setup(){
  const parent=new Group();
  const banners=hallBanners(parent,new MeshBasicMaterial());
  const mesh=parent.getObjectByName('Drapes');
  const camera=new PerspectiveCamera(45,1.5,1,5000);
  camera.position.set(0,48,575);
  camera.lookAt(0,48,160);
  return {parent,banners,mesh,camera};
}

test('red cloth with an unmarked off-white roundel in fabric coordinates',()=>{
  const {mesh}=setup();
  const {width,height,data}=mesh.material.map.image;
  function sample(x,y){
    const k=(Math.floor(y*height/54)*width+Math.floor((x+10)*width/20))*4;
    return data.slice(k,k+3);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    for(const r of [0,3,6.5])assert.ok(sample(r*Math.cos(a),19+r*Math.sin(a)).every(v=>v>190));
    const [red,green,blue]=sample(7.5*Math.cos(a),19+7.5*Math.sin(a));
    assert.ok(red>120&&green<30&&blue<45);
  }
  assert.ok(mesh.material.sunlit.normalMap);
});

test('wind fixes both headings to their rods and moves the hems independently',()=>{
  const {banners,mesh,camera,parent}=setup();
  const {position,normal,uv}=mesh.geometry.attributes;
  const old=position.array.slice(),tex=uv.array.slice();
  assert.equal(banners.wind(camera,1000,true),true);
  assert.equal(banners.wind(camera,1012,true),false);
  for(let t=1100;t<3000;t+=100)banners.wind(camera,t,true);
  const hems=[];
  for(let i=0;i<position.count;i++){
    if(uv.getY(i)===1){
      assert.equal(position.getZ(i),old[3*i+2]);
      assert.ok(Math.abs(position.getZ(i)-160)<.31);
      assert.ok(position.getY(i)>73.06);
    }
    if(uv.getY(i)===0&&uv.getX(i)===.5)hems.push(position.getZ(i)-old[3*i+2]);
    assert.ok(position.getZ(i)>158.5);
  }
  assert.equal(hems.length,2);
  assert.ok(Math.abs(hems[0]-hems[1])>.02);
  assert.deepEqual(uv.array,tex);
  assert.ok(normal.array.every(Number.isFinite));
  const version=position.version;
  assert.equal(banners.wind(camera,0,false),false);
  parent.visible=false;
  assert.equal(banners.wind(camera,4000,false),false);
  parent.visible=true;
  camera.lookAt(0,48,900);
  assert.equal(banners.wind(camera,5000,false),false);
  assert.equal(position.version,version);
});
