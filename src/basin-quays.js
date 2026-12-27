import * as T from 'three';
import {plantGrove} from './grove.js';
import {glows} from './forecourt.js';
import {visitors} from './visitors.js';
import {stops,treeSites,seats,lampSites,parks} from './basin-paths.js';

function batch(group,name,parts,geometry=new T.BoxGeometry()){
  const material=new T.MeshBasicMaterial();
  const mesh=new T.InstancedMesh(geometry,material,parts.length);
  const matrix=new T.Matrix4(),scale=new T.Vector3(),ink=new T.Color();
  parts.forEach(([x,y,z,w,h,d,color,slope=0],i)=>{
    matrix.makeRotationZ(slope).scale(scale.set(w,h,d)).setPosition(x,y,z);
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,ink.setHex(color));
  });
  mesh.name=name;
  group.add(mesh);
  return material;
}

export function quays(parent){
  const historic=new T.Group(),modern=new T.Group(),trees=new T.Group();
  historic.name='Becken · 1942';
  modern.name='Becken · 2026';
  parent.add(historic,modern);modern.add(trees);
  const paving=[],old=[],now=[],lanterns=[],led=[],people=[];
  const stone=0xc7bda9,trim=0x8f8574,bronze=0x494944,wood=0xb78656,steel=0x324746;
  for(const side of [-1,1]){
    // The inner promenade is two metres above datum. Taper its back edge
    // to the building apron instead of leaving a vertical drop to the doors.
    const pitch=Math.atan2(1.74,19);
    paving.push([side*246.5,1.08,-600,Math.hypot(19,1.74),.1,1200,stone,-side*pitch],
      [side*348,.204,-600,184,.112,1200,0xafa696]);
    for(const x of [215.6,221,231,236.6]){
      paving.push([side*x,2.013,-600,.28,.026,1200,trim]);
    }
    for(let z=-6;z>-1200;z-=12)paving.push([side*226,2.01,z,21.8,.012,.095,trim]);
    for(const z of [-368,-842]){
      paving.push([side*348,.276,z,184,.03,11,0x686868]);
      for(const k of [-1,1])paving.push([side*348,.31,z+k*5.65,184,.12,.42,stone]);
    }
    for(const z of stops){
      // Only the civic reuse projects over water. Gaps in the outer rails
      // connect each shelter directly to the upper terrace.
      const x=175*side;
      now.push([x,1.81,z,22,.44,28,wood],[side*200,1.81,z,30,.44,8,wood]);
      for(let k=-13;k<=13;k++)now.push([x,2.033,z+k,22,.016,.035,bronze]);
      for(const s of [-1,1]){
        for(const u of [168,182]){
          now.push([side*u,4.1,z+s*10,.3,4.2,.3,steel]);
          for(const v of [-1,1])now.push([side*u,.94,z+s*10+v,.5,1.75,.5,steel]);
        }
        now.push([x,3.13,z+s*13.8,22,.09,.12,bronze]);
        for(let k=-10;k<=10;k+=2)now.push([x+k,2.58,z+s*13.8,.07,1.1,.07,bronze]);
        led.push([x,6.06,z+s*9,13,.08,.14,0xffe7ba]);
      }
      now.push([x,6.29,z,16,.28,23,steel]);
      for(let i=-10;i<=10;i++)now.push([x,6.48,z+i,15,.12,.73,0x587976]);
      for(let i=-2;i<=2;i++)people.push({x:side*(173+i*2.6),z:z+Math.sin(i*8)*7,base:2.04,angle:-side*1.57,pose:i?'stand':'phone'});
    }
  }
  for(const z of [26,-1226]){
    for(const k of [-1,1])paving.push([0,2.017,z+k*8,427,.03,.46,trim]);
  }
  for(const {x,z,w,d} of parks){
    old.push([x,.293,z,w,.06,d,0xbeb6a6]);
    for(const s of [-1,1])old.push([x+s*(w/2-1),.34,z,1,.06,d,trim]);
    now.push([x,.32,z,w,.12,d,stone],[x,.394,z,w-.75,.08,d-.75,0x78945c],
      [x,.45,z,6,.08,d,stone],[x,.45,z,w,.08,4,stone]);
    for(const s of [-1,1])for(const k of [-1,1])
      now.push([x+s*17,.69,z+k*25,21,.55,1.6,0x536b42]);
  }
  for(const [x,z] of lampSites){
    old.push([x,5.78,z,.25,7.56,.25,bronze],[x,2.63,z,.58,1.26,.58,bronze],
      [x,9.56,z,.92,.2,.92,bronze],[x,10.84,z,1.05,.25,1.05,bronze],[x,11.08,z,.57,.23,.57,bronze]);
    lanterns.push([x,10.18,z,.73,1.1,.73,0xffe7c7]);
    now.push([x,4.84,z,.19,5.68,.19,steel],[x,7.7,z,.4,.17,2.4,steel]);
    led.push([x,7.58,z,.39,.08,2.32,0xffeed5]);
  }
  for(const [x,z] of seats){
    for(const k of [-1,1])now.push([x,2.24,z+1.3*k,.62,.47,.17,steel]);
    for(let k=-2;k<=2;k++)now.push([x+.135*k,2.49,z,.115,.1,3.4,wood]);
    now.push([x+Math.sign(x)*.32,2.78,z,.08,.44,3.4,wood]);
  }
  batch(parent,'Quay stone and joints',paving);
  batch(historic,'Stone forecourts and standards',old);
  batch(modern,'Garden walks, decks and shelters',now);
  const labels=[batch(historic,'Quay lanterns',lanterns),batch(modern,'Promenade lights',led)];
  for(const m of labels)m.sunlit=new T.MeshStandardMaterial({emissive:0xffddab});
  const spill=glows(parent,lampSites.map(([x,z])=>[x,z,0,22,.5]),2,false);
  const decks=glows(modern,stops.flatMap(z=>[-175,175].map(x=>[x,z,0,14,.65])),2.04,false);
  const crowd=visitors(modern,people,true,{byPerson:new Map()},true);
  modern.children.at(-1).name='Basin visitors';
  const groves=[true,false].map(high=>{
    const group=new T.Group();
    group.position.y=(high?2:.43)-.55;
    trees.add(group);
    return plantGrove(group,treeSites.filter(([x])=>(Math.abs(x)<240)===high));
  });
  function update(eye,civic,light,wind){
    historic.visible=!civic;modern.visible=civic;
    const night=light==='night',late=light==='late';
    for(const m of labels)m.sunlit.emissiveIntensity=night?2.1:late ? .56 : 0;
    spill.setLight(night,late);decks.setLight(night,late);
    if(!civic)return false;
    crowd(eye);
    let near=false;
    if(trees.visible)for(const grove of groves){
      grove.wind.value=wind;
      near=grove.update(eye)||near;
    }
    return near;
  }
  return {trees,update};
}
