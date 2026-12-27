import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const layerNames=['green','roads','water','bridges'];
const cellSize=2048;

function pack(layers,flow){
  const header=Buffer.alloc(16);
  layers.forEach((bytes,index)=>header.writeUInt32LE(bytes.length/2,index*4));
  return gzipSync(Buffer.concat([header,...layers,flow]));
}

export function packTerrain(layers,flow){
  if(layers.length!==layerNames.length || layers.some(bytes=>bytes.length%12) || flow.length!==layers[2].length/4)
    throw Error('Invalid terrain source');

  const regions=new Map();
  for(const [index,bytes] of layers.entries()){
    for(let offset=0;offset<bytes.length;offset+=12){
      const ax=bytes.readInt16LE(offset), az=bytes.readInt16LE(offset+2);
      const bx=bytes.readInt16LE(offset+4), bz=bytes.readInt16LE(offset+6);
      const cx=bytes.readInt16LE(offset+8), cz=bytes.readInt16LE(offset+10);
      const id=Math.floor((ax+bx+cx)/(3*cellSize))+'_'+Math.floor((az+bz+cz)/(3*cellSize));
      let region=regions.get(id);
      if(!region){
        region={bounds:[Infinity,Infinity,-Infinity,-Infinity],layers:[[],[],[],[]],flow:[]};
        regions.set(id,region);
      }
      // Keep each triangle intact. The manifest describes the actual bounds,
      // which may extend beyond the cell that owns a long triangle.
      const [minX,minZ,maxX,maxZ]=region.bounds;
      region.bounds[0]=Math.min(minX,ax,bx,cx);
      region.bounds[1]=Math.min(minZ,az,bz,cz);
      region.bounds[2]=Math.max(maxX,ax,bx,cx);
      region.bounds[3]=Math.max(maxZ,az,bz,cz);
      region.layers[index].push(bytes.subarray(offset,offset+12));
      if(index===2)region.flow.push(flow.subarray(offset/4,offset/4+3));
    }
  }

  const files=new Map();
  const manifest=[];
  for(const [id,region] of regions){
    const bytes=pack(region.layers.map(parts=>Buffer.concat(parts)),Buffer.concat(region.flow));
    manifest.push([id,...region.bounds]);
    files.set(id+'.pack',bytes);
  }
  files.set('index.json',Buffer.from(JSON.stringify(manifest)));
  files.set('overview.pack',pack(layers,flow));
  return files;
}

export function terrainFiles(){
  const read=name=>readFileSync(new URL('../public/data/'+name+'.bin',import.meta.url));
  return packTerrain(layerNames.map(read),read('water-flow'));
}
