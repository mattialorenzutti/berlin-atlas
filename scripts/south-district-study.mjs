// Local inspection tool. Uses the existing study JPEG without redistributing it.
import {writeFileSync,mkdirSync} from 'node:fs';
import {courtRim,districtWings,districtLots,districtPoint} from '../src/south-district-plan.js';
const o=districtPoint(0,0),unit=districtPoint(1,1);
const px=x=>((x-o.x)/(unit.x-o.x)).toFixed(2);
const py=z=>((z-o.z)/(unit.z-o.z)).toFixed(2);
const rects=districtWings.map(({x,z,w,d,lot})=>
  `<rect x="${px(x-w/2)}" y="${py(z-d/2)}" width="${px(o.x+w)}" height="${py(o.z+d)}" fill="${lot.startsWith('SW')?'#00bda5':'#ff6935'}"><title>${lot}</title></rect>`).join('');
const rim=[courtRim.inner,courtRim.outer].flatMap((r,index)=>Array.from({length:37},(_,i)=>{
  const a=courtRim.gap+(2*Math.PI-2*courtRim.gap)*(index?36-i:i)/36;
  return [px(courtRim.x+r*Math.cos(a)),py(courtRim.z+r*Math.sin(a))].join(',');
})).join(' ');
const labels=districtLots.map(({name,x,z})=>
  `<g transform="translate(${px(x)},${py(z)})"><rect x="-13" y="-6" width="26" height="12" rx="2" fill="#171e25"/><text fill="white" y="2.6" text-anchor="middle" font-size="7.3">${name}</text></g>`).join('');
const views={districtPlan:'Pianta generale',districtCourt:'Corte circolare',districtWest:'Corti ovest',districtEast:'Complesso est',districtEntry:'Arrivo alla stazione',districtLane:'Strada ovest',districtGallery:'Fronte est',southSquare:'Piazzale',suedNorth:'Stazione','districtEast-night':'Complesso est di notte','districtLane-night':'Strada ovest di notte','districtGallery-night':'Fronte est di notte','districtWest-late':'Tramonto a ovest'};
const target=new URL('../raw/phase11j1/',import.meta.url);
mkdirSync(target,{recursive:true});
writeFileSync(new URL('index.html',target),`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Berlino · Quartiere della stazione sud</title>
<style>
*{box-sizing:border-box}body{background:#f6f3eb;color:#19262b;margin:0 auto;padding:2.2vw;max-width:1340px;font:16px/1.45 system-ui}h1{font:normal clamp(28px,4vw,54px) Georgia;margin:0}header,nav,footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}small{letter-spacing:.1em;text-transform:uppercase}nav{padding:14px 0}select,button{background:#fffdf6;font:inherit;color:inherit;border:1px solid #aaa89d;border-radius:4px;padding:7px 12px}button[aria-pressed=true]{color:white;background:#173f3e}button{cursor:pointer}svg,.render{display:block;width:100%;background:white}.render{position:relative}.render img{display:block;width:100%}#before{position:absolute;inset:0}#split{position:absolute;top:0;bottom:0;width:2px;background:white;left:50%}label{display:flex;align-items:center;gap:8px}input[type=range]{flex:1;accent-color:#1a6c61;width:100%}a{color:#11685d}[hidden]{display:none!important}p{max-width:88ch}footer{margin:14px 0}strong{font-weight:600}
</style>
<header><div><small>Berlin Atlas / 11J.1</small><h1>Tra l’arco e il Südbahnhof</h1></div><div><button id="map" aria-pressed="true">Pianta 1942</button> <button id="model" aria-pressed="false">Prima e dopo</button></div></header>
<section id="trace">
<nav><strong>${districtLots.length} gruppi · ${districtWings.length} corpi di fabbrica</strong><label><input id="ids" type="checkbox" checked>Sigle di studio</label></nav>
<svg viewBox="0 48 660 379" xmlns="http://www.w3.org/2000/svg" aria-label="Sovrapposizione delle impronte del modello alla pianta GBI del febbraio 1942">
<image href="../boulevard/1940-42/piante/Schaeche-GBI-Nord-Sued-Achse-1942-02.jpg" x="-230" y="-2310" width="1200" height="3141"/>
<g id="ink" opacity=".76">${rects}<polygon points="${rim}" fill="#00bda5"/></g><g id="lots">${labels}</g></svg>
<label>Fonte<input id="opacity" type="range" value="76" aria-label="Opacità delle impronte">Impronte</label>
<p>In verde i gruppi occidentali, in arancio quelli orientali. Sposta il cursore per distinguere le sagome ricostruite dalle campiture originali. L’asse e le due testate sono riferimenti locali. Il fronte est è arretrato per mantenere la via di servizio. Le sigle identificano gruppi geometrici, senza attribuzione funzionale.</p>
<footer><a href="../boulevard/1940-42/piante/Schaeche-GBI-Nord-Sued-Achse-1942-02.jpg">GBI · Febbraio 1942 · Raccolta Wolfgang Schäche</a><a href="../boulevard/11-stazioni/BLDAM-48-b-15_Sep-368_3.jpg">Seconda pianta · BLDAM Sep. 368.3</a></footer>
</section>
<section id="compare" hidden>
<nav><select id="view" aria-label="Inquadratura">${Object.entries(views).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')}</select><select id="year" aria-label="Scenario"><option>1942</option><option selected>2026</option></select></nav>
<div class="render"><img id="after" alt="Nuova ricostruzione"><img id="before" alt="Versione precedente"><div id="split"></div></div>
<label>Prima<input id="wipe" type="range" value="50" aria-label="Confronto">Dopo</label>
<p>Stessa camera WebGL nelle due versioni. Il 1942 rappresenta il progetto mai costruito. Il 2026 propone un riuso contemporaneo.</p>
</section>
<script>
const el=id=>document.getElementById(id);
function refresh(){for(const prefix of ['before','after'])el(prefix).src=prefix+'-'+el('view').value+'-'+el('year').value+'.jpg'}
for(const id of ['view','year'])el(id).onchange=refresh;
el('opacity').oninput=e=>el('ink').style.opacity=e.target.value/100;
el('ids').onchange=e=>el('lots').style.display=e.target.checked?'':'none';
function toggle(comparison){el('trace').hidden=comparison;el('compare').hidden=!comparison;el('model').setAttribute('aria-pressed',comparison);el('map').setAttribute('aria-pressed',!comparison);if(comparison)refresh()}
el('map').onclick=()=>toggle(false);el('model').onclick=()=>toggle(true);
function wipe(){let v=el('wipe').value+'%';el('before').style.clipPath='inset(0 calc(100% - '+v+') 0 0)';el('split').style.left=v}
el('wipe').oninput=wipe;wipe();
</script></html>`);
