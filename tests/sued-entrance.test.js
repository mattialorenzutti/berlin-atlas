import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,MeshBasicMaterial,Vector3} from 'three';
import {buildEntrance} from '../src/sued-fittings.js';
import {deck,entranceDesks,stationFront,terminalBlocked} from '../src/sued-plan.js';
import {southernTerminal} from '../src/suedbahnhof.js';

test('north vestibule fittings preserve the walking route in both layouts', ()=>{
  for(const modern of [false,true]){
    const fixtures=[];
    buildEntrance({box(x,y,z,width,height,depth,material){
      fixtures.push({x,y,z,width,height,depth,material});
    }},modern);
    assert.ok(fixtures.every(({z,depth})=>z-depth/2>0 && z+depth/2<60));
    assert.ok(fixtures.some(({material})=>material===(modern?'contemporary':'timber')));
    for(const {x,y,z,width,height,depth} of fixtures){
      if(y-height/2>deck+2 || y+height/2<deck+.1)continue;
      assert.ok(Math.abs(x)-width/2>=12);
      assert.ok(terminalBlocked(x,z-depth/2));
      assert.ok(terminalBlocked(x,z+depth/2));
    }
    assert.ok(!terminalBlocked(0,entranceDesks.z));
    assert.ok(!terminalBlocked(17,12));
  }
});

test('terminal switches the north vestibule fittings and signs with the year', ()=>{
  const parent=new Group();
  const plain=new MeshBasicMaterial();
  const station=southernTerminal(parent,{stone:plain},plain);
  const root=parent.children[0];
  const camera={position:new Vector3(0,2,stationFront-5)};
  station.update(camera);
  for(const year of [1942,2026,1942]){
    station.finish(year,true);
    const other=year===1942?2026:1942;
    const current=root.children.filter(mesh=>mesh.name.startsWith('Südbahnhof · entry'+year+'/'));
    const hidden=root.children.filter(mesh=>mesh.name.startsWith('Südbahnhof · entry'+other+'/'));
    assert.ok(current.length>0 && current.every(mesh=>mesh.visible));
    assert.ok(hidden.length>0 && hidden.every(mesh=>!mesh.visible));
    assert.ok(root.getObjectByName('Südbahnhof · entrance signs '+year).visible);
    assert.ok(!root.getObjectByName('Südbahnhof · entrance signs '+other).visible);
  }
  camera.position.z=stationFront-1000;
  station.update(camera);
  assert.ok(root.children.filter(mesh=>mesh.name.startsWith('Südbahnhof · entry')).every(mesh=>!mesh.visible));
  assert.ok(!root.getObjectByName('Südbahnhof · wayfinding').visible);
});
