import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const fileName='figura-5.html';
const script=fileURLToPath(new URL('./scripts/check_fig5.mjs',import.meta.url));
const diagram=()=>execFileSync(process.execPath,[script,'--public'],{encoding:'utf8'});

export default {
  plugins:[{
    name:'atlas-plan-comparison',
    configureServer(server){
      server.middlewares.use('/'+fileName,(_request,response)=>{
        response.setHeader('Content-Type','text/html; charset=utf-8');
        response.end(diagram());
      });
    },
    generateBundle(){
      this.emitFile({type:'asset',fileName,source:diagram()});
    }
  }]
};
