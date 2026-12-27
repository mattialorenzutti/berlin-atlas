import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {overviewDisposition} from '../src/geography.js';

const regionSize=3;
export function packOverview(index,source){
  const packed=new Int16Array(Uint8Array.from(source).buffer);
  if(packed.length!==index.count*5)throw Error('Invalid city overview size');
  const groups=new Map();
  let offset=0,removed=0,restored=0;
  for(const entry of index.tiles){
    const [x,y,n]=entry;
    const east=(x-391)*1000,north=(5820-y)*1000;
    const end=offset+n*5;
    const key=Math.floor((x-391)/regionSize)+'_'+Math.floor((5820-y)/regionSize);
    if(!groups.has(key))groups.set(key,{tiles:[],parts:[]});
    const group=groups.get(key);
    group.tiles.push(entry);
    group.parts.push(source.subarray(offset*2,end*2));
    for(;offset<end;offset+=5){
      const [l,t,r,b]=packed.subarray(offset,offset+4);
      const disposition=overviewDisposition(east+(l+r)/20,north+(t+b)/20,(r-l)/10,(b-t)/10);
      if(disposition>=2)removed++;
      if(disposition===3)restored++;
    }
  }
  if(offset!==packed.length)throw Error('Invalid city overview index');
  const files=new Map(),regions=[];
  for(const [key,{tiles,parts}] of groups){
    const raw=Buffer.concat(parts);
    const hash=createHash('sha256').update(raw).digest('hex').slice(0,16);
    const file=key+'-'+hash+'.pack';
    files.set(file,gzipSync(raw));
    regions.push({file,tiles});
  }
  files.set('index.json',Buffer.from(JSON.stringify({
    count:index.count,removed,restored,aerial:index.aerial,regions
  })));
  return files;
}

const read=name=>readFileSync(new URL('../public/data/'+name,import.meta.url));
export function overviewFiles(){
  return packOverview(JSON.parse(read('city.json')),read('overview.bin'));
}

// Detailed footprints already use 1 km tiles. Keep their original files
// available for old clients and partial deploys.
export function detailFile(key){
  if(!/^\d+_\d+$/.test(key))throw Error('Invalid detail tile');
  return gzipSync(read('detail/'+key+'.bin'),{level:3});
}
