import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RUNDER_PLATZ} from '../src/alignment.js';
import {allianzPlan,runderBlocks,runderConflict,inside} from '../src/runder-plan.js';
import {buildTourism} from '../src/tourism.js';
import {buildAllianz} from '../src/allianz.js';

const lot=runderBlocks.find(p=>p.name==='East crescent');
const {radius,bays,pitch}=allianzPlan;
const point=(bay,r)=>[r*Math.cos(bay*pitch/radius),RUNDER_PLATZ.z+r*Math.sin(bay*pitch/radius)];

test('Allianz keeps the east street line and three distinct open courts',()=>{
  assert.equal(lot.holes.length,3);
  for(const court of lot.holes)for(const [x,z] of court){
    assert.ok(inside(lot.outer,x,z));
    assert.ok(Math.hypot(x,z-RUNDER_PLATZ.z)>radius+allianzPlan.depth);
    assert.ok(!lot.holes.some(other=>other!==court && inside(other,x,z)));
  }
  for(const [x,z] of lot.outer.slice(0,allianzPlan.segments+1)){
    assert.ok(x>0);
    assert.ok(Math.abs(Math.hypot(x,z-RUNDER_PLATZ.z)-110)<1e-6);
  }
});

test('Allianz portico has 9 + 3 + 9 through arches, piers and a continuous walk',()=>{
  const parts=[];
  buildAllianz(lot,(geometry,x,y,z)=>{
    parts.push((geometry.index?geometry.toNonIndexed():geometry).translate(x,y,z));
  });
  const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial());
  const ray=new THREE.Raycaster();
  const distance=(i,height)=>{
    const [x,z]=point(i,1);
    ray.set(new THREE.Vector3(0,height,RUNDER_PLATZ.z),new THREE.Vector3(x,0,z-RUNDER_PLATZ.z));
    return ray.intersectObject(mesh)[0].distance;
  };
  assert.deepEqual([bays.filter(i=>i< -1).length,bays.filter(i=>Math.abs(i)<=1).length,
    bays.filter(i=>i>1).length],[9,3,9]);
  for(const i of bays){
    assert.ok(distance(i,2)>radius+4);
    assert.ok(distance(i,7)<radius+.1);
    assert.ok(distance(i+.5,2)<radius+.1);
    for(const modern of [true,false]){
      const blocked=(bay,r)=>runderConflict(...point(bay,r),.33,.33,true,modern);
      assert.ok(!blocked(i,radius+.7));
      assert.ok(blocked(i+.5,radius+.7));
      assert.ok(!blocked(i+.5,radius+2.5));
      assert.ok(blocked(i,radius+5));
    }
    assert.ok(runderConflict(...point(i,radius+.7)));
  }
});

test('both crescents have glazed returns, clear courtyards and a raised coping',()=>{
  for(const [block,build] of [[lot,buildAllianz],[runderBlocks.find(p=>p.name==='West crescent'),buildTourism]]){
    const parts=[],panes=[];
    build(block,(g,x,y,z,tone)=>{
      const geometry=g.index?g.toNonIndexed():g;
      parts.push(geometry.translate(x,y,z));
      if(tone===.17)panes.push(geometry);
    });
    const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial());
    const glazing=new THREE.Mesh(mergeGeometries(panes),new THREE.MeshBasicMaterial());
    const down=(x,z)=>new THREE.Raycaster(new THREE.Vector3(x,50,z),new THREE.Vector3(0,-1,0))
      .intersectObject(mesh)[0]?.point.y;
    for(const ring of [block.outer,...block.holes]){
      if(ring!==block.outer){
        const [x,z]=[0,1].map(axis=>ring.reduce((sum,p)=>sum+p[axis],0)/ring.length);
        assert.equal(down(x,z),undefined);
      }
      const walls=ring.map(([x,z],i)=>{
        const [a,b]=ring[(i+1)%ring.length],length=Math.hypot(a-x,b-z);
        return {x:(x+a)/2,z:(z+b)/2,length,dx:(a-x)/length,dz:(b-z)/length};
      });
      const {x,z,length,dx,dz}=walls.sort((a,b)=>b.length-a.length)[0];
      assert.ok(down(x,z)>block.h);
      // Cast from the outside of each long elevation towards its glazing.
      const vector=new THREE.Vector3(-dz,0,dx);
      const y=ring===block.outer?13:15;
      const ray=new THREE.Raycaster(undefined,vector,0,1.1);
      let found=false;
      for(let i=0;i<length;i+=.4){
        ray.ray.origin.set(x+(i-length/2)*dx+dz,y,z+(i-length/2)*dz-dx);
        if(ray.intersectObject(glazing).length){found=true;break;}
      }
      assert.ok(found,block.name);
    }
  }
});

test('both curved façades batch their fine relief with outward-facing normals',()=>{
  for(const [name,side,build] of [
    ['East crescent',1,buildAllianz],
    ['West crescent',-1,buildTourism]
  ]){
    const block=runderBlocks.find(p=>p.name===name);
    let batches=0;
    let joints=0;
    let rails=0;
    build(block,(geometry,x,y,z,tone)=>{
      batches++;
      if(z!==RUNDER_PLATZ.z || ![.55,.43].includes(tone))return;
      const {position,normal}=geometry.attributes;
      for(let i=0;i<position.count;i++){
        const px=position.getX(i)+x;
        const py=position.getY(i)+y;
        const pz=position.getZ(i);
        const r=Math.hypot(px,pz);
        if(Math.abs(r-radius)>.3)continue;
        const dot=(normal.getX(i)*px+normal.getZ(i)*pz)/r;
        if(tone===.55 && py>5 && py<7.3 && dot<-.98 && Math.sign(px)===side)joints++;
        if(tone===.43 && py>11 && py<15 && dot<-.98 && Math.sign(px)===side)rails++;
      }
    });
    assert.ok(joints>=21*9*6,name);
    assert.ok(rails>=21*6,name);
    assert.ok(batches<80,name);
  }
});
