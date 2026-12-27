// Snapshot of the current model, only for comparing site plans.
import {boulevardBlocks,bx,bz} from '../src/boulevard-plan.js';
// Keep the large archive scan and the derived viewer out of public assets.
import {wings,circle} from '../src/precincts.js';
import {ARCH_DISTANCE,RUNDER_PLATZ} from '../src/alignment.js';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
const dir=new URL('../raw/boulevard/analisi/',import.meta.url);
mkdirSync(dir,{recursive:true});
const north=RUNDER_PLATZ.z,south=ARCH_DISTANCE;
const blocks=wings.filter(w=>w.z-w.d/2<south && w.z+w.d/2>north && !w.custom)
 .map(({x,z,w,d,round})=>[x,z,w,d,Number(round)].map(n=>Math.round(n*100)/100));
const paths=project=>boulevardBlocks.map(({name,outer,holes})=>{
 const d=[outer,...holes].map(r=>'M'+r.map(project).join('L')+'Z').join('');
 return '<path fill-rule="evenodd" d="'+d+'"><title>'+name+'</title></path>';
}).join('');
const outlines=paths(([x,z])=>[x.toFixed(2),z.toFixed(2)]);
const plan=paths(([x,z])=>[Math.round(600+x/bx(311)),Math.round(1474+(z-north)/(bz(75)-north))]);
writeFileSync(new URL('../docs/boulevard-1942.svg',import.meta.url),
 '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 3141" fill="#ff713a" fill-opacity=".33" stroke="#9c2b07" stroke-width="1">'+plan.replaceAll('</path>','</path>\n')+'</svg>\n');
const stations=[
 ['01','Runder Platz',2676,6850,1350,'Punto di partenza. Il centro della fontana fissa la prima corrispondenza.'],
 ['02','Landwehrkanal',2676,7155,1720,'Seguire i bordi della via d’acqua ai due lati del viale. Il raccordo interrotto non basta per dedurre la sezione del ponte.'],
 ['03','Fronte delle corti',2800,7770,1520,'A ovest il fronte è quasi continuo. A est si alternano corti di profondità diversa.'],
 ['04','Primo slargo',2860,8355,1620,'A est si apre uno spazio trasversale. Sul lato opposto l’isolato triangolare contiene due corti.'],
 ['05','Secondo slargo',2870,9025,1660,'Uno spazio più lungo si estende verso est. Distinguere il fondale, il colonnato e gli edifici di bordo.'],
 ['06','Piazza laterale da verificare',2287,9908,1990,'Il cerchio tratteggiato indica la piazza occidentale dell’atlante. Sulla carta la piazza non è chiaramente riconoscibile. Il fronte obliquo e l’area verde sono più a nord.'],
 ['07','Arco · posizione di confronto',2673,10334,2130,'Secondo punto di corrispondenza. Il rettangolo nero individua il passaggio trasversale. Per le fondazioni vedere il disegno del marzo 1941.']
];
const rows=stations.map(([id,label,x,y])=>[id,label,x,y,Math.round(north+(y-stations[0][3])*(south-north)/(stations.at(-1)[3]-stations[0][3]))]);
writeFileSync(new URL('riferimenti.csv',dir),['id;luogo;x_pixel;y_pixel;progressiva_modello_m_indicativa',...rows.map(r=>r.join(';'))].join('\n')+'\n');
const template=readFileSync(new URL('./boulevard-study.html',import.meta.url),'utf8');
writeFileSync(new URL('Confronto.html',dir),template.replace('/*DATA*/',JSON.stringify({north,south,blocks,outlines,circle,stations})));
