import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {treePacks} from './scripts/tree-packs.mjs';

const fileName='figura-5.html';
const script=fileURLToPath(new URL('./scripts/check_fig5.mjs',import.meta.url));
const diagram=()=>execFileSync(process.execPath,[script,'--public'],{encoding:'utf8'});

export default {
  build:{rollupOptions:{input:{atlas:'index.html',prachtallee:'prachtallee.html'}}},
  // Keep the loader beside its module-relative Basis JS/WASM URLs in dev.
  optimizeDeps:{exclude:['three/addons/loaders/KTX2Loader.js']},
  plugins:[treePacks(),{
    name:'atlas-plan-comparison',
    configureServer(server){
      server.middlewares.use('/'+fileName,(_request,response)=>{
        response.setHeader('Content-Type','text/html; charset=utf-8');
        response.end(diagram());
      });
    },
    async generateBundle(){
      const {packMap}=await import('./scripts/startup-map.mjs');
      this.emitFile({type:'asset',fileName:'data/startup.pack',source:gzipSync(packMap())});
      this.emitFile({type:'asset',fileName,source:diagram()});
    }
  }]
};
