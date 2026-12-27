import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4,PerspectiveCamera} from 'three';
import {historicSquare} from '../src/historic-square.js';
import {civicSquare,lawns} from '../src/civic-square.js';
import {forecourtStudy,gardens} from '../src/forecourt.js';

test('the two square finishes differ while the uncut forecourt shares its geometry',()=>{
  const {group,civicPaving,pavingMaterials,setGardens}=historicSquare();
  const apron='Großer Platz · continuous forecourt paving';
  const historic=group.getObjectByName(apron),civic=civicPaving.getObjectByName(apron);
  assert.equal(historic.geometry,civic.geometry);
  assert.ok(!pavingMaterials[0].color.equals(pavingMaterials[1].color));
  assert.equal(historic.material,pavingMaterials[0]);
  assert.equal(civic.material,pavingMaterials[1]);
  setGardens(true);
  assert.notEqual(historic.geometry,civic.geometry);
  assert.equal(civic.material,pavingMaterials[1]);
});

test('lawn color varies at metre UVs and has the same bounds in both material modes',()=>{
  const {group,setMaterials}=civicSquare(true);
  for(const [index,[[left,top],,[right,bottom]]] of lawns.entries()){
    const lawn=group.getObjectByName('Civic lawn '+(index+1));
    const {position,color,uv}=lawn.geometry.attributes;
    lawn.geometry.computeBoundingBox();
    const {min,max}=lawn.geometry.boundingBox;
    assert.deepEqual([min.x,min.z,max.x,max.z],[left,top,right,bottom]);
    assert.ok(Math.abs(min.y)<1e-8 && Math.abs(max.y)<1e-8);
    assert.ok(new Set(color.array).size>30);
    for(let i=0;i<uv.count;i++){
      assert.equal(uv.getX(i),position.getX(i));
      assert.equal(uv.getY(i),-position.getZ(i));
    }
    for(const enabled of [true,false]){
      setMaterials(enabled);
      assert.equal(lawn.material.vertexColors,true);
    }
  }
});

test('a single planting batch fits the twenty islands and culls at distance',()=>{
  const {proposal,update,reflectors}=forecourtStudy(new Group(),new Group());
  const sedges=proposal.getObjectByName('Water gardens · island sedges');
  assert.equal(sedges.count,240);
  assert.ok(reflectors.includes(sedges));
  const matrix=new Matrix4();
  for(let i=0;i<sedges.count;i++){
    sedges.getMatrixAt(i,matrix);
    const [x,y,z]=matrix.elements.slice(12,15);
    const basin=gardens[Math.floor(i/60)];
    assert.ok(Math.abs(y-1.17)<1e-6);
    assert.ok(Math.abs(x-basin.x-Math.sign(basin.x)*25)<5.85);
    const island=Math.floor(i/12)%5-2;
    assert.ok(Math.abs(z-basin.z-island*9)<4.05);
  }
  const camera=new PerspectiveCamera();
  camera.position.set(105,3,gardens[0].z);
  update(camera,0,true,true);
  assert.equal(sedges.visible,true);
  update(camera,0,false,true);
  assert.equal(sedges.visible,false);
  camera.position.y=500;
  update(camera,0,true,true);
  assert.equal(sedges.visible,false);
});
