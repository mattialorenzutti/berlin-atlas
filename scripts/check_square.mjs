// Local research sheet. Requires PyMuPDF and the Berlin PDF in raw/.
// Usage: node scripts/check_square.mjs > square.html
import {execFileSync} from 'node:child_process';
import {AXIS_ORIGIN,AXIS_ANGLE} from '../src/alignment.js';
import {palaceReturn,hallOutlines,square,entrance,galleries,southJoin} from '../src/square.js';
import {palaceBlocks} from '../src/palace.js';
import {oldBend,river,reaches,waterOutline} from '../src/north-plan.js';
import {linkX,linkEnd} from '../src/parliament.js';
import {parliament} from '../src/square.js';
import {wings} from '../src/precincts.js';

const img=execFileSync(process.env.PYTHON||'python3',['-c',`
import pymupdf as f, sys
p=f.open("raw/schwarzplan.pdf")[0]
sys.stdout.buffer.write(p.get_pixmap(matrix=f.Matrix(8,8),clip=f.Rect(305,174,410,274)).tobytes("png"))
`],{maxBuffer:8000000}).toString('base64');
// Invert the two-control similarity transform documented in docs/alignment.md.
const a=3.09374,b=.05469,den=a*a+b*b;
const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
const A=2*(a*c-b*s)/den,B=2*(-a*s-b*c)/den;
const dx=AXIS_ORIGIN.x+1183,dz=AXIS_ORIGIN.z-40;
const u=2*(375-60+(a*dx+b*dz)/den),v=2*(290-28+(a*dz-b*dx)/den);
// Transform the same world-space centrelines drawn in the 3D simulation.
const local=([x,z])=>[
  (x-AXIS_ORIGIN.x)*c-(z-AXIS_ORIGIN.z)*s,
  (x-AXIS_ORIGIN.x)*s+(z-AXIS_ORIGIN.z)*c
].map(v=>v.toFixed(2)).join(',');
const line=points=>points.map(local).join(' ');
const tunnel=river.slice(1,-1);
const rect=({x,z,w,d})=>`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}"/>`;
const southFace=parliament.z+parliament.d/2;
const bridge={x:linkX,z:(linkEnd(linkX)+southFace)/2,w:13.4,d:linkEnd(linkX)-southFace};
const buildings=wings.filter(p=>p.z<500).concat([
  palaceReturn,...hallOutlines,...palaceBlocks,galleries[1].gallery,galleries[1].pavilion,
  ...[-1,1].map(k=>({x:k*(entrance+21),z:440,w:42,d:74}))
]);
console.log(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Großer Platz · confronto cartografico</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f3f1eb;color:#202b31;font:16px/1.5 system-ui}
main{display:grid;grid-template-columns:minmax(0,840px) minmax(280px,350px);gap:32px;max-width:1300px;margin:auto;padding:3vw}
svg{touch-action:none;cursor:crosshair;background:white;width:100%;border:1px solid #bbb}h1{font-size:38px;letter-spacing:-1.6px;line-height:1.05;margin:.3em 0}
small{font-size:12px;font-weight:700;letter-spacing:1.2px}a{color:#106576}label{display:block;margin:12px 0;font-weight:600}input{accent-color:#006975}
input[type=range]{width:100%}strong{color:#006975}footer{font-size:13px;border-top:1px solid #aaa;padding-top:12px}
@media(max-width:840px){main{grid-template-columns:1fr;gap:10px}}
button{font:inherit;padding:5px 12px;background:white;border:1px solid #aaa;cursor:pointer}input[type=file]{width:100%}#status{color:#005662}h1{font-size:34px}hr{border:0;border-top:1px solid #aaa;margin:18px 0}</style><main><section><svg viewBox="0 0 840 800" role="img" aria-label="Carta storica con ingombri del modello sovrapposti">
<image id="base" width="840" height="800" href="data:image/png;base64,${img}"/>
<g id="registration" transform="matrix(${A} ${B} ${-B} ${A} ${u} ${v})">
<g id="model" opacity=".8" fill="#0099ab" fill-opacity=".38" stroke="#005662" stroke-width="2.7">
${buildings.map(rect).join('')}
<g fill="#b62472" stroke="#830848" fill-opacity=".8">${[galleries[0].gallery,galleries[0].pavilion,southJoin,bridge].map(rect).join('')}</g>
<g fill="none" stroke-dasharray="6 5">${rect(square)}</g>
</g>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
<g id="bend"><polyline stroke="white" stroke-width="9" points="${line(oldBend)}"/>
<polyline stroke="#237bad" stroke-width="6" points="${line(oldBend)}"/></g>
<g id="banks" fill="#71cfff" fill-opacity=".65" stroke="#135c83" stroke-width="2">
${reaches.map(r=>`<polygon points="${line(waterOutline(r))}"/>`).join('')}
</g>
<g id="river"><polyline stroke="white" stroke-width="10" points="${line(tunnel)}"/>
<polyline stroke="#152466" stroke-width="7" stroke-dasharray="12 10" points="${line(tunnel)}"/>
${[tunnel[0],tunnel.at(-1)].map(p=>`<circle transform="translate(${local(p)})" r="7" fill="#152466" stroke="white" stroke-width="2"/>`).join('')}
</g></g>
<path id="previous" style="display:none" stroke="#9c1670" stroke-width="4" stroke-dasharray="9 6" d="M-210 159V405"/>

</g>
<g id="marks"></g><g id="scale"><rect x="14" y="627" width="130" height="49" fill="white"/><path d="M33 651v8h${200/Math.sqrt(den)}v-8" fill="none" stroke="black" stroke-width="3"/><text x="38" y="648" font-family="system-ui" font-size="15">100 m</text></g>
</svg>
<label style="color:#237bad"><input type="checkbox" checked onchange="document.getElementById('bend').style.display=this.checked?'':'none'"> Sprea attuale · ansa semplificata</label>
<label style="color:#152466"><input type="checkbox" checked onchange="document.getElementById('river').style.display=this.checked?'':'none'"> Deviazione ipotizzata · tratto sotterraneo tratteggiato</label>
<label style="color:#135c83"><input type="checkbox" checked onchange="document.getElementById('banks').style.display=this.checked?'':'none'"> Allargamenti laterali · rive stimate</label>
<p>Il <a href="https://img.sub.uni-hamburg.de/kitodo/PPN1699277745_19380412MO/PDF/00000004.pdf">resoconto del 1938</a> descrive un tratto rettilineo coperto da una volta in pietra. I punti indicano gli imbocchi ipotizzati nel modello 3D. La carta del 1942 non ne fissa la posizione. <a href="https://www.dein-ads.de/fileadmin/download/pdf_grenzfriedenshefte/2003/grenzfriedenshefte-1-2003.pdf#page=38">Fonte storica</a> · Ansa da © OpenStreetMap contributors.</p>
<button id="plus">＋</button> <button id="minus">−</button> <button id="fit">Vista intera</button> <span style="font-size:14px">Trascina per spostarti</span></section><aside>
<small>BERLIN ATLAS　/　01</small><h1>Großer Platz</h1>
<div id="historic"><p>Base del 1940 in nero, aree di progetto del 1942 in arancio. La carta indica i limiti urbanistici, senza le singole murature.</p>
<label><input type="checkbox" onchange="document.getElementById('previous').style.display=this.checked?'':'none'"> Fronte precedente a −210 m</label></div>
<p><strong>In azzurro</strong> le impronte del modello. <b style="color:#930951">In magenta</b> i raccordi interpretativi sul lato del palazzo e il ponte ipotetico fra i due Reichstag.</p>
<label for="amount">Opacità del modello</label>
<input id="amount" type="range" min="0" max="100" value="80" oninput="document.getElementById('model').setAttribute('opacity',this.value/100)">
<hr><strong>Confronto con pagina 66</strong>
<p>Scansione non inclusa. Seleziona una pianta completa in PNG o JPEG. L’immagine resta sul dispositivo.</p>
<input id="scan" aria-label="Scansione" type="file" accept="image/png,image/jpeg">
<p id="status" aria-live="polite">È attiva la carta di Berlino del 1942.</p>
<button id="again" hidden>Ripeti allineamento</button> <button id="reset" hidden>Carta 1942</button>
<footer><a href="https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1">Land Berlin · tavola 1</a> · <a href="https://doi.org/10.25365/thesis.9873">Sommer · figg. 3 e 91</a></footer></aside></main>
<script>
const el=id=>document.getElementById(id), svg=document.querySelector('svg');
const model=el('registration'), note=el('status'), base=el('base');
let width=840,height=800,view,drag,points=[],custom=false;
function render(){svg.setAttribute('viewBox',view.join(' '))}
function fit(){view=[0,0,width,height];render()}
function zoom(k){
  const [x,y,w,h]=view;
  view=[x+w*(1-k)/2,y+h*(1-k)/2,w*k,h*k]; render();
}
el('fit').onclick=fit; el('plus').onclick=()=>zoom(.65); el('minus').onclick=()=>zoom(1/.65);
fit();
function local(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())}
svg.onpointerdown=e=>{
  svg.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,origin:local(e),moved:false};
};
svg.onpointermove=e=>{
  if(!drag)return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
  if(drag.moved){
    const p=local(e);
    view[0]+=drag.origin.x-p.x;view[1]+=drag.origin.y-p.y;render();
  }
};
svg.onpointercancel=()=>drag=null;
const steps=['1 · Seleziona lo spigolo sud-ovest del basamento quadrato della Große Halle, lato palazzo.',
'2 · Seleziona lo spigolo sud-est dello stesso basamento, lato Reichstag.',
'3 · Seleziona il centro del varco sud sul filo della piazza per misurare lo scarto.'];
function start(){
  points=[]; model.style.display='none'; el('marks').replaceChildren();
  note.textContent=steps[0];
}
el('again').onclick=start; el('reset').onclick=()=>location.reload();
el('scan').onchange=async e=>{
  const file=e.target.files[0]; if(!file)return;
  const img=new Image();img.src=URL.createObjectURL(file);
  try{await img.decode()}catch{note.textContent='Immagine illeggibile.';URL.revokeObjectURL(img.src);return}
  if(custom)URL.revokeObjectURL(base.getAttribute('href'));
  custom=true;width=img.naturalWidth;height=img.naturalHeight;
  base.setAttribute('href',img.src);base.setAttribute('width',width);base.setAttribute('height',height);
  svg.style.aspectRatio=width+'/'+height;
  el('historic').hidden=true;el('previous').style.display='none';el('scale').style.display='none';
  el('reset').hidden=el('again').hidden=false;fit();start();
};
svg.onpointerup=e=>{
  const moved=drag?.moved;drag=null;
  if(moved||!custom||points.length===3)return;
  const p=local(e);
  if(p.x<0||p.y<0||p.x>width||p.y>height)return;
  if(points.length===1&&Math.hypot(p.x-points[0].x,p.y-points[0].y)<10)return;
  points.push(p);
  const dot=document.createElementNS(svg.namespaceURI,'circle');
  dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.setAttribute('r',width/280);
  dot.setAttribute('fill','#d53b19');el('marks').append(dot);
  if(points.length<3)note.textContent=steps[points.length];
  if(points.length===1)return;
  const [l,r,t]=points;
  const a=(r.x-l.x)/315,b=(r.y-l.y)/315;
  const m=new DOMMatrix([a,b,-b,a,l.x+157.5*(a+b),l.y+157.5*(b-a)]);
  model.setAttribute('transform','matrix('+[m.a,m.b,m.c,m.d,m.e,m.f].join(' ')+')');
  model.style.display='';
  if(t){
    const q=t.matrixTransform(m.inverse());
    note.textContent='Scarto al varco sud ≈ '+Math.round(Math.hypot(q.x,q.y-405))+' m. Est '+Math.round(q.x)+' m, sud '+Math.round(q.y-405)+' m. Scala uniforme sul basamento ipotizzato di 315 m. Il terzo punto non modifica la scala.';
  }
};
</script></html>`);
