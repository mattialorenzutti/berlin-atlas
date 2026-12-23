// Generate fast overview volumes from the same triangles used at street level.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const data='public/data/';
const feed=readFileSync('raw/lod2.atom','utf8');
const keys=new Set([...feed.matchAll(/LoD2_(\d+_\d+)\.zip/g)].map(m=>m[1]));
if (!keys.size) throw Error('Empty LoD2 feed');
const empty=readdirSync('raw').filter(f=>f.endsWith('.empty')).map(f=>f.split('.')[0]).filter(k=>keys.has(k));
const tiles=[], chunks=[];
for(const name of readdirSync(data+'detail').sort()){
  if(!/^\d+_\d+\.bin$/.test(name)) continue;
  if(!keys.has(name.split('.')[0])) continue;
  const [x,y]=name.split('.')[0].split('_').map(Number);
  const buf=readFileSync(data+'detail/'+name);
  const bounds=[];
  let i=0;
  while(i<buf.length){
    const n=buf.readUInt32LE(i);
    i+=4;
    if(!n || n%3 || i+n*6>buf.length) throw Error(name);
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,height=0;
    for(let j=0;j<n;j++,i+=6){
      const x=buf.readInt16LE(i), y=buf.readInt16LE(i+2), z=buf.readInt16LE(i+4);
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,z);bottom=Math.max(bottom,z);
      height=Math.max(height,y);
    }
    bounds.push(left,top,right,bottom,height);
  }
  if(!bounds.length) continue;
  const packed=Buffer.alloc(bounds.length*2);
  bounds.forEach((v,j)=>packed.writeInt16LE(v,2*j));
  chunks.push(packed);
  tiles.push([x,y,bounds.length/5]);
}
const aerial=readdirSync(data+'aerial').filter(n=>/^\d+_\d+_[28]\.jpg$/.test(n))
  .sort().map(n=>n.split('.')[0].split('_').map(Number));
if(tiles.length+empty.length!==keys.size) throw Error('Incomplete LoD2 conversion');
for(const [x,y] of tiles){
  for(const step of [2,8]){
    if(!aerial.some(([a,b,s])=>s===step&&x>=a&&x<a+s&&y>=b&&y<b+s)){
      throw Error('Missing '+step+' km imagery at '+x+'_'+y);
    }
  }
}
const count=tiles.reduce((sum,t)=>sum+t[2],0);
writeFileSync(data+'overview.bin',Buffer.concat(chunks));
writeFileSync(data+'city.json',JSON.stringify({count,tiles,aerial,empty,sourceTiles:keys.size}));
console.log({count,tiles:tiles.length,aerial:aerial.length});
