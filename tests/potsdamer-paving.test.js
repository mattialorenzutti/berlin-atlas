import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {decode,footprintIndex} from '../src/geography.js';
import {shopArcades,shopFrame} from '../src/potsdamer-shops.js';
import {arcadeLights,promenadePaving} from '../src/potsdamer-paving.js';
import {promenadeLine,promenadeSurface,surfaceHeight} from '../src/tiergarten-plan.js';
import {floorAt,starts,walkerCollision} from '../src/walking.js';
import {AXIS_ANGLE,AXIS_ORIGIN} from '../src/alignment.js';
import {sprayOptions} from '../src/grove.js';

test('longitudinal stone courses cover the mitred footprint with a flush copper inlay',()=>{
  const g=promenadePaving(),p=g.attributes.position;
  const {points,y,phase}=promenadeSurface;
  assert.equal(phase,2026);
  const planned=points.reduce((sum,[x,z],i)=>{
    const [u,v]=points[(i+1)%points.length];
    return sum+(z*u-x*v)/2;
  },0);
  let area=0;
  const ix=g.index.array;
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    const twice=(p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a))-(p.getZ(c)-p.getZ(a))*(p.getX(b)-p.getX(a));
    assert.ok(twice>0);
    area+=twice/2;
  }
  assert.ok(Math.abs(planned-area)<.01);
  assert.equal(g.groups.length,0);
  assert.equal(g.attributes.uv.count,p.count);
  assert.equal(g.attributes.color.count,p.count);
  for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getY(i)-y)<.001);
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial());
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(let i=1;i<promenadeLine.length;i++){
    const [x,z]=promenadeLine[i-1],[u,v]=promenadeLine[i];
    const a=(x+u)/2,b=(z+v)/2,length=Math.hypot(u-x,v-z);
    for(const d of [-.25,0,.25]){
      const px=a-d*(v-z)/length,pz=b+d*(u-x)/length;
      ray.ray.origin.set(px,1,pz);
      const hit=ray.intersectObject(mesh)[0];
      assert.ok(hit && Math.abs(hit.point.y-surfaceHeight(px,pz,true))<.001);
      const colors=g.attributes.color;
      const red=colors.getX(hit.face.a)/colors.getY(hit.face.a);
      assert.equal(red>1.8,d===0);
    }
  }
  g.dispose();mesh.material.dispose();
});

test('2026 walk and arcade remain clear with the actual city tile and planted furniture',()=>{
  const tile=readFileSync('public/data/detail/389_5818.bin');
  const {buckets,potsdamerWalls}=decode(tile.buffer.slice(tile.byteOffset,tile.byteOffset+tile.length),-2000,2000);
  const cafe=potsdamerWalls.find(w=>w.shop?.label==='CAFÉ');
  const {point}=shopFrame(cafe);
  const shops=shopArcades(potsdamerWalls);
  const footprints=[footprintIndex(buckets[0]),footprintIndex(buckets[2]),shops.blocked];
  const blocked=walkerCollision({modern:true,germania:true,trees:true,cityBlocked:(x,z)=>footprints.some(f=>f(x,z))});
  const start=starts(true,true).find(p=>p.view==='platz-walk');
  assert.ok(start && !blocked(start.x,start.z));
  assert.ok(!starts(true,false).some(p=>p.view==='platz-walk'));
  const promenade=new T.Mesh(promenadePaving(),new T.MeshBasicMaterial());
  promenade.position.set(AXIS_ORIGIN.x,0,AXIS_ORIGIN.z);
  promenade.rotation.y=AXIS_ANGLE;
  promenade.updateMatrixWorld();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  for(const d of [1.8,6.5,9]){
    for(let s=0;s<=90.5;s+=.25){
      const [x,z]=point(s,d);
      assert.ok(!blocked(x,z),[s,d].join());
      const height=floorAt(x,z,true,true);
      assert.equal(height,.39);
      if(s%1===0){
        ray.ray.origin.set(x,1,z);
        const hit=ray.intersectObject(promenade)[0];
        assert.ok(hit && Math.abs(hit.point.y-height)<.001);
      }
    }
  }
  for(const beam of arcadeLights())assert.equal(surfaceHeight(beam.x,beam.z,true),.39);
  // Unloading a detailed city tile must not release the shared tree texture.
  const {map}=sprayOptions();
  const disposed=()=>assert.fail('unloaded a shared atlas');
  map.addEventListener('dispose',disposed);
  assert.ok(shops.children.some(child=>child.material.map===map));
  shops.dispose();
  map.removeEventListener('dispose',disposed);
  promenade.geometry.dispose();promenade.material.dispose();
});
