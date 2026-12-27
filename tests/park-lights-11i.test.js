import test from 'node:test';
import assert from 'node:assert/strict';
import {AdditiveBlending,Group,MeshBasicMaterial,Vector3} from 'three';
import {parkLighting} from '../src/park-lights.js';
import {avenueLights,surfaceHeight} from '../src/tiergarten-plan.js';

function lights(modern){
  const parent=new Group();
  const {group,setLight}=parkLighting(parent,modern);
  assert.equal(group.parent,parent);
  return {setLight,body:group.getObjectByName('Lamp posts and housings'),
    optics:group.getObjectByName('Lamp optics'),spill:group.getObjectByName('Pavement light'),
    halos:group.getObjectByName('Lantern halos')};
}

test('Tiergarten fixtures use all shared positions and switch optics at dusk',()=>{
  const historic=lights(false),modern=lights(true);
  assert.equal(historic.halos.count,2*avenueLights.length);
  assert.equal(modern.halos,undefined);
  for(const {setLight,body,optics,spill,halos} of [historic,modern]){
    const pos=body.geometry.getAttribute('position');
    for(const [x,z] of avenueLights){
      let foot=false;
      for(let i=0;i<pos.count && !foot;i++)
        foot=pos.getY(i)<1 && Math.hypot(pos.getX(i)-x,pos.getZ(i)-z)<.01;
      assert.ok(foot,`lamp post at ${x}, ${z}`);
    }
    const daytime=optics.material;
    for(const setting of ['day','late','night','flat','night','day']){
      setLight(setting);
      const lit=setting==='night'||setting==='late';
      assert.equal(spill.visible,lit);
      assert.equal(optics.material===daytime,!lit);
      if(lit)assert.ok(optics.material.sunlit.emissiveIntensity>0);
      if(halos)assert.equal(halos.visible,setting==='night');
      assert.equal(spill.material.opacity,setting==='night'?1:.25);
    }
  }
});

test('Tiergarten spill faces up, follows ground layers and has distinct era photometry',()=>{
  const tint=[];
  for(const modern of [false,true]){
    const {spill}=lights(modern);
    const {geometry,material}=spill;
    assert.ok(material instanceof MeshBasicMaterial);
    assert.equal(material.vertexColors,true);
    assert.equal(material.blending,AdditiveBlending);
    assert.equal(material.depthWrite,false);
    assert.equal(spill.userData.noSunCast,true);
    const {position,color}=geometry.attributes;
    const index=geometry.index;
    const [a,b,c]=Array.from({length:3},(_,i)=>new Vector3().fromBufferAttribute(position,index.getX(i)));
    assert.ok(b.sub(a).cross(c.sub(a)).y>0);
    for(let i=0;i<position.count;i+=173){
      const x=position.getX(i),z=position.getZ(i);
      assert.ok(Math.abs(position.getY(i)-surfaceHeight(x,z,modern)-.027)<.0001);
    }
    let peak=0;
    for(let i=1;i<color.count;i++)if(color.getX(i)>color.getX(peak))peak=i;
    tint.push(color.getZ(peak)/color.getX(peak));
    assert.equal(color.getX(0),0);
  }
  assert.ok(tint[1]>tint[0]);
});
