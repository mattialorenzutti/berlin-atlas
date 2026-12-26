import {boulevardBlocks,eastAxes} from './boulevard-plan.js';

// February plan. The edges are legible, elevations are studies only.
// Keep the relief within the apron, outside the continuous axial walk.
const studies=[
  ['ET1',9,0,9,0,3.25],['ET2',7,1,3,0,2.1],['ET3',11,2,5,0,2.55],
  ['W04',7,0,7,43,1.35],['W05',5,1,5,34,1.35],['W06',7,2,5,38,2.6]
];
export const openingFronts=studies.map(([name,edge,axis,bays,width,depth])=>{
  const {outer,h}=boulevardBlocks.find(b=>b.name===name);
  const [x,a]=outer[edge],[,b]=outer[(edge+1)%outer.length];
  const sign=Math.sign(b-a);
  return {name,edge,x,z:width?eastAxes[axis]:(a+b)/2,sign,h,bays,depth,width:width||Math.abs(a-b)};
});

export function openingBarrier(x,z){
  return openingFronts.some(p=>Math.abs(z-p.z)<p.width/2+.33 &&
    (x-p.x)*p.sign>=0 && (x-p.x)*p.sign<p.depth+.33);
}

export function buildOpenings({box,drum}){
  for(const {x,z,h,bays,width,depth,sign,name} of openingFronts){
    const pitch=(width-2)/bays;
    const tall=name==='ET1'||name==='ET3';
    const top=h-(tall?6:9);
    // The three courts terminate in a long order, a short polygonal
    // pavilion and a deep central portal respectively.
    const slab=(u,y,w,height,d,tone,offset=0)=>
      box(x+sign*(offset+d/2),y,z+u,d,height,w,tone);
    slab(0,1.05,width,1.2,depth,.76);
    slab(0,top/2+.65,width-1,top-1.5,.22,.61);
    for(let i=0;i<bays;i++){
      const u=(i-(bays-1)/2)*pitch;
      const entrance=Math.abs(i-(bays-1)/2)<(bays>=5?2:1);
      const w=pitch*(entrance?.61:.48);
      slab(u,5.3,w+.85,8.4,.48,1.13);
      slab(u,5.05,w,7.9,.58,entrance?.19:.32);
      slab(u,5,.16,7.9,.64,.78);
      slab(u,8.1,w,.21,.68,.86);
      const n=tall?2:3;
      const step=(top-11)/n;
      for(let j=0;j<n;j++){
        const y=10.5+(j+.5)*step;
        slab(u,y,w*.87,step*.74,.4,.95);
        slab(u,y,w*.7,step*.67,.5,.28);
        slab(u,y,.16,step*.67,.54,.86);
        slab(u,y-step*.34,w*.85,.34,.77,1.04);
      }
    }
    for(let i=0;i<=bays;i++){
      const u=(i-bays/2)*pitch;
      if(name==='ET1'||name==='W06'){
        drum(x+sign*(depth-.98),top/2+.6,z+u,.79,top-2.6,1.12,16);
      }else slab(u,top/2+.6,1.21,top-2.6,depth-.18,1.04);
      for(const y of [1.9,top-.65])slab(u,y,1.89,1.1,depth,1.12);
    }
    slab(0,top+.53,width,1.3,depth,1.17);
    slab(0,top+1.95,width,1.55,depth*.8,.9);
    slab(0,top+2.96,width,.46,depth,1.14);
    const attic=h-top-3.45;
    for(let i=0;i<bays*2;i++){
      slab((i-(bays*2-1)/2)*pitch/2,h-attic/2-.13,pitch*.21,attic*.56,.28,.35);
    }
  }
}
