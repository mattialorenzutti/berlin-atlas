import * as T from 'three';
import {glows} from './forecourt.js';
import {landings,platform,deck} from './sued-plan.js';

// Freestanding wayfinding is an aid to navigating the model, not text
// transcribed from a historical plate. Leave the blank north lintel intact.
function signMaterial(text){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#1c3035';ctx.fillRect(0,0,768,128);
  ctx.strokeStyle='#e8dfc5';ctx.lineWidth=3;ctx.strokeRect(7,7,754,114);
  ctx.font='600 65px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff7d8';ctx.fillText(text,384,67,710);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return new T.MeshBasicMaterial({map});
}
export function wayfinding(root){
  const group=new T.Group(),labels=new Map();
  group.name='Südbahnhof · wayfinding';
  root.add(group);
  const panel=new T.PlaneGeometry(6,1);
  function sign(text,x,y,z,w,angle){
    if(typeof document==="undefined")return;
    if(!labels.has(text))labels.set(text,signMaterial(text));
    const m=new T.Mesh(panel,labels.get(text));
    m.position.set(x,y,z);m.scale.setScalar(w/6);m.rotation.y=angle;
    m.userData.noSunCast=true;
    group.add(m);
  }
  const pools=[];
  for(const s of [-1,1]){
    for(const z of landings){
      sign(s===1?'Gleis 12 · 13':'Gleis 8 · 9',s*25.8,5.57,z,7.3,-s*Math.PI/2);
      pools.push([s*21,z,0,12,.45]);
    }
    for(const z of [165,221,277]){
      sign('Berlin Südbahnhof',s*31.5,-3.6,z,6,Math.PI);
      sign('Berlin Südbahnhof',s*31.5,-3.6,z+.2,6,0);
    }
    for(const x of [26,75,122,172]){
      pools.push([s*x,-5,0,17,.57],[s*x,484,0,18,.5]);
    }
  }
  for(let z=80;z<380;z+=40)for(const x of [-15,0,15])pools.push([x,z,0,16,.32]);
  for(const z of [32,411])pools.push([0,z,0,24,.5]);
  const spill=glows(root,pools,deck,false);
  const lower=glows(root,[165,221,277].flatMap(z=>[-32,32].map(x=>[x,z,0,5.6,.43])),platform,false);
  return {group,light(setting){
    for(const g of [spill,lower])g.setLight(setting==='night',setting==='late');
    for(const m of labels.values())m.color.setScalar(setting==='night'?.73:1);
  }};
}

export function buildFittings({box,add}){
  for(const s of [-1,1]){
    for(const z of landings){
      box(s*26,5.57,z,.36,1.42,7.65,'metal');
      for(const dz of [-2.8,2.8])box(s*26,19,z+dz,.15,26,.15,'metal');
    }
    for(const z of [165,221,277]){
      box(s*31.5,-3.6,z+.1,6.15,1.13,.17,'metal');
      for(const dx of [-2.7,2.7]){
        box(s*31.5+dx,17.6,z+.1,.105,41.4,.105,'metal');
        box(s*31.5+dx,-4.24,z+.1,.59,.15,.51,'light');
      }
    }
  }
  // A double-sided clock hangs from each entrance hall beam.
  for(const [z,ceiling] of [[29,53.6],[403,48.1]]){
    const y=15.4;
    box(0,(ceiling+y+3)/2,z,.38,ceiling-y-3,.38,'metal');
    for(const [r,d,kind] of [[3.84,.62,'metal'],[3.47,.76,'light']])
      add(new T.CylinderGeometry(r,r,d,60).rotateX(Math.PI/2),0,y,z,kind,kind==='light'?.68:1);
    for(const s of [-1,1]){
      for(let i=0;i<60;i++){
        const a=i*Math.PI/30;
        add(new T.BoxGeometry(i%5?.054:.15,i%5?.19:.56,.08).rotateZ(-a),
          3.04*Math.sin(a),y+3.04*Math.cos(a),z+.41*s,'shadow');
      }
      for(const [a,len] of [[-Math.PI*.64,2.01],[Math.PI/3,2.69]]){
        add(new T.BoxGeometry(.17,len,.13).rotateZ(-s*a),
          s*len/2*Math.sin(a),y+len/2*Math.cos(a),z+.49*s,'shadow');
      }
    }
  }
}
