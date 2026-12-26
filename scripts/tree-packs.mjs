import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parkRows,treeIndex,treePack} from '../src/trees.js';

export function packTrees(source){
  const buffer=source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength);
  const index=treeIndex(buffer);
  const {positions:rows}=parkRows(index,new DataView(buffer));
  const tiles=[],blocks=new Map();
  for(const {x,z,n,start} of index.values()){
    tiles.push([x,z]);
    const key=treePack(x,z)+'.bin';
    if(!blocks.has(key))blocks.set(key,[]);
    blocks.get(key).push(source.subarray(start-6,start+n*6));
  }
  const files=new Map([['index.json',Buffer.from(JSON.stringify({tiles,rows}))]]);
  for(const [file,parts] of blocks)files.set(file,Buffer.concat(parts));
  return files;
}

const source=fileURLToPath(new URL('../public/data/trees.bin',import.meta.url));

export function treePacks(){
  return {
    name:'atlas-tree-packs',
    configureServer(server){
      let files;
      server.watcher.on('change',path=>{
        if(path===source)files=undefined;
      });
      server.middlewares.use(server.config.base+'data/trees/',(request,response,next)=>{
        const file=request.url.split('?')[0].slice(1);
        files ??=packTrees(readFileSync(source));
        const bytes=files.get(file);
        if(!bytes)return next();
        response.setHeader('Content-Type',file==='index.json'?'application/json':'application/octet-stream');
        response.setHeader('Content-Length',bytes.length);
        response.end(request.method==='HEAD'?undefined:bytes);
      });
    },
    generateBundle(){
      for(const [file,bytes] of packTrees(readFileSync(source))){
        this.emitFile({type:'asset',fileName:'data/trees/'+file,source:bytes});
      }
    }
  };
}
