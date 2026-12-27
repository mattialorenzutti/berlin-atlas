import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {dome,hallExterior,steps,rampProfile,treadEdge} from '../src/hall-exterior.js';

test('changing exterior finishes preserves the dome, summit and model mode',()=>{
  const model=new THREE.MeshBasicMaterial({vertexColors:true});
  const {group,update}=hallExterior(model);
  const roof=group.getObjectByName('Seamed dome');
  const ramps=group.getObjectByName('Side ramps');
  const bounds=new THREE.Box3().setFromObject(roof);
  assert.equal(bounds.max.x,dome.radius);
  assert.equal(bounds.min.y,dome.spring);
  assert.ok(Math.abs(bounds.max.y-dome.spring-dome.rise)<.001);
  assert.equal(new THREE.Box3().setFromObject(group).max.y,289);
  update(1942,true);
  assert.equal(ramps.parent.visible,false);
  const copper=roof.material.color.clone();
  update(2026,true);
  assert.equal(ramps.parent.visible,true);
  assert.ok(!copper.equals(roof.material.color));
  assert.ok(roof.material.sunlit.isMeshStandardMaterial);
  update(2026,false);
  group.traverse(o=>{
    if(!o.isMesh)return;
    assert.equal(o.material,model);
    for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
  });
});

test('ramp runs, intermediate landings and stair meet the six-metre portico',()=>{
  const spans=rampProfile();
  let y=steps.floor,x=91;
  for(const span of spans){
    assert.equal(span.y,y);
    assert.equal(span.x,x);
    const slope=(span.top-span.y)/Math.abs(span.next-span.x);
    assert.ok(slope>=0 && slope<.05001);
    y=span.top;
    x=span.next;
  }
  assert.equal(x,91);
  assert.ok(Math.abs(y-6)<.0001);
  assert.equal(steps.count*steps.rise+steps.floor,6);
  assert.ok(treadEdge(steps.count)>167);
  assert.equal(steps.count%3,0);
});

test('portico stone wraps over each nosing and shares relief with the ramps',()=>{
  const {group,update}=hallExterior(new THREE.MeshBasicMaterial());
  update(2026,true);
  const flight=group.getObjectByName('Portico steps');
  const stone=flight.material.sunlit,ramps=group.getObjectByName('Side ramps').material.sunlit;
  for(const key of ['map','normalMap','roughnessMap']){
    assert.ok(stone[key].isDataTexture);
    assert.equal(stone[key],ramps[key]);
  }
  const ray=new THREE.Raycaster();
  const sample=(x,y,z,dy,dz)=>{
    ray.ray.origin.set(x,y,z);
    ray.ray.direction.set(0,dy,dz);
    return ray.intersectObject(flight)[0].uv;
  };
  for(const i of [0,16,32]){
    const z=treadEdge(i),y=steps.floor+(i+1)*steps.rise;
    const top=sample(0,y+1,z-.0001,-1,0);
    const front=sample(0,y-.0001,z+.1,0,-1);
    assert.ok(top.distanceTo(front)<.0002);
    assert.ok(Math.abs(sample(6,y+1,z-.0001,-1,0).x-top.x-1)<.0001);
  }
});

test('copper oxidises and stone keeps matching relief and roughness across eras',()=>{
  const {group,update}=hallExterior(new THREE.MeshBasicMaterial());
  const material=name=>group.getObjectByName(name).material.sunlit;
  update(1942,true);
  const roof=material('Seamed dome'),walls=material('Ashlar walls');
  const {metalness,roughness}=roof;
  const ribs=group.getObjectByName('Copper ribs');
  assert.ok(material('Copper ribs').normalMap);
  assert.ok(ribs.geometry.attributes.uv.getY(960)>25);
  for(const name of ['Metalwork','Rails and entrance doors'])assert.ok(material(name).map);
  assert.equal(roof.normalMap.repeat.x,roof.map.repeat.x);
  assert.notEqual(walls.normalMap.image.data,walls.roughnessMap.image.data);
  assert.equal(walls.normalMap.image.width,walls.roughnessMap.image.width);
  assert.equal(walls.normalMap.colorSpace,THREE.NoColorSpace);
  assert.ok(material('Glazing').roughness<walls.roughness);
  update(2026,true);
  const oxidised=material('Seamed dome');
  assert.ok(oxidised.metalness<metalness);
  assert.ok(oxidised.roughness>roughness);
  assert.notEqual(oxidised.map,roof.map);
  assert.equal(oxidised.normalMap,roof.normalMap);
  assert.equal(oxidised.roughnessMap,roof.roughnessMap);
  update(1942,true);
  assert.equal(material('Seamed dome'),roof);
});

test('paired shafts, side galleries and date-specific drapes',()=>{
  const {group,update}=hallExterior(new THREE.MeshBasicMaterial());
  const shafts=group.getObjectByName('Travertine shafts');
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,-1));
  const hit=x=>{
    ray.ray.origin.set(x,20,180);
    return ray.intersectObject(shafts).length>0;
  };
  for(let i=-8;i<=8;i++){
    assert.ok(hit(i*9-1.85) && hit(i*9+1.85));
    assert.ok(!hit(i*9));
  }
  const gallery=name=>new THREE.Box3().setFromObject(group.getObjectByName(name));
  assert.ok(Math.abs(gallery('West gallery').min.x+243.96)<.001);
  assert.equal(gallery('East gallery').max.x,-gallery('West gallery').min.x);
  assert.equal(gallery('East gallery').max.y,gallery('West gallery').max.y);
  const drapes=group.getObjectByName('Drapes');
  update(1942,true);
  assert.ok(drapes.parent.visible);
  update(2026,true);
  assert.ok(!drapes.parent.visible);
  update(1942,false);
  assert.ok(drapes.parent.visible);
  update(1942,false,false);
  assert.ok(!drapes.parent.visible);
});

test('principal ribs alternate with the drum piers and sculptures sit on all four towers',()=>{
  assert.equal(dome.piers,2*dome.ribs);
  const {group,update}=hallExterior(new THREE.MeshBasicMaterial());
  update(1942,true);
  const teams=group.getObjectByName('Corner quadrigas');
  const {position}=teams.geometry.attributes;
  const corners=new Set();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i);
    assert.ok(Math.abs(Math.abs(x)-143)<8 && Math.abs(Math.abs(z)-144)<8);
    corners.add(Math.sign(x)+','+Math.sign(z));
  }
  assert.equal(corners.size,4);
  const box=new THREE.Box3().setFromObject(teams);
  assert.ok(Math.abs(box.min.y-96.68)<.03);
  const eagles=new THREE.Box3().setFromObject(group.getObjectByName('Portico eagles'));
  assert.ok(eagles.min.x< -82 && eagles.max.x>82 && eagles.min.z>163);
  const bronze=teams.material.color.clone();
  update(2026,true);
  assert.ok(!teams.material.color.equals(bronze));
});
