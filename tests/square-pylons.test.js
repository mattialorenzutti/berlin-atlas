import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {entrance} from '../src/square.js';
import {entrancePylon} from '../src/square-pylons.js';

function model(side){
  const parts=[];
  const add=(g,x,y,z)=>parts.push((g.index?g.toNonIndexed():g).translate(x,y,z));
  const box=(x,y,z,w,h,d)=>add(new THREE.BoxGeometry(w,h,d),x,y,z);
  entrancePylon({box,add},side,entrance);
  return new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial());
}

test('the Chancellery and OKW face each other across the avenue with three recessed arches',()=>{
  const pylons=[model(-1),model(1)];
  for(const [i,side] of [-1,1].entries()){
    const ray=(z,y)=>new THREE.Raycaster(new THREE.Vector3(0,y,z),new THREE.Vector3(side,0,0))
      .intersectObject(pylons[i],false)[0].distance;
    for(const z of [405,419,440,468,475])assert.ok(ray(z,1.7)>=entrance-.5);
    for(const z of [425,440,455]){
      assert.ok(ray(z,28)>entrance+8);
      assert.ok(ray(z,36)<entrance+6);
    }
    assert.ok(ray(440,20.5)<entrance);
    assert.ok(ray(440,6)>entrance+8);
    assert.ok(ray(440,34)>ray(425,34));
  }
});

test('each entrance roof has an open lightwell contained inside its cornice',()=>{
  for(const side of [-1,1]){
    const mesh=model(side);
    const top=(x,z)=>new THREE.Raycaster(new THREE.Vector3(side*x,90,z),new THREE.Vector3(0,-1,0))
      .intersectObject(mesh,false)[0].point.y;
    assert.ok(top(73,440)<2);
    for(const [x,z] of [[65,440],[82,440],[73,415],[73,466]])assert.ok(top(x,z)>50);
  }
});

test('the four sculptures on each pylon sit on their respective plinths and export unit normals',()=>{
  for(const side of [-1,1]){
    const figures=[-30.5,-15,15,30.5].map(u=>({u,bounds:new THREE.Box3(),colors:new Set()}));
    const addMetal=(g,tint)=>{
      const {position,normal,uv}=g.attributes;
      assert.equal(position.count,uv.count);
      assert.equal(position.count,normal.count);
      g.computeBoundingBox();
      const middle=g.boundingBox.getCenter(new THREE.Vector3());
      const piece=figures.find(({u})=>Math.abs(middle.z-440-u)<4);
      assert.ok(piece);
      piece.bounds.union(g.boundingBox);
      piece.colors.add(tint);
      for(let i=0;i<normal.count;i++){
        const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
        assert.ok(Math.abs(length-1)<1e-5);
      }
    };
    entrancePylon({box(){},add(){},addMetal},side,entrance);
    for(const {u,bounds,colors} of figures){
      const lion=Math.abs(u)>20;
      assert.ok(colors.size>3);
      assert.ok(Math.abs(bounds.min.y-(lion?56.6:19.73))<.06);
      assert.ok(Math.abs(bounds.max.y-(lion?62.39:27.24))<.06);
      assert.ok(bounds.min.x*side>entrance && bounds.max.x*side>entrance);
    }
  }
});
