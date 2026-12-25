import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Surveyed wall endpoints in the local city frame, to the decimetre of the
// detail tiles. Side faces the promenade. Tenancies and arcades are proposals.
const fronts=[
  [-1390.8,1192.4,-1363.1,1172.5,1,'BÜCHER',true],
  [-1346.4,1159.4,-1339.9,1154.7,1,'ATELIER'],
  [-1318.1,1141.5,-1293.4,1123.8,1,'CAFÉ',true],
  [-1293.4,1123.8,-1280.2,1114.4,1,'GALERIE',true],
  [-1280.2,1114.4,-1275.5,1111,1,'',true],
  [-1275.5,1111,-1244.5,1088.8,1,'FOYER',true],
  [-1384.7,1225,-1372.9,1216.5,-1,'BLUMEN'],
  [-1364,1210.1,-1348.6,1199.1,-1,'BISTRO'],
  [-1309.9,1175.4,-1300.5,1168.7,-1,'STUDIO'],
  [-1286.6,1152.1,-1265.7,1137.2,-1,'MARKT',true],
  [-1265.7,1137.2,-1259.5,1132.7,-1,'',true],
  [-1259.5,1132.7,-1222,1105.8,-1,'PASSAGE',true]
];
const key=(x,z,u,v)=>[x,z,u,v].join('/');
const frontage=new Map(fronts.map(([x,z,u,v,side,label,arcade],index)=>
  [key(x,z,u,v),{side,label,arcade,index}]));
export function shopFront({a,b,bottom}){
  return bottom===0 && frontage.get(key(a.x,a.z,b.x,b.z));
}

// The same facade frame drives the meshes, display glass and walk obstacles.
export function shopFrame({a,b,width,shop}){
  const origin=shop.side>0?a:b;
  const dx=(b.x-a.x)/width*shop.side,dz=(b.z-a.z)/width*shop.side;
  const point=(u,d)=>[origin.x+u*dx-d*dz,origin.z+u*dz+d*dx];
  const matrix=(u,y,d,w,h,l)=>{
    const [x,z]=point(u,d);
    return new THREE.Matrix4().set(dx*w,0,-dz*l,x,0,h,0,y,dz*w,0,dx*l,z,0,0,0,1);
  };
  const obstacles=[];
  function block(u,d,w,l){
    obstacles.push((x,z)=>{
      const a=x-origin.x,b=z-origin.z;
      return Math.abs(a*dx+b*dz-u)<w/2+.31 && Math.abs(b*dx-a*dz-d)<l/2+.31;
    });
  }
  return {matrix,block,obstacles,point};
}

const bronze=0x473c31,brass=0xc79b60,stone=0xdac9ac,iron=0x293739,teak=0xab643b;
const light=0xffe2a3;
function signs(labels){
  const canvas=document.createElement('canvas');
  canvas.width=768;
  canvas.height=128*labels.length;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#293331';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#ffe3af';
  ctx.font='bold 66px sans-serif';
  ctx.textAlign='center';
  const parts=labels.map(({matrix,label},i)=>{
    ctx.fillText(label.split('').join(' '),384,128*i+88);
    const plane=new THREE.PlaneGeometry().applyMatrix4(matrix);
    const uv=plane.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setY(j,1-(i+1-uv.getY(j))/labels.length);
    return plane;
  });
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return new THREE.Mesh(mergeGeometries(parts),new THREE.MeshBasicMaterial({map,transparent:true}));
}

export function shopArcades(walls){
  const group=new THREE.Group(),solids=[],glazing=[],plants=[],lamps=[],labels=[],tests=[],round=[];
  group.name='Potsdamer Platz · street fronts 2026';
  for(const wall of walls){
    if(!wall.shop)continue;
    const {width,shop:{index,label,arcade}}=wall;
    const {matrix,block,obstacles}=shopFrame(wall);
    const box=(x,y,z,w,h,l,color)=>solids.push([matrix(x,y,z,w,h,l),color]);
    const disc=(x,y,z,r,h,color)=>round.push([matrix(x,y,z,r,h,r),color]);
    const glow=(x,y,z,w,h,l)=>lamps.push([matrix(x,y,z,w,h,l),light]);
    const cols=Math.max(2,Math.round(width/3.25)),bay=width/cols;
    const mid=Math.floor(cols/2),door=(mid+.5)*bay;
    const trim=index%3===0?bronze:iron;
    // Plinth and recessed displays behind a continuous metal window wall.
    box(width/2,1.88,.06,width,3.76,.12,trim);
    block(width/2,.24,width,.48);
    box(width/2,3.64,.33,width,.23,.7,stone);
    box(width/2,3.47,.36,width,.055,.75,brass);
    for(let j=0;j<cols;j++){
      const x=(j+.5)*bay,w=bay-.13;
      const entry=label && j===mid;
      const books=label==='BÜCHER'||label==='MARKT';
      const cafe=label==='CAFÉ'||label==='BISTRO';
      const base=entry?0:.53;
      box(x,1.76,.14,w,2.9,.06,entry?0x23343a:cafe?0x76412a:0x564639);
      if(entry){
        for(const s of [-1,1]){
          box(x+s*.055,1.56,.54,.069,2.53,.085,trim);
          box(x+s*.18,1.51,.62,.032,.94,.037,brass);
          for(const y of [1.08,1.94])box(x+s*.18,y,.566,.032,.035,.11,brass);
          box(x+s*.68,.54,.53,1.16,.16,.05,bronze);
        }
        box(x,2.81,.5,w,.092,.15,brass);
        box(x,.38,.56,w,.06,.24,stone);
        labels.push({label,matrix:matrix(x,3.13,.57,Math.min(3.1,w),.51,1)});
        // A two-sided projecting sign can be read along the arcade.
        if(arcade){
          const u=x-bay*.65;
          box(u,3.24,1.41,.045,.43,.055,brass);
          box(u,2.97,1.41,.11,.37,1.35,brass);
          for(const s of [-1,1]){
            const sign=matrix(u+.06*s,2.97,1.41,1,.31,1.29);
            labels.push({label,matrix:sign.multiply(new THREE.Matrix4().makeRotationY(s*Math.PI/2))});
          }
        }
      }else{
        box(x,.31,.31,w,.63,.58,stone);
        box(x,.64,.32,w,.06,.62,bronze);
        box(x,2.84,.51,w,.07,.13,trim);
        box(x,1.72,.51,.055,2.18,.12,trim);
        if(books){
          const colors=[0xad6841,0xfaddaa,0x688781,0x833f30,0xd6b777,0x344b53];
          for(let k=0;k<4;k++){
            const y=.75+k*.46;
            box(x,y,.29,w,.055,.22,teak);
            for(let i=0;i<14;i++){
              const h=.20+((i*7+k*9+j)%11)*.016;
              box(x+(i-6.5)*w/15,y+.03+h/2,.3,w/16,h,.17,colors[(i*7+j+k*5)%6]);
            }
          }
        }else if(cafe){
          box(x,1.01,.29,w,.66,.22,teak);
          box(x,1.36,.31,w,.055,.29,stone);
          for(const s of [-1,1]){
            const u=x+s*w*.24;
            box(u,2.72,.32,.021,.84,.02,iron);
            box(u,2.33,.32,.42,.16,.2,brass);
            glow(u,2.22,.33,.31,.07,.19);
            box(u,1.46,.34,.16,.15,.14,0xffeacf);
          }
        }else{
          box(x,1.77,.2,w*.68,1.88,.05,0xe8d5b7);
          box(x,1.8,.24,w*.51,1.47,.045,j%2?0x326364:0xb45e40);
          box(x+w*.10,1.65,.275,w*.18,1.18,.04,0xe7ad58);
          box(x-w*.12,1.98,.285,w*.21,.86,.04,0x243e46);
        }
        glow(x,2.72,.33,w*.82,.038,.08);
      }
      glazing.push([matrix(x,(3.43+base)/2,.464,w,3.43-base,.025),0x91bfce]);
    }
    for(let j=0;j<=cols;j++){
      const wide=j%3===0||j===cols;
      box(j*bay,1.73,.33,wide?.23:.13,3.46,.63,wide?stone:trim);
      box(j*bay,1.73,.66,.04,3.46,.035,brass);
    }
    // Long covered walk on the broad frontages. Smaller shops get a single canopy.
    const span=arcade?width:4.5,centre=arcade?width/2:door,depth=arcade?3.32:1.77;
    box(centre,3.66,depth/2,span,.22,depth,trim);
    box(centre,3.51,depth/2,span,.08,depth-.12,teak);
    box(centre,3.59,depth,span,.064,.08,brass);
    for(let k=1;k<depth*6;k++)box(centre,3.455,k/6,span,.035,.033,bronze);
    glow(centre,3.428,depth-.53,span-.14,.035,.067);
    if(arcade){
      const n=Math.max(1,Math.round(width/6.4));
      for(let k=0;k<=n;k++){
        // Shared canopy seams have one post, on the longer wing.
        if(!label || (index===3 && k===0))continue;
        const u=.34+(width-.68)*k/n;
        box(u,1.72,2.99,.33,3.46,.39,stone);
        box(u,.35,2.99,.44,.95,.5,trim);
        box(u,.86,2.99,.45,.065,.51,brass);
        box(u,3.29,2.99,.45,.36,.51,trim);
        box(u,3.4,1.72,.19,.12,3,trim);
        block(u,2.99,.44,.5);
      }
    }
    if(label==='BISTRO'){
      // Leave the central approach clear of the terrace.
      for(const u of [2.2,5.6,width-3]){
        const d=3.6;
        disc(u,1.14,d,.48,.064,stone);
        disc(u,.78,d,.055,.71,iron);
        disc(u,.42,d,.28,.11,iron);
        for(const s of [-1,1]){
          const a=u+.74*s;
          for(const t of [-1,1]){
            box(a+.2*s,.83,d+.18*t,.036,.9,.036,iron);
            box(a-.17*s,.59,d+.18*t,.036,.48,.036,iron);
          }
          for(let j=0;j<3;j++){
            box(a,.84,d+(j-1)*.153,.47,.055,.138,teak);
            box(a+.214*s,1.03+j*.097,d,.048,.08,.46,teak);
          }
          disc(u+.24*s,1.24,d,.068,.13,0xffeace);
        }
        block(u,d,2,.97);
      }
    }
    if(arcade && width>18){
      // Offset the planters and timber seats from both the doors and walking line.
      for(const s of [-1,1]){
        const u=width/2+s*width*.29,d=4.33;
        box(u,.59,d,2.95,.67,.86,iron);
        box(u,.92,d,3,.07,.91,brass);
        for(let i=0;i<24;i++){
          const h=.4+.22*Math.sin(i*9+index);
          plants.push([matrix(u+(i-11.5)*.108,1+h*.22,d+.16*Math.sin(i*7.9),.2,h*.55,.19),
            [0x526733,0x7d913c,0x455f40,0x64834a,0x769250][i%5]]);
        }
        block(u,d,3,.91);
        if(shopSeat(index,s)){
          for(const t of [-1,1])box(u+t*.87,.54,d+.77,.15,.52,.54,iron);
          for(let i=0;i<5;i++)box(u,.82,d+.53+i*.122,2.54,.09,.106,teak);
          block(u,d+.77,2.54,.64);
        }
      }
    }
    tests.push(...obstacles);
  }
  function batch(items,geometry,options){
    if(!items.length)return;
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial(options),items.length);
    items.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new THREE.Color(color))});
    group.add(mesh);
  }
  batch(solids,new THREE.BoxGeometry());
  batch(round,new THREE.CylinderGeometry(1,1,1,20));
  batch(plants,new THREE.DodecahedronGeometry(1,0));
  batch(glazing,new THREE.BoxGeometry(),{transparent:true,opacity:.32,depthWrite:false});
  batch(lamps,new THREE.BoxGeometry(),{transparent:true});
  if(labels.length && typeof document!=='undefined')group.add(signs(labels));
  group.blocked=(x,z)=>tests.some(f=>f(x,z));
  group.dispose=()=>{
    group.removeFromParent();
    for(const mesh of group.children){
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
      mesh.dispose?.();
    }
  };
  return group;
}

function shopSeat(index,side){
  return index>=6 || (index===0 && side<0);
}
