// PYTHON=raw/env/bin/python node scripts/check_fig5.mjs > raw/fig5.html
import {execFileSync} from 'node:child_process';
import {local,markers,register} from './fig5-registration.mjs';
import {AXIS_ANGLE,RUNDER_PLATZ} from '../src/alignment.js';
import {palaceReturn,hallOutlines,square,entrance,galleries,southJoin} from '../src/square.js';
import {palaceBlocks} from '../src/palace.js';
import {river,reaches,waterOutline,basin,northPoint,northWings} from '../src/north-plan.js';
import {wings} from '../src/precincts.js';

// Pages uses a schematic of the observations, never the journal raster.
const published=process.argv.includes('--public');
const img=published?null:execFileSync(process.env.PYTHON||'python3',['-c',`
import pymupdf as f,sys
d=f.open("raw/piatti-2024.pdf")
p=d[2]
assert p.search_for("Figure 5.")
ref,=[r[0] for r in p.get_images() if r[2:4]==(498,1299)]
sys.stdout.buffer.write(f.Pixmap(f.csRGB,f.Pixmap(d,ref)).tobytes("png"))
`],{maxBuffer:4000000}).toString('base64');
const rect=({x,z,w,d})=>`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}"/>`;
const line=pts=>pts.map(p=>local(p).join(',')).join(' ');
const north=([x,z])=>{const p=northPoint(x,z);return [p.x,p.z]};
const corners=({x,z,w,d})=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>north([x+a*w/2,z+b*d/2]));
const blocks=[palaceReturn,...hallOutlines,...wings.filter(p=>p.z<500),...palaceBlocks,
  ...galleries.flatMap(g=>[g.gallery,g.pavilion]),southJoin,
  ...[-1,1].map(k=>({x:k*(entrance+21),z:440,w:42,d:74}))];
const fits={hall:register('hall'),reich:register('reich')};
const schematic=`
<defs><pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
<rect width="10" height="10" fill="#f2ecdf"/><path d="M10 0H0V10" stroke="#d8cebb" fill="none" stroke-width=".24"/></pattern></defs>
<rect x="-700" y="0" width="1900" height="1300" fill="url(#grid)"/>
<g fill="none" stroke="#9f4834" stroke-width="1.2">
<path d="M242 487V620 M52 524L242 495L315 489" stroke-dasharray="3 2" opacity=".55"/>
<circle cx="242" cy="619.5" r="12"/>
<path d="M98 470Q135 470 163 427T208 377Q224 368 249 373T284 427" stroke="#80afc5" stroke-width="11" opacity=".63"/>
<path d="M167 218L229 329" stroke="#80afc5" stroke-width="36" opacity=".63"/>
<g fill="#b84828" fill-opacity=".14">
<rect x="224" y="399" width="36" height="36"/><circle cx="242" cy="417" r="16"/>
<path d="M224 411H213V424H224M260 411H271V424H260 M216 424V438H213 M268 424V438H277"/>
<path d="M198 438H213V478H198Z M198 447H213M198 469H213"/>
<rect x="269" y="448" width="14" height="19"/>
<path d="M215 478H236V486H215Z M249 478H270V486H249Z"/>
</g></g>
<g font-family="system-ui" font-size="3.6" fill="#542d22" text-anchor="middle" font-weight="600" paint-order="stroke" stroke="#f2ecdf" stroke-width="1">
<text x="242" y="393">Große Halle</text><text x="242" y="462">Großer Platz</text>
<text x="183" y="460">Führerpalast</text><text x="299" y="459">Reichstag</text>
<text x="242" y="642">Runder Platz</text></g>`;
console.log(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Berlino · Figura 5 e modello 3D</title>
<style>
*{box-sizing:border-box}body{background:#f5f3ec;color:#232c2c;font:15px/1.4 system-ui;margin:0}
main{max-width:1470px;margin:auto;padding:2.4vw;display:grid;grid-template-columns:minmax(0,1fr) 345px;gap:32px}
small{font-weight:700;text-transform:uppercase;letter-spacing:1.6px;color:#52615d}
h1{font:normal 39px/1.08 Georgia;margin:10px 0 20px}h2{font-size:18px;margin:16px 0 8px}
nav{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}button,select{background:white;border:1px solid #bbb9aa;border-radius:5px;font:inherit;color:inherit;padding:7px 11px;cursor:pointer}button[aria-pressed=true]{background:#213d39;color:white}select{width:100%}
svg{display:block;width:100%;background:#e4dbc3;touch-action:none;cursor:grab;border:1px solid #bfb69e}
svg:active{cursor:grabbing}figure{margin:0}figcaption,footer{font-size:13px;color:#4e5651;margin-top:12px}a{color:#205959}
label{display:block;margin:9px 0;font-weight:600}input{accent-color:#006a65;vertical-align:middle}input[type=range]{width:55%}
hr{border:0;border-top:1px solid #ccc7b7;margin:16px 0}table{border-collapse:collapse;width:100%}td{padding:6px 0;border-bottom:1px solid #ddd7c8}td+td{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
p{margin:10px 0}.note{border-left:3px solid #a63324;padding-left:12px}#coords{margin-left:auto;font:13px monospace;align-self:center}
@media(max-width:940px){main{grid-template-columns:1fr;padding:16px;gap:16px}h1{font-size:30px}button{font-size:13px}}
</style><main><section><small>Berlin Atlas　/　Studio cartografico　05</small>
<h1>Großer Platz e corso della Sprea</h1>
<nav><button data-area="square" aria-pressed="true">Piazza</button><button data-area="water">Sprea</button><button data-area="north">Settore nord</button><button data-area="controls">Riferimenti</button>${published?'':'<button data-area="full">Intera</button>'}<button id="plus">＋</button><button id="minus">−</button><span id="coords"></span></nav>
<figure><svg id="map" viewBox="145 345 190 135" style="aspect-ratio:1.4" aria-label="Pianta di Speer con le impronte del modello proiettate in pianta">
${published?schematic:`<image width="498" height="1299" href="data:image/png;base64,${img}"/>`}
<g id="fit" fill="none">
<g id="buildings" stroke="#004e49" stroke-width="3.6" fill="#00b6ac" fill-opacity=".32">
${blocks.map(rect).join('')}
${northWings.map(b=>`<polygon points="${line(corners(b))}"/>`).join('')}
<g transform="translate(${markers.reich.m}) rotate(${(.0292+AXIS_ANGLE)*180/Math.PI})">${rect({x:-1,z:0,w:88,d:130})}</g>
<circle cx="0" cy="${RUNDER_PLATZ.z}" r="${RUNDER_PLATZ.r}"/>
<g fill="none" stroke-dasharray="8 6">${rect(square)}</g></g>
<g id="water" stroke="#004285" stroke-width="3.2" fill="#37a7ff" fill-opacity=".42">
${reaches.map(r=>`<polygon points="${line(waterOutline(r))}"/>`).join('')}
<polygon points="${line(corners({x:0,z:-basin.length/2,w:basin.width,d:basin.length}))}"/>
<polyline points="${line(river.slice(1,-1))}" stroke="white" stroke-width="9"/>
<polyline points="${line(river.slice(1,-1))}" stroke-dasharray="16 9" stroke-width="6"/>
</g></g>
<g id="readings" style="display:none" stroke="white" stroke-width=".4" fill="#812868">
<circle cx="229" cy="372" r="1.6"/><circle cx="213" cy="458" r="1.6"/><circle cx="198" cy="458" r="1.6"/>
<path d="M216 478H236M249 478H268" stroke="#812868" stroke-width=".95" stroke-dasharray="2 1"/>
</g>
<g id="marks" style="display:none">${Object.values(markers).map(m=>`<g transform="translate(${m.px})"><circle r="2" stroke="white" stroke-width=".6" fill="#232c2c"/><text x="3" y="-2" font-size="4" font-weight="bold" paint-order="stroke" stroke="white" stroke-width="1">${m.name}</text></g>`).join('')}</g>
</svg><figcaption>Trascina la carta per spostarti. La rotella regola lo zoom. ${published?'Schema interpretativo della figura 5. Il rosso indica i corpi di fabbrica principali, il celeste le acque visibili. Contorni e tracciati sono approssimativi.':'Il rosso appartiene alla carta storica.'} Le linee colorate sovrapposte provengono dal modello locale.</figcaption></figure>
<p class="note"><b>Due varianti.</b> La carta mostra acqua a nord della sala. Il tratteggio blu indica la deviazione coperta nel modello del 1938. La carta da sola non permette di accertare cosa passasse nel sottosuolo. Sul lato ovest si distinguono tre corti, senza le due lunghe ali turchesi del modello.</p>
<footer>Piatti e Hurni, <a href="https://doi.org/10.1179/000870409X12554350947386">The Cartographic Journal</a>, 46(4), 2009, p. 335, fig. 5. Pianta attribuita a Speer, 1937, da Prometheus. <a href="https://web.archive.org/web/20240701041359/https://literaturatlas.eu/files/2012/02/Piatti2009_CAJ_Counterfactual_Spaces.pdf#page=3">PDF archiviato</a> · ${published?'<a href="./">Berlin Atlas 3D</a>':'Consultazione locale.'}</footer></section>
<aside><small>Figura 5　/　1937</small><h2>Livelli del modello</h2>
<label style="color:#005c54"><input type="checkbox" checked data-layer="buildings"> Edifici e perimetro della piazza</label>
<label style="color:#004285"><input type="checkbox" checked data-layer="water"> Sprea, tratto coperto e bacino</label>
<label><input type="checkbox" data-layer="marks"> Riferimenti e controlli</label>
<label style="color:#812868"><input type="checkbox" data-layer="readings"> Acqua a nord e fronti misurati</label>
<label>Opacità　<input id="opacity" type="range" min="0" max="100" value="82"></label>
<hr><label for="mode">Allineamento con Runder Platz</label>
<select id="mode"><option value="hall">Centro della Große Halle</option><option value="reich">Centro del Reichstag</option></select>
<p id="quality"></p>
<h2>Dove cade il segno storico?</h2>
<table><tr><td>Fronte del palazzo</td><td id="front"></td></tr>
<tr><td>Retro del corpo centrale</td><td id="rear"></td></tr>
<tr><td>Fronte sud della piazza</td><td id="south"></td></tr></table>
<p>Scarti rispetto al modello, arrotondati a 10 m. Le ali del giardino sono escluse dal confronto del corpo centrale.</p>
<p id="check"></p>
<hr><b>Limiti della lettura</b><p>Il raster pubblicato misura 498 × 1.299 pixel. Uno scarto di due pixel vale circa 15 m. Anche la scelta dei riferimenti influisce sul risultato.</p></aside></main>
<script>
const fits=${JSON.stringify(fits)},el=id=>document.getElementById(id),map=el('map');
const areas={square:[137,345,210,150],water:[78,305,280,200],north:[29,106,420,300],controls:[32,340,420,300],full:[-660,0,1818.6,1299]};
let view,drag;
function render(){map.setAttribute('viewBox',view.join(' '))}
function area(name){
 view=areas[name].slice();render();
 document.querySelectorAll('[data-area]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.area===name));
}
function fit(){
 const f=fits[el('mode').value];
 el('fit').setAttribute('transform','matrix('+f.matrix.join(' ')+')');
 el('quality').textContent='Scala stimata di '+f.scale.toFixed(1).replace('.',',')+' m per pixel. La trasformazione mantiene le proporzioni.';
 for(const [key,n] of Object.entries(f.offsets))el(key).textContent='≈ '+Math.round(Math.abs(n)/10)*10+' m '+(key==='south'?(n>=0?'a sud':'a nord'):(n>=0?'a est':'a ovest'));
 el('check').textContent='Scarto sui punti esclusi dall’allineamento. '+f.check+' ≈ '+Math.round(f.residual/10)*10+' m, incrocio est–ovest ≈ '+Math.round(f.crossing/10)*10+' m.';
}
function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())}
function zoom(k,p={x:view[0]+view[2]/2,y:view[1]+view[3]/2}){
 if(view[2]*k<26||view[2]*k>1820)return;
 view=[p.x+(view[0]-p.x)*k,p.y+(view[1]-p.y)*k,view[2]*k,view[3]*k];render()
}
for(const b of document.querySelectorAll('[data-area]'))b.onclick=()=>area(b.dataset.area);
for(const b of document.querySelectorAll('[data-layer]'))b.onchange=()=>el(b.dataset.layer).style.display=b.checked?'':'none';
el('plus').onclick=()=>zoom(.75);el('minus').onclick=()=>zoom(1/.75);
map.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?.85:1/.85,point(e))};
map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag=point(e)};
map.onpointermove=e=>{const p=point(e);el('coords').textContent=Math.round(p.x)+', '+Math.round(p.y)+' px';
 if(drag){view[0]+=drag.x-p.x;view[1]+=drag.y-p.y;render()}};
map.onpointercancel=map.onpointerup=()=>drag=null;
el('mode').onchange=fit;el('opacity').oninput=()=>el('fit').setAttribute('opacity',el('opacity').value/100);
area('square');fit();el('opacity').oninput();
</script></html>`);
