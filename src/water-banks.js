import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat,Vector4} from 'three';

const desktop={cache:new WeakMap(),layers:new WeakMap()};
const mobile={cache:new WeakMap(),layers:new WeakMap()};

// Align the origin and all mip levels sampled by the 10 m shoreline filter
// on a 16 m grid. Pad by one block so filtering cannot clamp at a tile edge.
// Limit the city-wide overview to the centre, fading to water beyond the crop
// so the sampler never stretches a land texel across the distant river.
function axis(min,max,step,limit){
  const block=Math.max(16,4*step);
  const low=(Math.floor(min/block)-1)*block;
  const high=(Math.ceil(max/block)+1)*block;
  const size=Math.max(1,Math.min(limit,(high-low)/step));
  const start=high-low>limit*step
    ?Math.max(low,Math.min(-limit*step/2,high-limit*step)):low;
  return {start,size,low:start>low,high:start+size*step<high};
}

function fadeCrop(data,x,z){
  const width=x.size,height=z.size;
  if(!x.low&&!x.high&&!z.low&&!z.high)return;
  for(let i=31;i>=0;i--){
    const value=Math.round(255*(1-i/32));
    if(z.low)data.fill(value,width*i,width*(i+1));
    if(z.high)data.fill(value,width*(height-i-1),width*(height-i));
    if(!x.low&&!x.high)continue;
    for(let row=0;row<height;row++){
      const offset=row*width;
      if(x.low)data[offset+i]=Math.max(value,data[offset+i]);
      if(x.high)data[offset+width-i-1]=Math.max(value,data[offset+width-i-1]);
    }
  }
}

// Rasterize the union at texel centres with half-open spans. The shared
// diagonal of adjacent triangles must not turn into a false shoreline.
function rasterize(field,geometry){
  const {map,metresPerTexel:step,x,z}=field;
  const {width,height,data}=map.image;
  const {index,attributes:{position:p}}=geometry;
  const count=index?index.count:p.count;
  let changed=false;
  for(let i=0;i+2<count;i+=3){
    let a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    if(p.getZ(a)>p.getZ(b)){const t=a;a=b;b=t}
    if(p.getZ(b)>p.getZ(c)){const t=b;b=c;c=t}
    if(p.getZ(a)>p.getZ(b)){const t=a;a=b;b=t}
    const az=(p.getZ(a)-z)/step,bz=(p.getZ(b)-z)/step,cz=(p.getZ(c)-z)/step;
    const start=Math.max(0,Math.ceil(az-.5)),end=Math.min(height,Math.ceil(cz-.5));
    if(start>=end)continue;
    const ax=(p.getX(a)-x)/step,bx=(p.getX(b)-x)/step,cx=(p.getX(c)-x)/step;
    if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>=width)continue;
    const ac=(cx-ax)/(cz-az),ab=(bx-ax)/(bz-az),bc=(cx-bx)/(cz-bz);
    for(let row=start;row<end;row++){
      const y=row+.5;
      const left=ax+(y-az)*ac,right=y<bz?ax+(y-az)*ab:bx+(y-bz)*bc;
      const from=Math.max(0,Math.ceil(Math.min(left,right)-.5));
      const to=Math.min(width,Math.ceil(Math.max(left,right)-.5));
      if(to<=from)continue;
      const offset=row*width;
      if(!changed){
        let first=offset+from;
        while(first<offset+to&&data[first]===255)first++;
        if(first===offset+to)continue;
        changed=true;
      }
      data.fill(255,offset+from,offset+to);
    }
  }
  return changed;
}

// Terrain packs own whole triangles by centroid. Fill overlapping halos in
// both directions as tiles arrive, without fetching or retaining unloaded tiles.
function stitch(field,geometry,layer,layers){
  let tiles=layers.get(layer);
  if(!tiles)layers.set(layer,tiles=new Map());
  const {x,z,metresPerTexel:step,map}=field;
  for(const [other,previous] of tiles){
    const {min,max}=other.boundingBox;
    if(max.x<x||max.z<z||min.x>x+step*map.image.width||min.z>z+step*map.image.height)continue;
    rasterize(field,other);
    if(rasterize(previous,geometry))previous.map.needsUpdate=true;
  }
  tiles.set(geometry,field);
  return tiles;
}

export function riverBanks(geometry,compact=false){
  const {cache,layers}=compact?mobile:desktop;
  if(cache.has(geometry))return cache.get(geometry);
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const layer=geometry.userData.waterTiles;
  const small=!layer&&Math.max(max.x-min.x,max.z-min.z)<768;
  const step=(small?1:4)*(compact?2:1);
  const limit=compact?1024:2048;
  const empty=geometry.boundingBox.isEmpty()||![min.x,min.z,max.x,max.z].every(Number.isFinite);
  const neutral={start:0,size:1};
  const x=empty?neutral:axis(min.x,max.x,step,limit);
  const z=empty?neutral:axis(min.z,max.z,step,limit);
  const data=new Uint8Array(x.size*z.size);
  if(empty)data[0]=255;
  else fadeCrop(data,x,z);
  const map=new DataTexture(data,x.size,z.size,RedFormat);
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  const sx=1/(x.size*step),sz=1/(z.size*step);
  const uv=new Vector4(sx,sz,-x.start*sx,-z.start*sz);
  const field={map,uv,metresPerTexel:step,x:x.start,z:z.start};
  if(!empty)rasterize(field,geometry);
  const tiles=layer&&!empty?stitch(field,geometry,layer,layers):null;
  map.needsUpdate=true;
  cache.set(geometry,field);
  function dispose(){
    tiles?.delete(geometry);
    cache.delete(geometry);
    geometry.removeEventListener('dispose',dispose);
    map.dispose();
  }
  geometry.addEventListener('dispose',dispose);
  return field;
}
