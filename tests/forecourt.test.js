import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {forecourtStudy} from '../src/forecourt.js';
import {walkerCollision} from '../src/walking.js';
import {pointOnAxis} from '../src/alignment.js';
import {forecourt} from '../src/square.js';

test('pavilion belongs only to 2026 and paving light follows the time',()=>{
  const historic=new Group(),civic=new Group();
  const {proposal,light}=forecourtStudy(historic,civic);
  assert.equal(proposal.parent,civic);
  assert.equal(historic.getObjectByName(proposal.name),undefined);
  proposal.traverse(o=>{
    if(o.geometry)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
  });
  for(const setting of ['night','late','day']){
    light(setting);
    for(const root of [historic,civic])root.traverse(o=>{
      if(o.name==='Pavement light')assert.equal(o.parent.visible,setting!=='day');
    });
  }
});

test('axis stays open and only visible pavilion elements obstruct walks',()=>{
  for(const [modern,pavilion] of [[true,true],[true,false],[false,false]]){
    const collision=walkerCollision({germania:true,modern,pavilion,cityBlocked:()=>false});
    function hit(u,v){
      const {x,z}=pointOnAxis(v,u);
      return !!collision(x,z);
    }
    for(let v=0;v<=140;v++)assert.equal(hit(0,v),false,'axis '+v);
    assert.equal(hit(27,forecourt.z),pavilion);
    assert.equal(hit(105,forecourt.z-36),pavilion);
    assert.equal(hit(172,10),!modern);
    assert.equal(hit(54,forecourt.z-48),modern);
  }
});
