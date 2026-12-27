import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {canopyOptions,plantGrove} from '../src/grove.js';

function planting(sites){
  const group=new T.Group(),grove=plantGrove(group,sites);
  grove.update(new T.Vector3(0,3,0));
  return {group,grove};
}

test('a site keeps its tree when the planting is reordered or the camera changes level',()=>{
  const sites=Array.from({length:24},(_,i)=>[(i%6)*9,Math.floor(i/6)*10]);
  function instances({group}){
    const trees=[];
    for(const m of group.children)if(m.visible && m.name.includes('crown')){
      for(let i=0;i<m.count;i++){
        const matrix=new T.Matrix4(),tint=new T.Color();
        m.getMatrixAt(i,matrix);
        m.getColorAt(i,tint);
        trees.push([matrix.elements[12],matrix.elements[14],m.name.split(' ')[0],tint.getHex(),matrix.toArray()]);
      }
    }
    return trees.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  }
  const start=planting(sites),expected=instances(start);
  assert.equal(expected.length,sites.length);
  assert.equal(new Set(expected.map(t=>t[2])).size,4);
  assert.deepEqual(instances(planting([...sites].reverse())),expected);
  for(const height of [160,800,3]){
    start.grove.update(new T.Vector3(0,height,0));
    assert.deepEqual(instances(start),expected);
  }
});

test('groves share cutouts and bark relief, retaining separate wind controls and a bounded mesh budget',()=>{
  const a=planting([[0,0]]),b=planting([[12,12]]);
  assert.notEqual(a.grove.wind,b.grove.wind);
  const tree=(group,name)=>group.getObjectByName(name);
  const bark=tree(a.group,'Oak trunk 0').material.sunlit;
  const spray=tree(a.group,'Oak crown 0').material;
  for(const property of ['map','roughnessMap','normalMap'])
    assert.ok(bark[property]===tree(b.group,'Lime trunk 0').material.sunlit[property]);
  assert.ok(spray.map===tree(b.group,'Plane crown 0').material.map);
  const {data}=spray.map.image;
  let coverage=0;
  for(let i=3;i<data.length;i+=4)coverage+=data[i]/255;
  assert.ok(coverage*4/data.length>spray.alphaTest,'coarse mip preserves leaf colour and coverage');
  assert.ok(spray.sunlit.isMeshLambertMaterial);
  assert.ok(bark.vertexColors);
  const faces=m=>(m.geometry.index??m.geometry.attributes.position).count/3;
  for(const name of ['Lime','Plane','Maple','Oak']){
    const budgets=[7400,572,164];
    for(const [level,limit] of budgets.entries()){
      const trunk=tree(a.group,name+' trunk '+level),crown=tree(a.group,name+' crown '+level);
      assert.ok(faces(trunk)+faces(crown)<=limit);
      assert.ok(trunk.geometry.attributes.color.count===trunk.geometry.attributes.position.count);
    }
  }
});

test('city and avenue share a mipmapped canopy with a solid trunk sample and open edges',()=>{
  const {map,alphaTest}=canopyOptions();
  assert.equal(map,canopyOptions().map);
  assert.ok(map.generateMipmaps);
  const {data,width,height}=map.image;
  const visible=(x,y)=>data[4*(x+y*width)+3]/255>=alphaTest;
  assert.ok(visible(width/2,height/2));
  assert.ok(!visible(0,0));
  let coverage=0;
  for(let i=3;i<data.length;i+=4)coverage+=data[i]/255;
  assert.ok(coverage/(width*height)>alphaTest);
});
