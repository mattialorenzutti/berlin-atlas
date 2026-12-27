import * as THREE from 'three';
import {boulevardBlocks,bx,bz} from './boulevard-plan.js';
import {openingFronts} from './boulevard-openings.js';

const culturalBlocks=boulevardBlocks.filter(({name})=>name.startsWith('ET'));

const profiles={
  ET1:{pitch:8.8,tiers:[.38,.68],width:.58,head:.18,pier:.86,stone:1.08,band:.80},
  ET2:{pitch:11,tiers:[.55],width:.49,head:.37,pier:1.15,stone:1.03,band:.89},
  ET3:{pitch:9.8,tiers:[.32,.56,.77],width:.43,head:.16,pier:.72,stone:1.09,band:.77},
  ET4:{pitch:8.5,tiers:[.59],width:.73,head:.39,pier:.91,stone:1.05,band:.84},
  ET5:{pitch:9.7,tiers:[.35,.65],width:.58,head:.23,pier:.66,stone:1.11,band:.75}
};

function prism(ring,height){
  const shape=new THREE.Shape(ring.map(([x,z])=>new THREE.Vector2(x,-z)));
  return new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2);
}

function elevation({add,glass,metal,bronze=metal},block,ring,isCourt,profile,relief){
  const {h,name}=block;
  const portal=openingFronts.find(front=>front.name===name);
  const {pitch,tiers,width,head,pier,stone,band}=profile;

  for(const [edge,[x,z]] of ring.entries()){
    if(!isCourt && edge===portal?.edge)continue;
    const [nextX,nextZ]=ring[(edge+1)%ring.length];
    const dx=nextX-x,dz=nextZ-z,length=Math.hypot(dx,dz);
    const tx=dx/length,tz=dz/length,nx=tz,nz=-tx;
    const angle=Math.atan2(-dz,dx);
    const strip=(u,y,out,w,height,d,tone,sink=add)=>
      sink(new THREE.BoxGeometry(w,height,d).rotateY(angle),
        x+tx*u+nx*out,y,z+tz*u+nz*out,tone);
    const gardenGallery=name==='ET4' && !isCourt && edge===9;
    const gardenWing=name==='ET5' && !isCourt && edge===3;
    const gardenFront=gardenGallery || gardenWing;
    strip(length/2,1.63,.23,length,2.42,.47,band,relief.add);
    strip(length/2,h-2.02,.18,length,.46,.49,band,relief.add);
    if(isCourt){
      strip(length/2,h*.51,.12,length,.31,.39,stone);
    }else{
      strip(length/2,3.05,.28,length,.42,.62,stone,relief.add);
      strip(length/2,h-1.24,.27,length,.31,.68,stone,relief.add);
      if(name==='ET2')strip(length/2,h*.29,.31,length,.68,.68,band,relief.add);
    }
    if(length<5)continue;
    let count=Math.max(1,Math.round((length-2.2)/(isCourt?12.5:pitch)));
    if(gardenFront && count%2===0)count++;
    const spacing=(length-2.2)/count;
    const panes=isCourt?[.35,.66]:tiers;

    for(let i=0;i<count;i++){
      const u=1.1+spacing*(i+.5);
      const door=gardenFront && Math.abs(i-(count-1)/2)<=1;
      const lightWidth=spacing*(isCourt?.51:width);
      const lightHeight=h*(isCourt?.21:head);
      for(const tier of panes){
        if(door && gardenWing && tier===tiers[0])continue;
        const y=h*tier;
        strip(u,y,.11,lightWidth+.63,lightHeight+.73,.18,stone*.9);
        strip(u,y,.29,lightWidth,lightHeight,.22,isCourt?.58:.81,isCourt?glass:relief.glass);
        strip(u,y,.467,.18,lightHeight,.18,.87,metal);
        if(gardenFront || name==='ET2')strip(u,y-lightHeight*.14,.465,lightWidth,.19,.18,.87,metal);
        if(!isCourt && name==='ET1'){
          strip(u,y+lightHeight*.20,.468,lightWidth,.15,.19,.92,metal);
        }
        if(!isCourt)strip(u,y-lightHeight/2-.24,.32,lightWidth+.74,.35,.77,stone);
      }
      if(door){
        strip(u,5.90,.43,lightWidth+.97,10.3,.80,stone,relief.add);
        strip(u,5.80,.89,lightWidth,9.9,.22,.75,relief.glass);
        strip(u,2.55,1.01,lightWidth*.96,3.25,.13,gardenGallery?.84:.62,relief.metal);
        strip(u,5.80,1.07,.19,9.9,.15,.88,metal);
        strip(u,7.38,1.06,lightWidth,.18,.17,.89,metal);
        for(const side of [-1,1]){
          strip(u+side*.28,2.16,1.15,.12,.78,.18,1.08,bronze);
        }
      }
      if(!isCourt && i>0 && spacing>3){
        strip(u-spacing/2,h*.49,.20,pier,h*.81,.75,stone);
        if(name==='ET1' || name==='ET2' || name==='ET4')strip(u-spacing/2,h*.883,.39,pier+.58,.56,1.10,stone);
      }
    }

    if(gardenFront){
      const u=length/2;
      const canopyLength=Math.min(length-3,(gardenGallery?3.8:4.7)*spacing);
      strip(u,11.72,.95,canopyLength,gardenGallery?.49:.82,2.14,
        gardenGallery?.84:stone,gardenGallery?relief.metal:relief.add);
      strip(u,gardenGallery?12.02:12.17,.94,canopyLength,.14,2.24,.75,metal);
      strip(u,.51,.78,canopyLength,.33,1.56,stone,relief.add);
      for(const support of [-1.5,-.5,.5,1.5]){
        strip(u+support*spacing,11.10,1.02,gardenGallery?.26:.54,.84,1.68,
          gardenGallery?.87:stone,gardenGallery?metal:add);
      }
    }
  }
}

function courtPaving({add,box},ring){
  const x=ring.reduce((sum,p)=>sum+p[0],0)/ring.length;
  const z=ring.reduce((sum,p)=>sum+p[1],0)/ring.length;
  const w=Math.max(...ring.map(p=>p[0]))-Math.min(...ring.map(p=>p[0]));
  const d=Math.max(...ring.map(p=>p[1]))-Math.min(...ring.map(p=>p[1]));
  add(prism(ring,.12),0,.04,0,.67);
  for(const side of [-1,1]){
    box(x+side*w*.31,.19,z,.31,.10,d*.83,1.01);
    box(x,.19,z+side*d*.415,w*.62,.10,.31,1.01);
  }
  box(x,.33,z,w*.27,.30,d*.53,.62);
  box(x,.51,z,w*.25,.12,d*.50,.86);
}

// Insets measured in the source plan's coordinates, so the major roof masses
// remain inside the footprint and outside the traced courts.
function roofs({add,box,metal,glass},block){
  const {name,h,outer}=block;
  const slab=(l,n,r,s,y,height,tone,sink=add)=>
    sink(new THREE.BoxGeometry(bx(r)-bx(l),height,bz(s)-bz(n)),
      bx((l+r)/2),y+height/2,bz((n+s)/2),tone);
  const roof=(l,n,r,s,y,rise,seams)=>{
    const x=bx((l+r)/2),z=bz((n+s)/2);
    const w=bx(r)-bx(l),d=bz(s)-bz(n);
    const gable=new THREE.Shape();
    gable.moveTo(-w/2,0);
    gable.lineTo(0,rise);
    gable.lineTo(w/2,0);
    gable.closePath();
    metal(new THREE.ExtrudeGeometry(gable,{depth:d,bevelEnabled:false}),x,y,z-d/2,.69);
    const slope=Math.atan2(rise,w/2);
    for(let i=0;i<=seams;i++){
      for(const side of [-1,1]){
        const rib=new THREE.BoxGeometry(Math.hypot(w/2,rise),.19,.18).rotateZ(-side*slope);
        metal(rib,x+side*w/4,y+rise/2+.12,z+(i/seams-.5)*d,1.03);
      }
    }
    box(x,y+rise,z,.23,.40,d+.18,1.10);
  };
  const lantern=(l,n,r,s,y,height,bays)=>{
    slab(l,n,r,s,y,.43,1.12);
    const x=(l+r)/2;
    slab(l,n,x,s,y+.4,height,.88,glass);
    slab(x,n,r,s,y+.4,height,.73,glass);
    for(let i=0;i<=bays;i++){
      const a=n+(s-n)*i/bays;
      slab(l-.04,a-.08,r+.04,a+.08,y+.4,height,.92,metal);
    }
    slab(l-.11,n-.15,r+.11,s+.15,y+height+.4,.36,.72,metal);
  };

  if(name==='ET1'){
    slab(475.6,421.2,503.7,446.8,h,3.7,1.01);
    slab(478,422,501,446,h+3.7,.53,1.15);
    roof(478,422,501,446,h+4.23,9.8,13);
    lantern(487.7,424,491.3,444,h+13.7,1.75,10);
    for(const [n,s] of [[393,417],[450,475]]){
      lantern(477, n,480.5,s,h,2.85,11);
      slab(499.1,n,500.4,s,h,.93,.73,metal);
    }
  }
  if(name==='ET2'){
    const x=bx(485),z=bz(516);
    const inset=scale=>outer.map(([px,pz])=>[(px-x)*scale,(pz-z)*scale]);
    for(const [scale,y,depth,tone,sink] of [
      [.92,h,1.10,.79,metal],[.81,h+1.10,6.10,1.08,add],
      [.82,h+7.20,.68,1.13,add],[.67,h+7.88,1.33,.72,metal],
      [.54,h+9.21,3.20,.84,glass],[.56,h+12.41,.55,.77,metal]
    ])sink(prism(inset(scale),depth),x,y,z,tone);
    const cap=inset(.54);
    for(const [i,[px,pz]] of cap.entries()){
      const [qx,qz]=cap[(i+1)%cap.length];
      for(const t of [0,.25,.5,.75]){
        metal(new THREE.BoxGeometry(.31,3.25,.31),
          x+px+(qx-px)*t,h+10.81,z+pz+(qz-pz)*t,.84);
      }
    }
    lantern(480,513,490,519,h+12.96,1.3,5);
  }
  if(name==='ET3'){
    slab(469.5,603,498.8,628,h,3.1,.99);
    roof(469.7,603.3,486.1,627.6,h+3.1,6.3,11);
    slab(486.4,598.5,501.8,633,h,13.4,1.01);
    slab(486.1,598.2,502.1,633.3,h+12.6,1.12,1.15);
    slab(488.3,600.5,500.5,631,h+13.72,3.8,.90);
    lantern(490.3,603,498.8,629,h+17.52,2.45,12);
    for(const x of [487.8,500.2]){
      for(let i=0;i<11;i++){
        const z=601.1+2.92*i;
        slab(x-.42,z,x+.42,z+1.2,h+7.8,3.4,.72,glass);
      }
    }
  }
  if(name==='ET4'){
    slab(425,673,451.8,698.8,h,1.48,1.08);
    lantern(424.8,675,450.4,694.2,h+1.48,3.10,14);
    slab(426,675.3,449.3,693.9,h+5.34,.63,.74,metal);
    for(let i=0;i<14;i++){
      const z=675.5+i*1.39;
      slab(426.2,z,448.9,z+.77,h+5.97,.15,.85,glass);
    }
    slab(431,661.5,444.8,670,h,4.8,1.05);
    slab(431.6,662,444.2,669.6,h+4.8,.35,.73,metal);
    slab(431,698.5,444.8,706.8,h,4.8,1.05);
    slab(431.6,699,444.2,706.4,h+4.8,.35,.73,metal);
  }
  if(name==='ET5'){
    for(const [n,s] of [[690,698.2],[779,786.2]]){
      slab(471.1,n,498.8,s,h,6.5,1.03);
      slab(471,n-.1,498.9,s+.1,h+6.2,.66,1.15);
      roof(472.1,n+.4,497.8,s-.4,h+6.86,3.8,6);
      lantern(483.7,n+.9,486.2,s-.9,h+10.38,1.7,6);
    }
    slab(472,729,506.3,747.8,h,3.6,1.08);
    lantern(475,732,501,745,h+3.6,2.5,11);
    lantern(505.2,700.5,509,776.4,h,1.72,29);
  }
}

export function buildCultural({add,box,metal=add,glass=add,bronze=metal,structure,relief}){
  const palette={add,box,glass,metal,bronze};
  for(const block of culturalBlocks){
    elevation(palette,block,block.outer,false,profiles[block.name],relief??palette);
    for(const court of block.holes){
      elevation(palette,block,court,true,profiles[block.name],palette);
      courtPaving(palette,court);
    }
    roofs(structure??palette,block);
  }
}
