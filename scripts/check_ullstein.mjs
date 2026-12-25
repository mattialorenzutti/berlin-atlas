// Local only. Run from the repository root. See docs/south-approach.md.
import {readFileSync,existsSync} from 'node:fs';
import {fit,controls,checks} from './ullstein-registration.mjs';
import {layers} from './ullstein-layers.mjs';
import {local} from './fig5-registration.mjs';

const dir='raw/ullstein/';
const image=readFileSync(dir+'plan.png');
if(image.readUInt32BE(16)!==1404||image.readUInt32BE(20)!==1178)throw Error('Expected the original 1404 × 1178 screenshot');
const f=fit();
const snapshot=['runder','park','before'].map(name=>dir+name+'.json').find(file=>existsSync(file));
const before=snapshot?JSON.parse(readFileSync(snapshot)):null;
const rect=({x,z,w,d})=>`<rect x="${x-w/2}" y="${z-d/2}" width="${w}" height="${d}"/>`;
const n=x=>x.toFixed(1).replace('.',',');
const markers=[...controls,...checks].map(({px:[x,y],name,m},i)=>{
  const [a,b]=f.pixels(m);
  return `<g transform="translate(${x} ${y})" stroke="${i<3?'#542082':'#ac2512'}">
   <path d="M-5 0H5M0 -5V5M0 0L${a-x} ${b-y}" fill="none" stroke-width="1.1"/>
   <circle cx="${a-x}" cy="${b-y}" r="2.5" fill="none" stroke-width="1"/>
   <title>${name}</title></g>`;
}).join('');
function polygon({outer,holes}){
  const d=[outer,...holes].map(ring=>'M'+ring.map(p=>p.map(n=>+n.toFixed(2)).join(',')).join(' ')+'Z').join('');
  return `<path fill-rule="evenodd" d="${d}"/>`;
}
function model({buildings,runderBlocks=[],runderContext=[],sidewalks,trees,square,round,crossing,roads,surfaces}){
  const start=sidewalks[0].z-sidewalks[0].d/2;
  const line=crossing.map(p=>p.join(',')).join(' ');
  const streets=['street','fillet','apron','ring'];
  const order=kind=>kind==='divider'?2:Number(streets.includes(kind));
  const horizontal=surfaces.filter(p=>!['park','plinth','yard'].includes(p.kind))
    .sort((a,b)=>order(a.kind)-order(b.kind)).map(p=>{
    const fill=p.kind==='divider'?'#fff2bf':streets.includes(p.kind)?'#c85113':p.color==='708650'?'#287445':'#e6ae39';
    return `<path fill="${fill}" fill-opacity=".77" d="${p.d}"/>`;
  }).join('');
  return `<g transform="matrix(${f.matrix.join(' ')})">
    <g class="street" fill="#ca4f09">
    <path d="${roads}" fill-opacity=".6"/>
    <rect x="-60" y="${start}" width="120" height="${1800-start}" opacity=".6"/>${horizontal}
    <circle cx="0" cy="${round.z}" r="${round.r}" fill-opacity="${runderBlocks.length?0:.27}" stroke="#b44413" stroke-width="3"/>
    <g fill="#e6ae39" opacity=".8">${sidewalks.map(s=>rect({...s,z:(1800+start)/2,d:1800-start})).join('')}</g>
    <polyline points="${line}" fill="none" stroke="#9d2707" stroke-dasharray="9 5" stroke-width="2.4"/></g>
    <g class="buildings" fill="#00b4c6" fill-opacity=".55" stroke="#005367" stroke-width="1.6">
    ${buildings.map(rect).join('')}${runderBlocks.map(polygon).join('')}<g fill="none" stroke-dasharray="8 5">${rect(square)}</g></g>
    <g class="context" fill="#737986" fill-opacity=".58" stroke="#424957" stroke-width="1.5">${runderContext.map(polygon).join('')}</g>
    <g class="trees" fill="#117042" stroke="#fbfcdb" stroke-width=".8">${trees.map(([x,z])=>`<circle cx="${x}" cy="${z}" r="4.4"/>`).join('')}</g>
  </g>`;
}
const raw=readFileSync('public/data/roads.bin');
let today='';
for(let i=0;i<raw.length;i+=12){
  const x=raw.readInt16LE(i),z=raw.readInt16LE(i+2);
  if(x< -2300||x> -900||z<60||z>1810)continue;
  const triangle=[i,i+4,i+8].map(j=>local([raw.readInt16LE(j),raw.readInt16LE(j+2)]).map(k=>+k.toFixed(1)));
  today+='M'+triangle.map(p=>p.join(',')).join(' ')+'Z';
}
const measure=(a,b)=>n(f.scale*Math.hypot(b[0]-a[0],b[1]-a[1]));
console.log(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Berlin Atlas · Dal Tiergarten al Runder Platz</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f3eb;color:#162e32;font:15px/1.45 system-ui,sans-serif}
main{margin:auto;padding:22px 3vw;max-width:1700px}header{border-top:4px solid;padding:16px 0 14px;display:flex;gap:16px;align-items:baseline;flex-wrap:wrap}
h1{font:normal clamp(30px,3.8vw,52px)/1 Georgia;margin:0;letter-spacing:-1.7px}small{font:bold 12px monospace;letter-spacing:1.4px;color:#934019}
article{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:26px}nav,.buttons,.bar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
nav{margin:0 0 10px}button{background:transparent;font:600 14px system-ui;color:inherit;padding:7px 11px;border:1px solid #a5afab;cursor:pointer;border-radius:3px}
button[aria-pressed=true]{background:#163638;color:white;border-color:#163638}button:hover{border-color:#122}
#frame{position:relative;border:1px solid #a5afab;background:#e5e2d9}svg{width:100%;aspect-ratio:1.52;display:block;touch-action:none;cursor:grab}svg:active{cursor:grabbing}
#scale{position:absolute;bottom:12px;left:12px;background:#fffffff0;padding:4px 9px;font:bold 12px system-ui;text-align:center;pointer-events:none}
#rule{border:2px solid;border-top:none;height:7px;margin:3px 0}
aside{padding-top:2px}h2{font:normal 25px/1.15 Georgia;margin:10px 0}p{margin:10px 0 14px}fieldset{padding:12px 0;border:0;border-top:1px solid #b6bab2;margin:13px 0 0}
label{display:block;margin:5px 0;font-size:14px}input{accent-color:#006272;vertical-align:middle}input[type=range]{width:100%;margin:4px 0 0}
.bar{margin:10px 0;justify-content:space-between;font-size:13px}output{font-variant-numeric:tabular-nums}
i{display:inline-block;width:10px;height:10px;margin:0 7px 0 4px;border-radius:50%}
table{border-collapse:collapse;width:100%;font-size:13px}td{padding:3px 0;border-bottom:1px solid #d6d8d1}td:last-child{text-align:right;font-variant-numeric:tabular-nums}
footer{border-top:1px solid #aaa;margin:20px 0;font-size:13px;padding:12px 0;color:#465254}a{color:#006270}
@media(max-width:900px){article{grid-template-columns:1fr;gap:5px}svg{aspect-ratio:1.15}main{padding:12px}button{padding:7px 9px}header{gap:8px}}
</style>
<main><header><small>BERLIN ATLAS　/　ULLSTEIN BILD</small><h1>Dal Tiergarten al Runder Platz</h1></header>
<article><section>
<nav>${['Ingresso','Parco','Isolati a sud','Runder Platz','Corti a sud-est','Carta intera'].map((v,i)=>`<button data-view="${i}">${v}</button>`).join('')}</nav>
<div id="frame"><svg id="sheet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Planimetria storica e proiezione ortogonale del modello di Berlin Atlas">
<defs><clipPath id="crop"><rect x="92" y="45" width="1240" height="1016"/></clipPath></defs>
<g clip-path="url(#crop)"><image width="1404" height="1178" href="data:image/png;base64,${image.toString('base64')}"/>
<path class="today" transform="matrix(${f.matrix.join(' ')})" fill="#653fc0" opacity=".65" d="${today}"/>
<g id="atlas" opacity=".85"><g id="old" style="display:none">${before?model(before):''}</g><g id="new">${model(layers())}</g></g>
<g class="marks">${markers}</g></g></svg>
<div id="scale"><span id="length"></span><div id="rule"></div></div></div>
<div class="bar"><div class="buttons"><button id="in" aria-label="Ingrandisci">＋</button><button id="out" aria-label="Riduci">−</button><button id="reset">Ricentra</button></div>
<output id="pos">Trascina per spostarti · Rotella per lo zoom</output></div>
<div class="buttons"><button id="measure" aria-pressed="false">Misura due punti</button><output id="result"></output></div>
<h2 id="topic"></h2><p id="note"></p>
</section><aside>
<div class="buttons"><button data-state="base">Carta</button>${before?'<button data-state="old">Prima</button>':''}<button data-state="new" aria-pressed="true">Dopo</button></div>
<label for="opacity">Opacità del modello</label><input type="range" min="0" max="100" value="85" id="opacity">
<fieldset>${[['buildings','#008b9f','Palazzi e piazza'],['street','#cd5714','Strade e marciapiedi'],['trees','#117042','Alberi del progetto'],['context','#737986','Isolati in grigio sulla carta'],['today','#653fc0','Strade odierne di riferimento'],['marks','#932124','Punti e scarti di controllo']].map(([k,color,label],i)=>`<label><input type="checkbox" data-layer="${k}" ${i<4?'checked':''}><i style="background:${color}"></i>${label}</label>`).join('')}</fieldset>
<small>SCALA　${f.scale.toFixed(2).replace('.',',')} m/px</small>
<h2>Allineamento</h2><p>Tre riferimenti fissi determinano scala, rotazione e posizione. Lo scarto è la distanza fra il punto letto sulla carta e quello di Atlas.</p>
<table>${[...controls,...checks].map((p,i)=>`${i===3?'<tr><td colspan="2"><b>Verifiche indipendenti</b></td></tr>':''}<tr><td>${p.name}</td><td>${n(f.residual(p))} m</td></tr>`).join('')}</table>
<p style="font-size:13px">Croce = carta · Cerchio = modello. Una lettura spostata di 2 pixel vale circa 5 m. Le misure sono indicative.</p>
</aside></article>
<footer>Uso locale · Carta fornita dall’utente, Ullstein Bild via Getty Images, riprodotta da <a href="https://www.theguardian.com/cities/2016/apr/14/story-of-cities-hitler-germania-berlin-nazis">The Guardian</a>. Riferimenti urbani e strade odierne © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. La sovrapposizione mostra le impronte del progetto nell’area studiata. L’immagine è tagliata a nord e non comprende la Große Halle. Il progetto storico rimase in gran parte irrealizzato.</footer>
</main>
<script>
const el=id=>document.getElementById(id),all=q=>[...document.querySelectorAll(q)],svg=el('sheet'),scale=${f.scale};
const views=[
 [676,179,409,'Il varco della piazza','La carta suggerisce circa ${measure([685,98],[710,98])} m fra i bordi interni (lettura indicativa di 25 px). Il modello conserva gli 88 m stimati sulla pianta del 1942. Il fronte dei padiglioni cade circa 7–8 m più a sud. Le ali esterne sono ora sfalsate.'],
 [679,265,670,'L’asse nel parco','Il corridoio chiaro misura circa ${measure([679,251],[715,251])} m. La sezione aggiornata occupa 90 m fra i bordi esterni delle passeggiate. La fascia centrale si interrompe agli incroci. Le linee scure laterali restano di interpretazione incerta.'],
 [676,446,460,'La traversa a sud e i primi isolati','Il nuovo raccordo passa a circa 540 m dall’incrocio nord. La diagonale raggiunge il Runder Platz. Sul lato est la facciata a gradoni si chiude a cuneo. A ovest un cortile aperto affaccia sul viale. Lo scarto cresce verso sud, fino a circa 18 m al centro della piazza circolare.'],
 [703,501,360,'I sei accessi al Runder Platz','I fronti curvi lasciano aperti i quattro imbocchi obliqui e il viale nord–sud. La posizione della piazza nel modello resta circa 18 m a nord-est del centro letto sulla carta. Gli innesti verso il canale e la sezione dell’anello sono ipotesi di raccordo.'],
 [817,626,178,'Le corti a sud-est','La strada prosegue oltre l’incrocio. A nord la testata segue il bordo obliquo. A sud due ali delimitano la corte lunga e gli edifici grigi occupano parte delle fasce laterali. Anche l’isolato successivo conserva una corte. Lo spartitraffico e le altezze sono ipotesi.'],
 [712,553,1240,'Limiti della registrazione','Un’unica trasformazione mantiene le proporzioni della carta. Gli scarti crescenti a sud sconsigliano di spostare tutto il modello per far coincidere la piazza circolare. La parte aggiornata comprende i primi due isolati a sud-est del Runder Platz.']
];
let current=4,cx,cy,w,drag,first,measuring=false;
function draw(){
 const ratio=svg.clientWidth/svg.clientHeight,h=w/ratio;
 svg.setAttribute('viewBox',[cx-w/2,cy-h/2,w,h].join(' '));
 const px=svg.clientWidth/(w*scale),length=[5,10,20,50,100,200,500,1000].find(n=>n*px>svg.clientWidth*.10)||1000;
 el('rule').style.width=length*px+'px';el('length').textContent=length+' m';
}
function focusOn(i){
 current=i;[cx,cy,w]=views[i];if(i===0)cy=45+w*svg.clientHeight/svg.clientWidth/2;if(i===3)w=Math.max(w,274*svg.clientWidth/svg.clientHeight);if(i===4)w=Math.max(w,146*svg.clientWidth/svg.clientHeight);if(i===5)w=Math.max(w,1016*svg.clientWidth/svg.clientHeight);
 el('topic').textContent=views[i][3];el('note').textContent=views[i][4];
 all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.view===i));draw();
}
all('[data-view]').forEach(b=>b.onclick=()=>focusOn(+b.dataset.view));
all('[data-state]').forEach(b=>b.onclick=()=>{
 const k=b.dataset.state;for(const id of ['old','new'])el(id).style.display=k===id?'':'none';
 all('[data-state]').forEach(t=>t.setAttribute('aria-pressed',t===b));
});
el('opacity').oninput=e=>el('atlas').setAttribute('opacity',e.target.value/100);
all('[data-layer]').forEach(box=>{box.onchange=()=>all('.'+box.dataset.layer).forEach(g=>g.style.display=box.checked?'':'none');box.onchange()});
function zoom(k,x=cx,y=cy){
 const next=Math.min(2400,Math.max(50,w*k));cx=x+(cx-x)*next/w;cy=y+(cy-y)*next/w;w=next;draw();
}
const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
el('in').onclick=()=>zoom(.72);el('out').onclick=()=>zoom(1.4);el('reset').onclick=()=>focusOn(current);
svg.onwheel=e=>{e.preventDefault();const p=point(e);zoom(e.deltaY>0?1.13:.88,p.x,p.y)};
el('measure').onclick=()=>{
 measuring=!measuring;first=null;svg.style.cursor=measuring?'crosshair':'grab';el('measure').setAttribute('aria-pressed',measuring);
 el('result').textContent=measuring?'Scegli il primo punto':'';all('.ruler').forEach(g=>g.remove());
};
svg.onpointerdown=e=>{
 const p=point(e);
 if(measuring){
  if(!first)all('.ruler').forEach(g=>g.remove());
  const add=(tag,attrs)=>{const g=document.createElementNS(svg.namespaceURI,tag);g.setAttribute('class','ruler');for(const [k,v] of Object.entries(attrs))g.setAttribute(k,v);svg.append(g)};
  add('circle',{cx:p.x,cy:p.y,r:w/220,fill:'#fe1476',stroke:'white','stroke-width':w/1100});
  if(first){
    add('line',{x1:p.x,y1:p.y,x2:first.x,y2:first.y,stroke:'#fe1476','stroke-width':w/420});
    el('result').textContent='≈ '+Math.round(scale*Math.hypot(first.x-p.x,first.y-p.y))+' m';first=null;
  }else{first=p;el('result').textContent='Scegli il secondo punto'}
  return;
 }
 svg.setPointerCapture(e.pointerId);drag=p;
};
svg.onpointermove=e=>{
 const p=point(e);if(drag){cx+=drag.x-p.x;cy+=drag.y-p.y;draw()}
 el('pos').textContent='Carta · '+p.x.toFixed(1)+' / '+p.y.toFixed(1)+' px';
};
svg.onlostpointercapture=svg.onpointerup=svg.onpointercancel=()=>drag=null;
new ResizeObserver(()=>focusOn(current)).observe(svg);focusOn(current);
</script></html>`);
