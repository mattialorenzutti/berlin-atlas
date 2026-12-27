import * as T from 'three';
import {glows} from './forecourt.js';
import {landings,platform,deck,entranceDesks} from './sued-plan.js';

// Freestanding wayfinding is an aid to navigating the model, not text
// transcribed from a historical plate. Leave the blank north lintel intact.
function signMaterial(text,style){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=style==='historic'?'#3e3024':'#1c3035';ctx.fillRect(0,0,768,128);
  ctx.strokeStyle=style==='modern'?'#93d6ca':'#e8dfc5';
  ctx.lineWidth=3;ctx.strokeRect(7,7,754,114);
  ctx.font=style==='historic'?'600 65px serif':'600 65px sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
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
  const historic=new T.Group(),modern=new T.Group();
  historic.name='Südbahnhof · entrance signs 1942';
  modern.name='Südbahnhof · entrance signs 2026';
  modern.visible=false;
  group.add(historic,modern);
  const panel=new T.PlaneGeometry(6,1);
  function sign(text,x,y,z,w,angle,target=group,style='shared'){
    if(typeof document==="undefined")return;
    const key=style+'/'+text;
    if(!labels.has(key))labels.set(key,signMaterial(text,style));
    const m=new T.Mesh(panel,labels.get(key));
    m.position.set(x,y,z);m.scale.setScalar(w/6);m.rotation.y=angle;
    m.userData.noSunCast=true;
    target.add(m);
  }
  const pools=[];
  const entranceLabels=[['Fahrkartenausgabe','Abfahrt · Departures'],['Auskunft','Information']];
  entranceDesks.centers.forEach((x,i)=>{
    const [period,current]=entranceLabels[i];
    sign(period,x,3.68,13,6.5,Math.PI,historic,'historic');
    sign(current,x,3.68,13,6.5,Math.PI,modern,'modern');
    pools.push([x,11,0,8,.36]);
  });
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
  return {group,finish(isModern){
    historic.visible=!isModern;
    modern.visible=isModern;
  },light(setting){
    for(const g of [spill,lower])g.setLight(setting==='night',setting==='late');
    for(const m of labels.values())m.color.setScalar(setting==='night'?.73:1);
  }};
}

// Interpretive fittings stand inside the vestibule. Both layouts use the
// same counter envelope and leave the central walking route unobstructed.
export function buildEntrance({box},modern){
  const {centers,z,width,depth}=entranceDesks;
  for(const x of centers){
    if(modern){
      box(x,1,z,width-.16,1.1,depth-.20,'metal',.85);
      box(x,1.10,z-depth/2+.07,width-.38,.56,.12,'contemporary',.96);
      box(x,1.54,z,width,.14,depth,'trim');
      for(const offset of [-2.6,2.6]){
        box(x+offset,1.82,z,.94,.44,.13,'glass');
      }
      box(x,4.36,13.12,6.68,.075,.19,'light');
    }else{
      box(x,.62,z,width,.34,depth,'granite',.88);
      box(x,1.15,z,width-.15,.82,depth-.15,'timber');
      box(x,1.64,z,width,.19,depth,'timber',1.2);
      for(const offset of [-2.65,0,2.65]){
        box(x+offset,1.16,z-depth/2+.02,2.14,.48,.05,'timber',.87);
      }
      for(const offset of [-2.34,2.34]){
        box(x+offset,2.06,z,.12,.62,.12,'metal');
        box(x+offset,2.40,z,.43,.15,.33,'light');
      }
    }
    box(x,3.68,13.12,6.74,1.19,.19,modern?'metal':'timber');
    for(const offset of [-2.92,2.92]){
      box(x+offset,2.40,13.12,.13,3.9,.13,modern?'metal':'timber');
    }
  }
  if(modern){
    for(const x of [-5.5,5.5]){
      for(const offset of [-.16,-.08,0,.08,.16]){
        box(x+offset,deck+.018,22,.034,.022,41,'tactile');
      }
    }
  }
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
