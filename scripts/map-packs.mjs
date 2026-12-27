import {gzipSync} from 'node:zlib';
import {packMap} from './startup-map.mjs';
import {overviewFiles,detailFile} from './overview-packs.mjs';
import {terrainFiles} from './terrain-packs.mjs';

const startup=()=>gzipSync(packMap());
const layers={terrain:terrainFiles,overview:overviewFiles};

export function mapPacks(){
  return {
    name:'atlas-map-packs',
    configureServer(server){
      // Mirror the static build locally without recompressing the entire
      // detailed map every time Vite starts.
      const cache=new Map();
      server.watcher.on('all',(_,path)=>{
        if(path.includes('/public/data/'))cache.clear();
      });
      server.middlewares.use(server.config.base+'data/',(req,res,next)=>{
        const file=req.url.split('?')[0].slice(1);
        const region=/^(terrain|overview)\/([^/]+)$/.exec(file);
        const detail=/^detail\/(\d+_\d+)\.pack$/.exec(file);
        let bytes;
        if(region){
          const [,layer,name]=region;
          if(!cache.has(layer))cache.set(layer,layers[layer]());
          bytes=cache.get(layer).get(name);
        }else if(detail){
          try{bytes=detailFile(detail[1])}
          catch(error){if(error.code!=='ENOENT')throw error}
        }else if(file==='startup.pack'){
          if(!cache.has(file))cache.set(file,startup());
          bytes=cache.get(file);
        }else return next();
        if(!bytes){res.statusCode=404;res.end();return}
        res.setHeader('Content-Type',file.endsWith('.json')?'application/json':'application/octet-stream');
        res.setHeader('Content-Length',bytes.length);
        res.end(req.method==='HEAD'?undefined:bytes);
      });
    },
    generateBundle(){
      const asset=(file,source)=>this.emitFile({type:'asset',fileName:'data/'+file,source});
      asset('startup.pack',startup());
      for(const [layer,files] of Object.entries(layers)){
        const entries=files();
        for(const [name,source] of entries)asset(layer+'/'+name,source);
        if(layer==='overview'){
          for(const {tiles} of JSON.parse(entries.get('index.json')).regions){
            for(const [x,y] of tiles)asset('detail/'+x+'_'+y+'.pack',detailFile(x+'_'+y));
          }
        }
      }
    }
  };
}
