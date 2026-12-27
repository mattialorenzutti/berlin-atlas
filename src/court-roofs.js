import {
  BufferGeometry,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,
  MeshBasicMaterial,MeshStandardMaterial,RepeatWrapping,SRGBColorSpace
} from 'three';

// The roof specifications share the existing footprints of the southern wings.
const chancelleryDepth=72*.24;
const chancellery={
  x:-223,z:441,w:274,d:72,h:33
};
const {x,z,w,d,h}=chancellery;
export const southWings=[
  {x,z:z-d/2+chancelleryDepth/2,w,d:chancelleryDepth,h},
  {x,z:z+d/2-chancelleryDepth/2,w,d:chancelleryDepth,h},
  ...[-1,0,1].map(side=>({
    x:x+side*(w-chancelleryDepth)/2,z,w:chancelleryDepth,d:d-2*chancelleryDepth,h
  })),
  ...[
    [86,308,405,422],[86,232,460,477],[232,308,442,459],
    [86,103,422,460],[188,205,422,460],[291,308,422,442],[215,232,442,460]
  ].map(([left,right,north,south])=>({
    x:(left+right)/2,z:(north+south)/2,w:right-left,d:south-north,h:33
  })),
  {x:-497,z:424,w:274,d:38,h:31},
  {x:-372,z:452,w:24,d:18,h:31},
  {x:-501,z:451,w:32,d:16,h:31}
];

function surface(positions,add,x,y,z,tone,alongX){
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  const uv=[];
  for(let i=0;i<positions.length;i+=3){
    const dx=positions[i],dz=positions[i+2];
    const u=alongX ? dx : dz;
    const v=alongX ? dz : -dx;
    uv.push(u/11+z*.026,v/7+x*.013);
  }
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  add(geometry,x,y,z,tone);
}

// Low standing-seam roofs on the existing caps. Each rectangular wing
// drains separately around the open courts. The hips and seam directions
// follow the long axis, so the cross wings turn through a right angle.
export function seamedRoof(add,{x,z,w,d},y,{tone=.48,rise=2.1,pitch=2.3,hem=0}={}){
  if(!add)return;
  const alongX=w>=d;
  const span=(alongX?w:d)/2-1.6;
  const fall=(alongX?d:w)/2-1.6;
  const hip=Math.min(span*.42,fall*.86);
  const ridge=span-hip;
  const position=(u,y,v)=>alongX?[u,y,v]:[-v,y,u];
  const skin=[],seams=[];
  function triangle(target,a,b,c){
    // Front faces point towards the sky in either roof orientation.
    const det=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    for(const [u,y,v] of det>0?[a,b,c]:[a,c,b])target.push(...position(u,y,v));
  }
  function quad(target,a,b,c,d){
    triangle(target,a,b,c);
    triangle(target,a,c,d);
  }
  for(const side of [-1,1]){
    quad(skin,[-span,0,side*fall],[span,0,side*fall],[ridge,rise,0],[-ridge,rise,0]);
    triangle(skin,[side*span,0,-fall],[side*span,0,fall],[side*ridge,rise,0]);

    // Seams run down the fall and stop at the diagonal folds. The folded
    // joints are expressed as raised strips and share the sloping skin.
    const lee=side===1?.09:.07;
    const steps=Math.ceil(2*span/pitch);
    for(let j=1;j<steps;j++){
      const u=span*(2*j/steps-1);
      const vEnd=fall*Math.max(.012,(Math.abs(u)+lee-ridge)/hip);
      const top=rise*(1-vEnd/fall)+.026;
      quad(seams,[u-lee,.026,side*fall],[u+lee,.026,side*fall],
        [u+lee,top,side*vEnd],[u-lee,top,side*vEnd]);
    }
    const lip=.17,lipY=rise*(1-lip/fall)+.041;
    quad(seams,[-ridge,lipY,side*lip],[ridge,lipY,side*lip],
      [ridge,rise+.041,0],[-ridge,rise+.041,0]);
    for(const end of [-1,1]){
      quad(seams,[end*(span-.11),.032,side*fall],[end*span,.032,side*fall],
        [end*ridge,rise+.032,0],[end*(ridge-.11),rise+.032,0]);
    }
    if(hem){
      const inner=fall-hem;
      const inset=hip*hem/fall;
      const high=rise*hem/fall+.048;
      quad(seams,[-span,.042,side*fall],[span,.042,side*fall],
        [span-inset,high,side*inner],[-span+inset,high,side*inner]);
      const overlap=fall*hem/hip;
      quad(seams,[side*span,.042,-fall],[side*span,.042,fall],
        [side*(span-hem),rise*hem/hip+.048,fall-overlap],
        [side*(span-hem),rise*hem/hip+.048,overlap-fall]);
    }
  }
  surface(skin,add,x,y,z,tone,alongX);
  surface(seams,add,x,y,z,tone*.72,alongX);
}

function sheetMap(aged){
  const size=256,data=new Uint8Array(size*size*4);
  const wave=phase=>Math.sin(2*Math.PI*phase);
  let seed=81274;
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=i/size,v=j/size;
    const grain=seed/4294967296-.5;
    const streak=wave(13*u+.24*wave(v))*wave(v+.33*wave(u));
    const cloud=wave(3*u+2*v)*wave(2*u-v);
    const oxidation=Math.max(0,cloud+.26*streak-.28);
    const base=219+grain*12+cloud*5+streak*(aged ? 11 : 4);
    const k=4*(j*size+i);
    data[k]=base-oxidation*(aged ? 27 : 4);
    data[k+1]=base-oxidation*(aged ? 15 : 2);
    data[k+2]=base+oxidation*(aged ? 8 : 0);
    data[k+3]=255;
  }
  const map=new DataTexture(data,size,size);
  map.colorSpace=SRGBColorSpace;
  map.wrapS=map.wrapT=RepeatWrapping;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.generateMipmaps=true;
  map.anisotropy=4;
  map.needsUpdate=true;
  return map;
}

const sheetMaps=[];
export function courtRoofFinishes(){
  const model=new MeshBasicMaterial({vertexColors:true});
  const materials=[false,true].map((aged,index)=>{
    const map=sheetMaps[index]??=sheetMap(aged);
    const color=aged ? 0xb1b9b9 : 0xc3bab0;
    const metal=new MeshBasicMaterial({map,color,vertexColors:true});
    metal.sunlit=new MeshStandardMaterial({
      map,color,vertexColors:true,metalness:aged ? .32 : .53,roughness:aged ? .7 : .51
    });
    return metal;
  });
  return (year,textured)=>textured ? materials[year===2026 ? 1 : 0] : model;
}
