import {readFileSync,writeFileSync} from 'node:fs';
import {boulevardBlocks,bx,bz} from '../src/boulevard-plan.js';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const rows=new Map();
for(const side of ['ovest','est','cultura']){
  for(const line of read('../docs/boulevard-9-'+side+'.md').split('\n')){
    if(!/^\| (?:W|ET?)\d/.test(line))continue;
    const [label,...fields]=line.split('|').slice(1,-1).map(s=>s.trim());
    const [id,title]=label.split(' · ');
    rows.set(id,{title:title||fields.shift(),text:fields.join(' ')});
  }
}
const plots=boulevardBlocks.map(({name,outer,holes,h})=>{
  if(!rows.has(name))throw Error(name);
  const rings=[outer,...holes].map(ring=>ring.map(([x,z])=>
    [600+x/bx(311),1474+(z-bz(74))/bx(311)].map(n=>+n.toFixed(2))));
  const [x,y]=[0,1].map(i=>rings[0].map(p=>p[i]));
  const span=a=>Math.max(...a)-Math.min(...a);
  const box=[Math.min(...x)-18,Math.min(...y)-18,span(x)+36,span(y)+36].join(' ');
  const path=rings.map(ring=>'M'+ring.join('L')+'Z').join('');
  return {id:name,view:name,box,path,h,courts:holes.length,...rows.get(name)};
});
writeFileSync(new URL('../docs/boulevard-9.html',import.meta.url),
  read('boulevard-nine.html').replace('/*LOTS*/',JSON.stringify(plots)));
