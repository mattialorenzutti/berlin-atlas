import {desktopMap} from './desktop-map.js';
import {fetchPack} from './geographic-pack.js';
import {loadTerrain} from './terrain-stream.js';
import {startupLayer} from './startup-map.js';
import {boxInstances} from './city-overview.js';
import {mapPosition,touchMap} from './touch-map.js';
import {stationFront} from './sued-plan.js';
import {boulevardStreet} from './boulevard-street.js';
import {waterMotion} from './water-motion.js';
import {plinthCoversWater} from './tiergarten-plan.js';
import {forecourtStudy} from './forecourt.js';
import {historicPatrol} from './historic-patrol.js';
import {frameBudget} from './frame-budget.js';
import {preferredEngine} from './renderer-choice.js';
import {poolMotion} from './reflecting-pool.js';
import {motionResolution,denseDisplay} from './motion-resolution.js';
import {lanternFinial} from './historical-view.js';
import {southApproach} from './south-approach.js';
import {firstPerson} from './first-person.js';
import {pavingTest} from './paving-test.js';
import {loadPortico} from './portico.js';
import {loadPaving} from './plaza-paving.js';
import {historicSquare} from './historic-square.js';
import {civicSquare} from './civic-square.js';
import {setupMapControls} from './map-controls.js';
import {lighting,renderRatio,avenueHorizon} from './lighting.js';
import {atmosphericDepth} from './atmosphere.js';
import {roadFinish as sharedRoad} from './street.js';
import {palaceFront} from './square.js';
import {buildNorth} from './north.js';
import {northPoint,northBlocks,headTowers,river} from './north-plan.js';
import {addGermaniaFacades} from './germania-facades.js';
import {precinctStages,addAvenue} from './germania.js';
import {boulevardBlocks,bz,eastAxes} from './boulevard-plan.js';
import {precinctCount,circle} from './precincts.js';
import './style.css';
import {keyboardPan} from './keyboard.js';
import {landmarks,places} from './landmarks.js';
import {addTrees} from './trees.js';
import {centralView,addLandscape,loadCity} from './geography.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HALL, HALL_Z, hallPoint, AXIS_ANGLE,pointOnAxis,crossingAt,RUNDER_PLATZ } from './scenario.js';
const $=s=>document.querySelector(s), viewport=$('#viewport');
const startup=$('#startup');
function startupProgress(percent,stage){
  const bar=startup.querySelector('progress'), label=startup.querySelector('b');
  if(percent===null){
    bar.removeAttribute('value');
    label.hidden=true;
  }else{
    const value=Math.floor(percent);
    bar.value=value;
    label.textContent=value+'%';
    label.hidden=false;
  }
  $('#stage').textContent=stage;
}
// Let the browser paint each stage before synchronous scene construction.
const paintStartup=()=>new Promise(resolve=>{
  if(document.hidden)setTimeout(resolve,0);
  else requestAnimationFrame(()=>setTimeout(resolve,0));
});
startupProgress(null,'Preparing the 3D view');
await paintStartup();
setupMapControls();
const scene=new THREE.Scene();scene.background=new THREE.Color('#121214');scene.fog=new THREE.Fog('#121214',18000,200000);
const camera=new THREE.PerspectiveCamera(45,1,5,220000);
const query=new URLSearchParams(location.search);
const touch=matchMedia('(pointer: coarse)');
const engine=preferredEngine(query);
const mapMode=touch.matches && engine!=='babylon';
// Only the default map opens over the government quarter. Direct study
// links may start anywhere along the axis and need their district immediately.
const progressive=mapMode && !['view','history','atmosphere','pool','paving','portico','steps','variant'].some(key=>query.has(key));
// Fetch in parallel with renderer initialization. Older browsers can use
// the ordinary city loader when the streaming gzip decoder is unavailable.
const mapBytes=progressive && typeof DecompressionStream==='function'
  ? fetchPack(import.meta.env.BASE_URL+'data/startup.pack').catch(error=>{console.warn(error);return null})
  : null;
const trial=engine==='babylon'
  ? await import('./babylon.js') : null;
const requestedGPU=engine==='webgpu';
let gpu,gpuRenderer;
if(requestedGPU && navigator.gpu && window.isSecureContext){
  try{
    const module=await import('./webgpu.js');
    gpuRenderer=await module.create();
    gpu=module;
  }catch(error){console.warn('WebGPU unavailable',error)}
}
const renderer=gpuRenderer ?? (trial ? trial.createRenderer(()=>{dirty=true}) : new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}));
document.body.dataset.engine=gpu?'webgpu':trial?'babylon':'webgl';
const budget=frameBudget(gpu?.timer(renderer));
let meter;
if(!trial){
  const badge=document.createElement('a');
  badge.id='engineBadge';
  const url=new URL(location.href);
  url.searchParams.set('engine',gpu?'webgl':'webgpu');
  badge.href=url.href;
  badge.textContent=gpu?'WebGPU · Switch to WebGL':requestedGPU?'WebGL · Retry WebGPU':'WebGL · Switch to WebGPU';
  const reading=document.createElement('span');
  badge.append(reading);
  // Count completed draw submissions during motion only. Ignore idle gaps.
  let first,last,frames=0;
  meter=(time,moving,scale,ms)=>{
    if(!moving || last===undefined || time-last>300){
      first=last=time;
      frames=0;
      return;
    }
    last=time;
    frames++;
    if(time-first>=750){
      reading.textContent=' · '+Math.round(frames*1000/(time-first))+' FPS · '+Math.round(scale*100)+'%'+
        (ms===undefined?'':' · GPU '+ms.toFixed(1)+' ms');
      first=time;
      frames=0;
    }
  };
  if(mapMode){
    badge.querySelector('span').hidden=true;
    $('dialog').append(badge);
    document.body.classList.add('touch-map');
    $('.help').textContent='Drag to pan · Pinch or double tap to zoom';
  }else $('.help').after(badge);
  if(gpu)renderer.onDeviceLost=()=>location.replace(url.href);
}
if(trial)renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
viewport.appendChild(renderer.domElement);
let dirty=true;
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.12;controls.maxPolarAngle=Math.PI/2-.015;controls.minDistance=trial ? .45 : 40;controls.maxDistance=155000;controls.zoomToCursor=true;
const cancelTouch=mapMode?touchMap(renderer.domElement,camera,controls):null;
const desktop=!mapMode && !trial ? desktopMap(renderer.domElement,camera,controls) : null;
if(desktop){
  const compass=$('.north');
  compass.disabled=false;
  compass.title='Face north';
  compass.onclick=()=>desktop.orient(true);
  let wasPlan;
  controls.addEventListener('change',()=>{
    const plan=controls.getPolarAngle()<.01;
    if(plan===wasPlan)return;
    wasPlan=plan;
    $('#top').textContent=plan?'3D':'2D';
    $('#top').setAttribute('aria-label',plan?'Tilt map':'Top view');
  });
  $('.help').textContent='Drag to pan · Scroll to zoom · Right-drag to rotate and tilt';
}
if(mapMode)camera.fov=32;
if(mapMode || desktop){
  const zoom=document.createElement('div');
  zoom.className='mapZoom';
  for(const [label,icon,factor] of [['Zoom in','+',.625],['Zoom out','−',1.6]]){
    const button=document.createElement('button');
    button.setAttribute('aria-label',label);
    button.textContent=icon;
    button.onclick=()=>{
      if(desktop)return desktop.zoom(Math.log(factor));
      cancelTouch();
      camera.position.lerp(controls.target,1-factor);
      controls.update();
    };
    zoom.append(button);
  }
  viewport.after(zoom);
}
if(trial)trial.enableFocus(renderer.domElement,scene,camera,controls);
const base=new THREE.Group(), affected=new THREE.Group(), project=new THREE.Group();scene.add(base,affected,project);
const faceMaterial=(color)=>{const g=new THREE.BoxGeometry(1,1,1);const shades=[.23,.37,1,.1,.48,.18]; const colors=[];for(let i=0;i<24;i++){const c=new THREE.Color(color).multiplyScalar(shades[Math.floor(i/4)]);colors.push(c.r,c.g,c.b)};g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));return g;};
const cityGeo=faceMaterial('#98989a');
const defaultMat=new THREE.MeshBasicMaterial({vertexColors:true}), conflictMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}), compareMat=new THREE.MeshBasicMaterial({color:'#ff644d',side:THREE.DoubleSide});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(350000,350000),new THREE.MeshBasicMaterial({color:'#19191b',depthWrite:false}));ground.rotation.x=-Math.PI/2;ground.position.y=-.2;ground.renderOrder=-6;scene.add(ground);
ground.userData.cityGround=true;
const plannedMat=new THREE.MeshBasicMaterial({vertexColors:true});
// Standalone June–July study. Normal year links retain the February footprint.
const tamms=query.get('variant')==='tamms';
startupProgress(null,'Preparing the city model');
await paintStartup();
const compact=matchMedia('(max-width: 700px), (pointer: coarse)').matches;
const mobileDetail=compact && !trial;
let pendingDistrict,streamTimer,westLens=false,mode='germania';
async function prepareDistrict(){
  const stages=precinctStages(project,plannedMat,{tamms,compact:mobileDetail,progressive,redraw:refreshView});
  for(let stage=stages.next();;stage=stages.next()){
    if(stage.done)return stage.value;
    if(stage.value.precincts){
      pendingDistrict=stages;
      return stage.value.precincts;
    }
    if(mobileDetail){
      startupProgress(null,stage.value);
      await paintStartup();
    }
  }
}
// Render the same scene, controls and camera during the initial geometry pass.
// Heavy lighting and secondary layers wait while a map gesture is in progress.
async function openMap(overview){
  let frame,lastMove=-Infinity;
  const contacts=new Set();
  const canvas=renderer.domElement;
  const down=event=>{if(event.target===canvas)contacts.add(event.pointerId)};
  const up=event=>contacts.delete(event.pointerId);
  const clear=()=>contacts.clear();
  const events=[[window,'pointerdown',down],[window,'pointerup',up],
    [window,'pointercancel',up],[window,'lostpointercapture',up],[window,'blur',clear],[window,'resize',clear]];
  function draw(){
    frame=undefined;
    const distance=controls.getDistance();
    camera.near=Math.max(2,distance/300,(camera.position.y-400)*.12);
    camera.far=19000+distance*1.65;
    camera.updateProjectionMatrix();
    overview?.update(camera,controls,false,true,null,'germania',false,0);
    const central=centralView(camera);
    for(const part of land.children){
      if(part.userData.centreCount!==undefined)
        part.geometry.setDrawRange(0,central?part.userData.centreCount:Infinity);
    }
    north.update(camera);
    renderer.render(scene,camera);
    if(lastMove!==-Infinity && !performance.getEntriesByName('atlas-map-moved').length)
      performance.mark('atlas-map-moved');
  }
  function change(){
    lastMove=performance.now();
    frame??=requestAnimationFrame(draw);
  }
  async function yieldFrame(){
    do{await paintStartup()}while(!document.hidden && (contacts.size || performance.now()-lastMove<160));
  }
  draw();
  for(const [target,type,fn] of events)target.addEventListener(type,fn,true);
  controls.addEventListener('change',change);
  document.body.classList.add('loading-details');
  await paintStartup();
  performance.mark('atlas-map-interactive');
  await yieldFrame();
  return {yieldFrame,stop(){
    for(const [target,type,fn] of events)target.removeEventListener(type,fn,true);
    controls.removeEventListener('change',change);
    cancelAnimationFrame(frame);
  }};
}
const land=new THREE.Group(),details=new THREE.Group();
scene.add(land,details);
const waterways=waterMotion(compact,(eye,level,reach)=>mode==='germania' && plinthCoversWater(eye,level,reach));
const regional=mobileDetail && typeof DecompressionStream==='function';
let terrainStream;
async function cityData(stream=regional){
  try{
    return await loadCity({progress:startupProgress,compact:mobileDetail,stream,camera,controls,
      scene,base,affected,material:conflictMat,makeBoxes,warn,
      redraw:stream?regionRedraw:streamRedraw,compareMaterial:()=>mode==='compare'?compareMat:conflictMat
    });
  }catch(error){
    if(!stream)throw error;
    console.warn('Using complete city overview',error);
    return cityData(false);
  }
}
async function terrainData(){
  if(regional){
    try{
      terrainStream=await loadTerrain({land,camera,controls,redraw:streamRedraw,warn,waterways});
      return;
    }catch(error){console.warn('Using complete landscape',error)}
  }
  await addLandscape(land,touch.matches);
  waterways.add(land);
}
// Keep the city-wide downloads off the first frame's network path. The
// regular loader remains available for browsers without gzip decoding.
const firstLayer=mapBytes?.then(bytes=>bytes?startupLayer(bytes,makeBoxes):null)
  .catch(error=>{console.warn(error);return null});
const earlyCity=progressive && !firstLayer?cityData().catch(error=>error):null;
const terrain=progressive && !firstLayer?terrainData().catch(warn):null;
const precincts=await prepareDistrict();
const north=buildNorth(project,plannedMat);
const proposedCount=precinctCount+3+northBlocks.length+2+headTowers.length;
let initialMap;
const initialLayer=await firstLayer;
if(progressive){
  const overview=await earlyCity;
  await terrain;
  resize();
  reset();
  if(initialLayer || (overview && !(overview instanceof Error))){
    if(initialLayer)scene.add(initialLayer.layer);
    $('#count').textContent=((initialLayer?.count??(overview.count-overview.removed))+proposedCount).toLocaleString('en-US');
    affected.visible=north.trace.visible=false;
    plannedMat.color.set('#ede4cf');
    overview?.setPotsdamer('germania',false);
    initialMap=await openMap(overview);
  }
}
// Start the full map in parallel with the remaining landmark construction.
const fullCity=earlyCity??(progressive?cityData().catch(error=>error):null);
const fullTerrain=terrain??(progressive?terrainData().catch(warn):null);
if(initialLayer)base.visible=land.visible=false;
const southPark=southApproach(precincts);
if(initialMap)await initialMap.yieldFrame();
const updateStreet=boulevardStreet(precincts,refreshView);
const civic=civicSquare(compact);
if(initialMap)await initialMap.yieldFrame();
const historic=historicSquare();
if(initialMap)await initialMap.yieldFrame();
const study=forecourtStudy(historic.group,civic.group);
if(initialMap)await initialMap.yieldFrame();
civic.water=study.water;
civic.reflectors.push(...study.reflectors);
const pavilionToggle=$('#pavilionToggle');
function pavilionView(enabled){
  study.proposal.visible=civic.water.visible=enabled;
  historic.setGardens(enabled);
  pavilionToggle.setAttribute('aria-pressed',String(enabled));
}
pavilionView(query.get('pavilion')!=='off');
pavilionToggle.onclick=()=>{
  pavilionView(!study.proposal.visible);
  refreshView();
};
const updatePatrol=historicPatrol(historic.group,compact);
civic.group.add(historic.civicPaving);
precincts.add(civic.group,historic.group);
if(initialMap)civic.group.visible=false;
startupProgress(null,'Building the scene');
await paintStartup();

waterways.add(project);

function traceRiver(enabled){
  north.trace.visible=enabled;
  $('#river').setAttribute('aria-pressed',String(enabled));
}
traceRiver(false);
$('#river').onclick=()=>{traceRiver(!north.trace.visible);refreshView()};
const updateFacades=addGermaniaFacades(project,plannedMat,null,{tamms});
if(!trial){
  // Window and arcade batches are separate from the masonry reflected
  // by the pool. Only include the ranges lining the square.
  const poolCentre=civic.water.position;
  for(const mesh of updateFacades.group.children){
    if(mesh.userData.bays && mesh.boundingSphere.distanceToPoint(poolCentre)<320)civic.reflectors.push(mesh);
  }
}
const roadMaterial=new THREE.MeshBasicMaterial();
const approach=addAvenue(project,roadMaterial);

// Carry the paving tone under the existing city streets, then taper it
// back to the atlas ground beyond the adjoining blocks. Keep aerial clear.
const cityFloor=new THREE.PlaneGeometry(1550,1850,68,80).rotateX(-Math.PI/2);
const vertices=cityFloor.attributes.position;
const tones=new Float32Array(vertices.count*3);
const pavingTone=new THREE.Color(0xb2a997);
for(let i=0;i<vertices.count;i++){
  const distance=Math.hypot(vertices.getX(i)/770,vertices.getZ(i)/920);
  const blend=THREE.MathUtils.smoothstep(distance,.29,.97);
  pavingTone.clone().lerp(ground.material.color,blend).toArray(tones,i*3);
}
cityFloor.setAttribute('color',new THREE.BufferAttribute(tones,3));
const cityApron=new THREE.Mesh(cityFloor,new THREE.MeshBasicMaterial({vertexColors:true,depthWrite:false}));
const middle=pointOnAxis(1415,292);
cityApron.position.set(middle.x,-.18,middle.z);
cityApron.renderOrder=-5.9;
cityApron.userData.noSunCast=true;
land.add(cityApron);
if(initialMap)await initialMap.yieldFrame();
const renderLight=gpu ? gpu.lighting(scene,renderer,civic.water,compact,precincts,civic.reflectors) :
  trial ? renderer.draw.bind(null,scene) : lighting(scene,renderer,[project,base,affected,details,land,ground],compact,precincts,civic);
let lightSetting='day',occlusion=true;
const aoButton=$('#ao');
if(gpu){
  for(const id of ['steps','portico','atmosphere','paving'])$('#places option[value='+id+']')?.remove();
}
aoButton.onclick=()=>{
  if(lightSetting==='flat'){
    occlusion=true;
    $('[data-light=day]').click();
  }else{
    occlusion=!occlusion;
    aoButton.setAttribute('aria-pressed',String(occlusion));
    dirty=true;
  }
};
for(const button of document.querySelectorAll('[data-light]')){
  button.onclick=()=>{
    paving.cancel();
    lightSetting=button.dataset.light;
    $('#pavingSun').setAttribute('aria-pressed',String(lightSetting==='late'));
    $('#walkLight').setAttribute('aria-pressed',String(lightSetting==='night'));
    aoButton.setAttribute('aria-pressed',String(occlusion && lightSetting!=='flat'));
    for(const b of document.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',String(b===button));
    dirty=true;
  };
}
// Orientation label is kept in the HUD; north is negative model Z.
const modes = {
  berlin: ['Berlin', 'Zoom in anywhere in Berlin to see cadastral footprints, courtyards and generalized roof shapes.'],
  compare: ['Compare', 'Yellow shows the proposed structures. Coral marks existing buildings that intersect the estimated plan.'],
  germania: ['Germania', 'The proposed buildings replace the existing volumes that overlap the plan.']
};
let count = 0, removed = 0;
const roadFinish=sharedRoad();
let year=1942;
const finial=lanternFinial();
project.add(finial);
const printLook=query.get('history')==='print';
const finishes=$('#finishes');
const chamberToggle=$('#chamberToggle');
function sectionView(visible,open){
  chamberToggle.hidden=!visible;
  chamberToggle.setAttribute('aria-pressed',String(open));
  chamberToggle.textContent=open?'Show roof':'Open plan';
  precincts.cutawayParliament(open);
}
chamberToggle.onclick=()=>{
  sectionView(true,chamberToggle.getAttribute('aria-pressed')!=='true');
  refreshView();
};
function updateWalk(){
  const active=mode==='germania';
  $('#era').hidden=!active;
  precincts.squareBase.visible=!active;
  precincts.context.visible=active;
  pavilionToggle.hidden=!active || year!==2026;
  civic.group.visible=active && year===2026;
  const textured=active && finishes.getAttribute('aria-pressed')==='true';
  historic.group.visible=active && year===1942;
  finial.visible=historic.group.visible;
  const hybrid=active && year===2026;
  cityApron.visible=hybrid;
  precincts.setPotsdamer(hybrid);
  southPark.setYear(hybrid?2026:1942);
  city?.setPotsdamer(mode,hybrid);
  southPark.setMaterials(textured);
  north.setMaterials(textured);
  historic.setMaterials(textured);
  civic.setMaterials(textured);
  precincts.setHall(active ? year : 1942,textured,active);
  precincts.setWalk(active ? year : 1942,textured);
  updateFacades.setFinishes(hybrid?2026:1942,textured);
  approach.setModern(hybrid);
  for(const segment of approach)segment.material=textured ? roadFinish : roadMaterial;
  refreshView();
}
for(const button of document.querySelectorAll('[data-year]')){
  button.onclick=()=>{
    year=Number(button.dataset.year);
    for(const b of document.querySelectorAll('[data-year]'))b.setAttribute('aria-pressed',String(b===button));
    setMode(mode);
  };
}
finishes.onclick=()=>{
  finishes.setAttribute('aria-pressed',String(finishes.getAttribute('aria-pressed')!=='true'));
  updateWalk();
};
$('#visitWalk').onclick=()=>{
  $('#places').value='walkSouth';
  $('#places').dispatchEvent(new Event('change'));
};
function setMode(next) {
  refreshView();
  mode = next;
  sectionView(false,false);
  updateWalk();
  $('#river').hidden=mode==='berlin';
  plannedMat.color.set(mode==='germania'?'#ede4cf':'#edff00');
  roadMaterial.color.set(mode==='germania'?'#978f80':'#b9c628');
  $('.planned-legend').textContent=proposedCount+' proposed complexes';
  $('.planned-legend').style.setProperty('--proposal',mode==='germania'?'#ede4cf':'#edff00');
  project.visible = mode !== 'berlin';
  affected.visible = mode !== 'germania';
  for (const o of affected.children) o.material = mode === 'compare' ? compareMat : conflictMat;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  $('#scenario-title').textContent = modes[mode][0];
  $('#scenario-description').textContent = modes[mode][1];
  $('.planned-legend').hidden = mode === 'berlin';
  $('.removed-legend').hidden = mode !== 'compare';
  if (!count) return;
  const adjustment=year===2026 ? city.restored-1 : 0;
  const visible = (mode === 'germania' ? count - removed + proposedCount + adjustment : count + (mode==='compare'?proposedCount:0)).toLocaleString('en-US');
  $('#count').textContent = visible;
  $('.removed-legend').textContent = removed + ' potential conflicts';
  $('#status').classList.add('ready');
  $('#status').textContent = modes[mode][0] + ', ' + visible + ' building volumes';
}
$('#info').onclick = () => $('dialog').showModal();
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));

function adjustLens(){
  camera.zoom=controls.enabled && westLens?Math.min(2.08,.84*camera.aspect):1;
}
function view(target,pos,west=false,plan=false){
  cancelTouch?.();
  desktop?.cancel();
  if(mapMode && !plan){
    const distance=Math.hypot(...pos.map((n,i)=>n-target[i]));
    // Preserve the study framing with the narrower map lens.
    pos=mapPosition(target,distance*Math.tan(Math.PI/8)/Math.tan(Math.PI*camera.fov/360));
    west=false;
  }
  westLens=west;
  adjustLens();
  dirty=true;
  controls.target.set(...target);
  camera.position.set(...pos);
  controls.update();
}
function reset(){
  if(mapMode)return view([-1450,0,-220],[-1450,1810,-220]);
  view([-1430,0,190],[400,1330,2000]);
}
function focus(){view([-1560,0,1500],[2700,5700,7600])}
function overview(){
  const distance = Math.min(150000, Math.max(54000, (mapMode?90000:68000) / camera.aspect));
  view([1350,0,1960],[1350,distance,1961],false,true);
}
function top(){
  if(desktop)return desktop.orient(false);
  const t=controls.target.clone(),d=controls.getDistance();
  view([t.x,0,t.z],[t.x,Math.max(800,d),t.z+.01],false,true);
}
$('#focus').onclick=focus;$('#overview').onclick=overview;$('#reset').onclick=reset;$('#top').onclick=top;if(!progressive)reset();
function resize(){
  dirty=true;
  const w=viewport.clientWidth,h=viewport.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;
  adjustLens();
  camera.updateProjectionMatrix();
  if(trial)renderer.setSize(w,h,false);
  else if(gpu){
    renderer.setPixelRatio(renderRatio(w,h,devicePixelRatio,touch.matches,renderer.backend.device.limits.maxTextureDimension2D));
    renderer.setSize(w,h,false);
  }else renderer.setDrawingBufferSize(w,h,renderRatio(w,h,devicePixelRatio,touch.matches,renderer.capabilities.maxTextureSize,mapMode));
}
new ResizeObserver(resize).observe(viewport);
resize();
function makeBoxes(arr,parent){
  const mesh=boxInstances(cityGeo,defaultMat,arr);
  if(mesh)parent.add(mesh);
  return mesh;
}

let city,trees,photo=false,refresh=true,moving=false,settle,walkDetailTimer;
const updatePlaces=landmarks(details,trial?null:refreshView);
const treeSwitch=$('#trees');
treeSwitch.onclick=()=>{
  treeSwitch.setAttribute('aria-pressed',String(treeSwitch.getAttribute('aria-pressed')!=='true'));
  refreshView();
};
// Study links and comparisons use a stable frame for each identified parcel.
for(const {name} of boulevardBlocks)$('#places').add(new Option('Boulevard · '+name,name));
$('#places').onchange=event=>{
  const test=event.target.value;
  if(['paving','steps','portico','pool','atmosphere'].includes(test)){
    event.target.value='';
    if(mode!=='germania')setMode('germania');
    if(test==='pool' || test==='atmosphere')$('[data-year="2026"]').click();
    walk.preview(test);
    return;
  }
  if(test==='historicView'){
    event.target.value='';
    if(mode!=='germania')setMode('germania');
    $('[data-year="1942"]').click();
    walk.preview(test);
    return;
  }
  // Extend the sightline beyond nearby sculptures to preserve the orbit radius.
  const detailView=([u,y,v],[x,h,z])=>{
    const a=pointOnAxis(v,u),b=pointOnAxis(z,x);
    const dx=b.x-a.x,dz=b.z-a.z,k=Math.max(1,42/Math.hypot(dx,dz));
    return {x:a.x+k*dx,z:a.z+k*dz,y:y+k*(h-y),eye:[-k*dx,y,-k*dz],aspect:0};
  };
  const terminalView=([x,y,z],[u,v,w])=>detailView([x,y,z+stationFront],[u,v,w+stationFront]);
  const basinView=([x,y,z],[a,h,b])=>{
    const eye=northPoint(x,z),target=northPoint(a,b);
    return {...target,y:h,eye:[eye.x-target.x,y,eye.z-target.z],aspect:0};
  };
  const hallDetail=([u,y,v],[x,h,z])=>detailView([u,y,v+HALL_Z],[x,h,z+HALL_Z]);
  const pedestrian=(x,z,tx,tz)=>{
    const eye=pointOnAxis(z,x),target=pointOnAxis(tz,tx);
    return {...target,y:1.45,eye:[eye.x-target.x,2.3,eye.z-target.z],aspect:0};
  };
  // Aim past the panel so OrbitControls keeps its normal minimum distance.
  const signView=(x,z,dx,dz,height,minAspect=.95)=>{
    const scale=Math.max(1,minAspect/camera.aspect);
    dx*=scale; dz*=scale;
    const eye=pointOnAxis(z+dz,x+dx),target=pointOnAxis(z-14*dz,x-14*dx);
    return {...target,y:height-.62,eye:[eye.x-target.x,height,eye.z-target.z],aspect:0};
  };
  const parcel=boulevardBlocks.find(p=>p.name===event.target.value);
  function lotView({name,bounds:[l,r,n,s]}){
    const x=(l+r)/2,z=(s+n)/2,side=name.startsWith('W')?1:-1;
    const extent=Math.max(130,(r-l)*.96,(s-n)*1.15);
    return detailView([x+side*extent*.82,extent*.92+43,z+extent*.54],[x,21,z]);
  }
  const planned=parcel?lotView(parcel):{
    boulevardSurvey:detailView([12,716,5100],[0,0,3190]),
    boulevardReverse:detailView([-12,645,1250],[0,0,2800]),
    avenuePark:detailView([88,82,2490],[0,2,2325]),
    avenueCross:detailView([43, 5.2, 2533],[23, 1.8, 2555]),
    avenueRight:detailView([-43, 10, 2015],[-25, 1, 2047]),
    avenueBike:detailView([33.9, 2.45, 2347],[29, 1.8, 2370]),
    avenueBoard:detailView([28.05, 2.26, 2360.75],[26.86, 1.9, 2366]),
    avenueStop:detailView([36,3.9,2400],[22,2.3,2365]),
    avenueTurn:detailView([57,43,3818],[0,3,3948]),
    avenuePortal:detailView([-15,4.5,3850],[-24,3,3896]),
    districtPlan:terminalView([-86,1320,-398],[-86,0,-399]),
    districtCourt:terminalView([-204,6,-514.5],[-252,13,-514.5]),
    districtWest:terminalView([-111,196,-317],[-348,10,-519]),
    districtEast:terminalView([45,284,-655],[397,4,-436]),
    districtEntry:terminalView([-118,96,-235],[0,0,-77]),
    districtLane:terminalView([-151,3.2,-378],[-398,10,-378]),
    districtGallery:terminalView([162,3,-461],[212,10,-557]),
    southSquare:terminalView([318,295,-60],[0,0,-425]),
    southWalk:terminalView([43,3,-315],[39,6,-450]),
    southArrival:terminalView([10,10,-58],[0,24,-840]),
    stationLoop:detailView([-71,65,4825],[0,1,4910]),
    avenueExit:detailView([61,48,4507],[0,3,4365]),
    boulevardMiddle:detailView([-335,445,3210],[60,0,2660]),
    nordFront:basinView([49, 61, -1060],[0, 48, -1300]),
    nordEntry:basinView([17, 5, -1254],[0, 9, -1291]),
    nordRail:basinView([426, 218, -1128],[32, 24, -1440]),
    nordTracks:basinView([455, 37, -1470],[147, 18, -1515]),
    moabit:basinView([-309, 616, -312],[-690, 0, -610]),
    moabitGate:basinView([-454, 6, -600],[-535, 9, -600]),
    moabitCourt:basinView([-680, 9, -542],[-680, 11, -830]),
    northSide:basinView([227, 53, -886],[365, 14, -1022]),
    basinAxis:basinView([28,134,105],[0,38,-847]),
    basinTowers:basinView([234,146,-898],[0,70,-1226]),
    basinPolice:basinView([-62,30,-93],[-272,20,-185]),
    basinNavy:basinView([-184,62,-700],[298,23,-590]),
    basinWalk:basinView([-223,5,-447],[-226,8,-690]),
    basinDeck:basinView([154,18,-524],[213,3,-602]),
    basinHall:basinView([174,134,-1143],[-26,19,10]),
    basinCivic:basinView([146,73,-590],[-272,41,-610]),
    basinMirror:{x:HALL.x-64,z:HALL.z-489,y:1,eye:[-46,13,-356],aspect:.72},
    basinQuay:{...northPoint(-16,-191),y:1,eye:[-197,6.4,42],aspect:0},
    spreeMirror:{x:-1075,z:-42,y:1,eye:[123,8,-15],aspect:0},
    spreeBend:{x:-1970,z:-154,y:0,eye:[-105,36,-25],aspect:.62},
    spreeGardens:detailView([-265,96,167],[-354,0,12]),
    canalMirror:{x:-359,z:2371,y:0,eye:[-134,12,-54],aspect:.65},
    basin:{...northPoint(0,-555),eye:[1300,1230,210],y:10,aspect:1.57},
    station:{...northPoint(0,-1350),eye:[340,243,505],y:32,aspect:1.35},
    waterfront:{...northPoint(0,-310),eye:[-405,82,-751],y:52},
    rathaus:{...northPoint(-269,-610),eye:[244,112,-40],y:32},
    spree:{...pointOnAxis(86),eye:[-14,1200,238],y:0,aspect:1.54},
    spreeEast:{x:river[1][0],z:river[1][1],eye:[136,36,-35],y:6,aspect:1.35},
    spreeWest:{x:river.at(-2)[0],z:river.at(-2)[1],eye:[-148,39,-68],y:6,aspect:1.35},
    historicPlazaStudy:detailView([40,555,826],[-85,12,120]),
    civicPlazaStudy:detailView([40,555,826],[-85,12,120]),
    civicMarket:detailView([49,2.8,281.5],[98,3.1,275]),
    civicMuseumPair:detailView([0,8.4,99],[0,1.8,58]),
    civicMuseum:detailView([-1,10.9,68],[15.7,-1,58.4]),
    civicWaterGarden:detailView([-92,2.35,124],[-109,4.3,48]),
    historicCourtNight:detailView([207,198,406],[0,0,130]),
    civicCourtNight:detailView([207,198,406],[0,0,130]),
    civicPavilion:detailView([74,37,141],[0,5,58]),
    civicPavilionWalk:detailView([6,2.3,117],[0,5.8,58]),
    civicPavilionPlan:detailView([3,299,64],[0,0,58]),
    historicPlan:{...pointOnAxis(281,-16),eye:[-6,405,98],y:0,aspect:1.54},
    historicReich:{...places.reichstag,eye:[-174,40,56],y:29,aspect:.88},

    historicLantern:{...hallPoint(0,0),eye:[-14,306,65],y:301,aspect:1.35},
    historicEntry:{...hallPoint(177,0),eye:[-118,9,203],y:32,aspect:0},
    civicEvening:{...pointOnAxis(88),eye:[-17,37,418],y:111,aspect:1.05},
    civicReichWest:{...places.reichstag,eye:[-210,21,-6.13],y:17.8,aspect:0},
    civicExterior:{...hallPoint(0),eye:[246,257,530],y:128,aspect:1.13},
    civicDome:{...hallPoint(0),eye:[142,311,248],y:201,aspect:1.48},
    civicRamps:{...hallPoint(172,105),eye:[39,41,92],y:7,aspect:1.4},
    civicGate:{...hallPoint(165,0),eye:[39,14,83],y:26,aspect:1.35},
    civicLantern:{...hallPoint(0),eye:[47,298,64],y:270,aspect:1.4},
    civicPlan:{...pointOnAxis(281,-16),eye:[-6,405,98],y:0,aspect:1.54},
    civicHall:{...hallPoint(210,0),eye:[70,102,162],y:23,aspect:1.25},
    civicVisitors:signView(-149.25,284.6,1.4,-4.3,1.48,.64),
    civicSeats:signView(-67.9,264.28,2.35,3.5,1.28,.62),
    civicNightWalk:{...pointOnAxis(316,-163),eye:[19,3.5,-39],y:.65,aspect:.75},
    civicLight:signView(-82,272,1.25,3.1,5.22,.42),
    civicWalkLights:signView(-82,272,13.5,6.5,3.42,.48),
    civicPlate:signView(-34.02,398,-.55,2.83,3.10,.64),
    civicBin:signView(-225.7,352.15,-2.68,.68,1.52,.48),
    civicInfo:signView(-34.65,451,.12,3.85,1.87,.55),
    civicSigns:signView(-42,268,3.6,5.1,3.35),
    civicMemory:signView(-207,251,-3.85,1,1.64,1.23),
    civicLawn:{...pointOnAxis(210,-103),eye:[-15,1.15,39],y:1.3,aspect:0},
    civicFlowers:{...pointOnAxis(263,-126),eye:[-42,1.85,-1.5],y:.4,aspect:0},
    civicGrove:{...pointOnAxis(251,-111),eye:[-47,2.1,21],y:3.3,aspect:0},
    civicShade:{...pointOnAxis(266,92),eye:[34,2.25,-29],y:3.2,aspect:0},
    square:{...pointOnAxis(242,-48),eye:[155,638,629],y:55,aspect:1.38},
    walkPlan:{...pointOnAxis(366,-128),eye:[-5,335,110],y:0,aspect:1.45},
    walkEast:pedestrian(37,467,37,415),
    walkTiergarten:{...pointOnAxis(512),eye:[-26,325,163],y:0,aspect:1.55},
    walkParkAxis:{...pointOnAxis(1000,-85),eye:[-7,1560,25],y:0,aspect:1.1},
    civicPotsdamer:{...pointOnAxis(1312,147),eye:[-82,646,325],y:0,aspect:1.16},
    civicArcades:detailView(mapMode?[192.35,106,1382.5]:[195.26,73,1385.83],[227.69,0,1354.64]),
    civicSony:{x:-1387,z:995,eye:[-52,177,121],y:33,aspect:1.17},
    civicTowers:{x:-1270,z:1082,eye:[191,109,-26],y:47,aspect:1.15},
    civicPotsdamerWalk:pedestrian(93,1455,221,1355),
    civicShops:pedestrian(112,1439,165,1389),
    civicCafe:pedestrian(193.12,1368.82,230,1335),
    civicPotsdamerBack:pedestrian(292,1301,185,1383),
    civicParkWalk:pedestrian(225,1553,268,1418),
    civicParkPlan:{...pointOnAxis(1468,260),eye:[-22,501,173],y:0,aspect:1.04},
    historicBasinFront:hallDetail([-45, 101, -716],[0, 104, 0]),
    historicBasinLoggia:hallDetail([-161, 46, -348],[0, 39, -155]),
    historicWestGallery:hallDetail([-444, 60, -93],[-155, 49, 0]),
    historicColonnade:hallDetail([-189, 16, 76],[-201, 13, 0]),
    historicNewReich:detailView([182, 65, 201],[250.5, 13, 80]),
    historicChamber:detailView([279.5, 204, 80],[283.5, 3, 80]),
    historicJoin:detailView([232, 17, 189],[275, 11, 189]),
    historicEntryReich:detailView([223, 17, 97],[250.5, 14, 80]),
    historicReichPair:detailView([487, 218, 184],[279, 8, 151]),
    historicParliamentPortico:detailView([208,9,106],[248,11,123]),
    historicParliamentPlan:detailView([254,587,55],[254,0,42]),
    historicWestBank:detailView([-459,815,108],[-459,0,94]),
    historicGardenBank:detailView([-781,358,487],[-562,0,230]),
    historicNorthPlan:detailView([-160,3890,-800],[-160,0,-865]),
    historicHallPlan:detailView([18,1200,44],[18,0,28]),
    historicEastPassage:detailView([249,14,HALL_Z-101],[249,9,HALL_Z+42]),
    historicEastGallery:hallDetail([326, 137, -132],[156, 38, 0]),
    historicDome:hallDetail([194, 275, 308],[0, 182, 0]),
    historicPalm:hallDetail([6,36.65,173],[4.5,36.25,164]),
    historicQuadriga:hallDetail([173,103,155],[143, 100, 144]),
    historicBanners:{...hallDetail([0,47,575],[0,48,160]),aspect:1.03},
    historicTextile:{...hallDetail([130,48,201],[143,52,160]),aspect:.75},
    historicEagle:hallDetail([79, 51, 181],[82, 50.5, 167]),
    historicLantern:hallDetail([58, 296, 75],[0, 278, 0]),
    historicTellus:hallDetail([84,19,189],[96,18.5,168]),
    historicAtlas:hallDetail([-84, 18, 189],[-96, 18.5, 168]),
    historicLion:detailView([25, 61, 482],[49, 58, 470]),
    historicFrieze:detailView([-185, 42, 302],[-242, 43, 282]),
    historicChariot:detailView([12, 8, 1545],[0, 6, 1530]),
    historicWing:detailView([-20, 37, 1374],[-48, 38, 1358]),
    historicCourt:detailView([156,21,1539],[168,14,1529]),
    historicGate:{...pointOnAxis(0),eye:[-23.4,8,512],y:77,aspect:1.35},
    historicTourism:{...pointOnAxis(1530,-72),eye:[162,48,13],y:10,aspect:1.35},
    historicAllianz:{...pointOnAxis(1530,72),eye:[-162,42,16],y:11,aspect:1.35},
    historicFountain:{...pointOnAxis(1530),eye:[56,26,48],y:7,aspect:1.33},
    historicOKH:{...pointOnAxis(1390,-319),eye:[465,413,338],y:24,aspect:1.34},
    historicTower:{...pointOnAxis(1570,-370.5),eye:[10,44,-215],y:58,aspect:1.25},
    historicMemorial:{...pointOnAxis(1261,-96),eye:[116,84,145],y:32,aspect:1.24},
    walkRunder:{...pointOnAxis(1430,0),eye:[-3,795,18],y:0,aspect:1.35},
    walkEastCourts:{...pointOnAxis(1775,284),eye:[-4,511,18],y:0,aspect:1.35},
    walkRunderStreet:pedestrian(-38,1642,58,1458),
    walkGateway:{...pointOnAxis(439),eye:[-8,9,112],y:21,aspect:1.48},
    walkSouth:pedestrian(-37,465,-37,415),
    walkArcade:{...pointOnAxis(405,-149),eye:[-23,6,-36],y:12,aspect:1.15},
    walkBalcony:{...pointOnAxis(282,palaceFront+8),eye:[54,9,20],y:22,aspect:1.1},
    walkWest:pedestrian(-228,386,-229,336),
    palace:{...pointOnAxis(282,palaceFront),eye:[218,49,56],y:21,aspect:1.5},
    palaceDetail:{...pointOnAxis(282,palaceFront),eye:[67,10,44],y:23,aspect:1.2},
    palacePlan:{...pointOnAxis(282,-407),eye:[6,438,55],y:0,aspect:1.38},
    hallPortico:{...hallPoint(160),eye:[30,33,147],y:36},
    archDetail:detailView([55,19,bz(953)],[55,16,bz(980)]),
    archSide:detailView([251,89,bz(970)],[78,52,bz(999)]),
    archCrown:detailView([37,137,bz(958)],[0,117,bz(986)]),
    archOblique:detailView([-143,94,bz(901)],[0,47,bz(990)]),
    archWalk:detailView([0,3,bz(956)],[0,1,bz(980)]),
    canalOther:detailView([68,45,1827],[94,0,1854]),
    boulevardRow:detailView([76,5,2370],[76,2,2470]),
    sued:terminalView([392,341,-294],[-5,13,165]),
    suedNorth:terminalView([0,23,-318],[0,25,12]),
    suedEntry:terminalView([68,9,-80],[0,26,0]),
    suedSouth:terminalView([90,38,785],[0,19,461]),
    suedPlan:terminalView([0,990,301],[0,0,300]),
    suedCourt:terminalView([-199,103,533],[-115,16,425]),
    suedHall:terminalView([8,7,72],[0,5,180]),
    suedRail:terminalView([59,-5.8,103],[40,-6,164]),
    suedMap:terminalView([130,13,201],[179,12,220]),
    archGates:detailView([6,14,bz(933)],[0,33,bz(980)]),
    archNorth:detailView([0,4,bz(905)],[0,52,bz(980)]),
    archSouth:detailView([0,5,bz(1095)],[0,52,bz(1020)]),
    archVault:detailView([0,2,bz(1028)],[0,28,bz(963)]),
    octagonEast:detailView([49,23,3837],[-292,14,3837]),
    rimplFront:detailView([-340,20,3878],[-230,16,3723]),
    canalDeck:detailView([-57,44,1780],[-95,1,1720]),
    crossEast:detailView([-414,6,3832],[-180,2,3827]),
    runderBack:detailView([0,7,1650],[0,4,1490]),
    rimpl:detailView([-126,3,circle.z],[-335,19,circle.z]),
    rechteck:detailView([365,3,bz(914)],[343,25,bz(848)]),
    tammsFront:detailView([344,38,3934],[344,34,3705]),
    tamms:detailView([524,141,bz(925)],[344,28,bz(827)]),
    canalPlan:detailView([5,606,bz(180)+10],[5,0,bz(180)]),
    westA:detailView([70,19,eastAxes[0]],[-94,16,eastAxes[0]]),
    westB:detailView([70,19,eastAxes[1]],[-94,16,eastAxes[1]]),
    westC:detailView([70,19,eastAxes[2]],[-130,16,eastAxes[2]]),
    eastA:detailView([68,3,eastAxes[0]],[350,15,eastAxes[0]]),
    eastC:detailView([68,3,eastAxes[2]],[350,15,eastAxes[2]]),
    eastBack:detailView([559,410,bz(687)],[312,0,bz(550)]),
    boulevardPlan:detailView([70,3960,bz(540)+55],[70,0,bz(540)]),
    eastCourtsPlan:detailView([120,1370,bz(516)+60],[120,0,bz(516)]),
    eastCourtsWalk:pedestrian(72,eastAxes[1],380,eastAxes[1]),
    boulevardCross:detailView([45,895,circle.z+95],[45,0,circle.z]),
    archApproach:detailView([260,445,bz(765)],[0,23,bz(977)]),
    arcade:{...pointOnAxis(bz(299),-94),eye:[86,24,52],y:17},
    hall:{...HALL,eye:[282,306,555],y:110},
    boulevard:{...pointOnAxis(2650),eye:[570,1030,1970],y:20},
    junctionPlan:detailView([0,300,565],[0,0,540]),
    parkWest:detailView([-280, 82, 998],[-335, 0, 874]),
    parkEast:detailView([214, 104, 1024],[177, 0, 833]),
    parkCross:detailView([8, 8, 912],[55, 1, 898]),
    parkSeat:detailView([121, 3.1, 842],[141, 1.3, 853.24]),
    parkWoods:detailView([-179, 3.2, 774],[-198, 1.4, 863]),
    parkSouth:detailView([53, 9, 1070],[142, 2, 1040]),
    tiergartenView:detailView([0,492,1237],[0,0,770]),
    tiergartenStreet:detailView([40,2.13,712],[38,1.16,652]),
    crossing:{...pointOnAxis(crossingAt(0),120),eye:[-190,705,470],y:0},
    runder:{...pointOnAxis(RUNDER_PLATZ.z),eye:[165,460,350],y:0},
    plaza:{...pointOnAxis(circle.z,circle.x),eye:[425,550,530],y:12}
  }[event.target.value];
  if(event.target.value==='tower' && mode==='germania' && year===1942)setMode('berlin');
  if(event.target.value.startsWith('historic')){
    if(mode!=='germania')setMode('germania');
    $('[data-year="1942"]').click();
  }
  if(event.target.value.startsWith('civic')){
    if(mode!=='germania')setMode('germania');
    $('[data-year="2026"]').click();
  }
  if(['civicEvening','civicNightWalk','historicCourtNight','civicCourtNight'].includes(event.target.value))$('[data-light=night]').click();
  if(event.target.value.startsWith('walk') && mode!=='germania')setMode('germania');
  if(planned && mode==='berlin')setMode('germania');
  if(event.target.value.startsWith('spree'))traceRiver(event.target.value==='spree');
  sectionView(['historicNewReich','historicChamber','historicJoin','historicEntryReich','historicReichPair'].includes(test),
    test==='historicChamber');
  const place=planned || places[event.target.value];
  if(!place)return;
  const {x,z,y,eye}=place;
  const scale=Math.max(1,(place.aspect ?? (event.target.value==='reichstag' ? 1.15 : event.target.value==='gate' ? .82 : .6))/camera.aspect);
  // The default touch bearing hides the station interior behind its roof
  // and the promenade behind a tower. Preserve these study sightlines.
  const fixedBearing=['suedRail','suedHall','suedMap','civicArcades'].includes(event.target.value);
  view([x,y,z],[x+eye[0]*scale,y+(eye[1]-y)*scale,z+eye[2]*scale],event.target.value==='civicReichWest',fixedBearing);
  event.target.value='';
  viewport.focus({preventScroll:true});
};
function refreshView(){refresh=true;dirty=true}
function warn(error){
  $('#warning').hidden=false;
  console.warn(error);
}
for(const button of document.querySelectorAll('[data-ground]')){
  button.onclick=()=>{
    photo=button.dataset.ground==='aerial';
    for(const other of document.querySelectorAll('[data-ground]')){
      other.setAttribute('aria-pressed',String(button===other));
    }
    document.body.classList.toggle('photo',photo);
    land.visible=!photo;
    refreshView();
  };
}

let firstFramePending=false,motionPrimed=false;

// Coalesce partial layers. A drag still marks the scene dirty immediately.
function regionRedraw(){
  // Newly resident city packs still need their visible instances selected.
  refresh=true;
  streamRedraw();
}
function streamRedraw(){
  if(!mobileDetail){dirty=true;return}
  streamTimer??=setTimeout(()=>{streamTimer=undefined;dirty=true},95);
}
async function load(){
  startupProgress(10,'Loading city data');
  await paintStartup();
  setMode(mode);
  // Reserve detailed street trees for the closest municipal records.
  const streetLimit=trial?64:mapMode?6:16;
  addTrees(details,streamRedraw,warn,southPark.setRows,streetLimit,mapMode).then(update=>{trees=update;refreshView()}).catch(warn);
  const landscape=fullTerrain??terrainData().catch(warn);
  landscape.then(refreshView);
  try{
    const loaded=await (fullCity??cityData());
    if(initialLayer || regional)await landscape;
    if(loaded instanceof Error)throw loaded;
    city=loaded;
    count=city.count;
    removed=city.removed;
    setMode(mode);
    refreshView();
    if(import.meta.env.DEV && location.search==='?benchmark'){
      setTimeout(async()=> (await import('./benchmark.js')).benchmark(camera,controls,renderer),3500);
    }
    const studyView=new URLSearchParams(location.search).get('view');
    const views=new Map([
      ...boulevardBlocks.map(({name})=>[name,name]),
      ['avenue-cross','avenueCross'],
      ['avenue-right','avenueRight'],
      ['avenue-bike','avenueBike'],
      ['avenue-board','avenueBoard'],
      ['district-plan','districtPlan'],['district-court','districtCourt'],['district-west','districtWest'],['district-east','districtEast'],['district-entry','districtEntry'],['district-lane','districtLane'],['district-gallery','districtGallery'],
      ['boulevard-survey','boulevardSurvey'],['boulevard-reverse','boulevardReverse'],['boulevard-middle','boulevardMiddle'],['avenue-park','avenuePark'],['avenue-stop','avenueStop'],['avenue-turn','avenueTurn'],['avenue-portal','avenuePortal'],['avenue-exit','avenueExit'],['south-square','southSquare'],['south-walk','southWalk'],['south-arrival','southArrival'],['station-loop','stationLoop'],
      ['plaza-1942','historicPlazaStudy'],['plaza-2026','civicPlazaStudy'],
      ['archDetail','archDetail'],
      ['archSide','archSide'],
      ['archCrown','archCrown'],
      ['archOblique','archOblique'],
      ['archWalk','archWalk'],
      ['canalOther','canalOther'],
      ['boulevardRow','boulevardRow'],
      ['arch-north','archNorth'],['arch-south','archSouth'],['arch-vault','archVault'],
      ['suedbahnhof','sued'],['sued-north','suedNorth'],['sued-entry','suedEntry'],
      ['sued-south','suedSouth'],['sued-plan','suedPlan'],['sued-court','suedCourt'],
      ['sued-hall','suedHall'],['sued-rail','suedRail'],['sued-map','suedMap'],
      ['sued-walk','suedNorth'],['sued-platform','suedRail'],['sued-bridge','suedHall'],
      ['arch-gates','archGates'],['archNorth','archNorth'],
      ['archSouth','archSouth'],
      ['archVault','archVault'],
      ['octagon-east','octagonEast'],['rimpl-front','rimplFront'],['canal-deck','canalDeck'],['cross-east','crossEast'],['runder-back','runderBack'],
      ['rimpl','rimpl'],
      ['rechteck','rechteck'],
      ['tamms-front','tammsFront'],['tamms','tamms'],
      ['canalPlan','canalPlan'],
      ['westA','westA'],['westB','westB'],['westC','westC'],
      ['eastA','eastA'],
      ['eastC','eastC'],
      ['eastBack','eastBack'],
      ['boulevard','boulevard'],['boulevard-plan','boulevardPlan'],['boulevard-east','eastCourtsPlan'],
      ['boulevard-walk','eastCourtsWalk'],['boulevard-cross','boulevardCross'],['arch-approach','archApproach'],
      ['park-west','parkWest'],
      ['park-east','parkEast'],
      ['park-cross','parkCross'],
      ['park-seat','parkSeat'],
      ['park-woods','parkWoods'],
      ['park-south','parkSouth'],
      ['junction','junctionPlan'],['tiergarten','tiergartenView'],['tiergarten-street','tiergartenStreet'],['tiergarten-walk','tiergartenStreet'],
      ['museum-pair','civicMuseumPair'],['museum-west','civicMuseumPair'],['lift-west','civicMuseumPair'],['foyer-west','civicMuseumPair'],
      ['museum','civicMuseum'],['foyer','civicMuseum'],['lift','civicMuseum'],['museum-walk','civicMuseum'],
      ['market','civicMarket'],['water-garden','civicWaterGarden'],
      ['palace-roofs','palacePlan'],['chancellery','walkArcade'],['hall-portico','hallPortico'],
      ['square-1942','historicCourtNight'],['square-2026','civicCourtNight'],
      ['pavilion','civicPavilion'],['pavilion-walk','civicPavilionWalk'],['pavilion-plan','civicPavilionPlan'],
      ['nord-front','nordFront'],
      ['nord-entry','nordEntry'],
      ['nord-rail','nordRail'],
      ['nord-tracks','nordTracks'],
      ['moabit','moabit'],
      ['moabit-gate','moabitGate'],
      ['moabit-court','moabitCourt'],
      ['north-side','northSide'],
      ['basin-axis','basinAxis'],['basin-towers','basinTowers'],['basin-police','basinPolice'],
      ['basin-navy','basinNavy'],['basin-walk','basinWalk'],['basin-deck','basinDeck'],
      ['basin-hall','basinHall'],['basin-civic','basinCivic'],['basin-water','basinMirror'],['basin-quay','basinQuay'],['spree-water','spreeMirror'],
      ['spree-bend','spreeBend'],['canal-water','canalMirror'],
      ['spree-gardens','spreeGardens'],['spree-walk','spreeGardens'],
      ['basin-front','historicBasinFront'],
      ['basin-loggia','historicBasinLoggia'],
      ['west-gallery','historicWestGallery'],
      ['colonnade','historicColonnade'],
      ['new-reichstag','historicNewReich'],
      ['chamber','historicChamber'],
      ['wallot-link','historicJoin'],
      ['wallot-west','civicReichWest'],['wallot','historicReich'],
      ['reich-entry','historicEntryReich'],
      ['reich-pair','historicReichPair'],
      ['parliament-portico','historicParliamentPortico'],['parliament-plan','historicParliamentPlan'],['west-bank','historicWestBank'],['garden-bank','historicGardenBank'],['north-plan','historicNorthPlan'],['hall-plan','historicHallPlan'],['east-passage','historicEastPassage'],
      ['east-gallery','historicEastGallery'],
      ['dome','historicDome'],
      ['capitals','historicPalm'],
      ['quadriga','historicQuadriga'],
      ['banners','historicBanners'],['textile','historicTextile'],
      ['eagle','historicEagle'],
      ['lantern','historicLantern'],
      ['tellus','historicTellus'],
      ['atlas','historicAtlas'],
      ['lion','historicLion'],
      ['frieze','historicFrieze'],
      ['chariot','historicChariot'],
      ['wing','historicWing'],
      ['allianz-court','historicCourt'],
      ['iron-gate','historicGate'],['tourism','historicTourism'],['allianz','historicAllianz'],
      ['apollo','historicFountain'],['okh','historicOKH'],['okh-tower','historicTower'],
      ['soldatenhalle','historicMemorial'],['palace','palace'],['south-entry','walkGateway'],
      ['potsdamer','civicPotsdamer'],['sony','civicSony'],['sony-forum','civicSony'],['towers','civicTowers'],['tower-walk','civicTowers'],['promenade','civicPotsdamerWalk'],
      ['platz-plan','civicArcades'],['platz-walk','civicArcades'],
      ['shops','civicShops'],['cafe','civicCafe'],['park-walk','civicParkWalk'],['park-plan','civicParkPlan'],['runder-return','civicPotsdamerBack']]);
    if(views.has(studyView)){
      $('#places').value=views.get(studyView);
      $('#places').dispatchEvent(new Event('change'));
      if(['1942','2026'].includes(query.get('year')))$('[data-year="'+query.get('year')+'"]').click();
      const sun=query.get('sun');
      if(['day','late','night'].includes(sun))$('[data-light='+sun+']').click();
      if(study.proposal.visible && year===2026 && ['museum-walk','foyer','lift','museum-west','lift-west','foyer-west'].includes(studyView))
        walk.preview(studyView==='museum-walk'?'museum':studyView);
      if(['arch-north','arch-south','arch-vault','sued-walk','sued-platform','sued-bridge'].includes(studyView))walk.preview(studyView);
      if(studyView==='tiergarten-walk')walk.preview('tiergartenWalk');
      if(studyView==='spree-walk')walk.preview(studyView);
      if(studyView==='sony-forum')walk.preview('sony');
      if(studyView==='tower-walk')walk.preview('towers');
      if(studyView==='platz-walk' && year===2026)walk.preview(studyView);
    }
    const preview=new URLSearchParams(location.search).get('view');
    const previews=new Map([['dome','civicExterior'],['grove','civicGrove'],['shade','civicShade'],['lawn','civicLawn'],
      ['people','civicVisitors'],['seats','civicSeats']]);
    if(trial && previews.has(preview)){
      $('#places').value=previews.get(preview);
      $('#places').dispatchEvent(new Event('change'));
      if(preview==='dome')$('[data-light=late]').click();
    }
    startupProgress(98,'Rendering Berlin');
    if(initialMap)await initialMap.yieldFrame();
    // Study links and early touch gestures can leave the initial district
    // before the data arrives. Wait for the final camera's visible packs.
    if(regional){
      const pose=new THREE.Matrix4();
      do{
        camera.updateMatrixWorld();
        pose.copy(camera.matrixWorld);
        await Promise.all([city.ready(camera,controls),terrainStream?.ready(camera,controls)]).catch(warn);
        if(initialMap)await initialMap.yieldFrame();
        camera.updateMatrixWorld();
      }while(initialMap && !pose.equals(camera.matrixWorld));
    }
    initialMap?.stop();
    initialMap=null;
    if(initialLayer){
      initialLayer.dispose();
      base.visible=land.visible=true;
    }
    firstFramePending=true;
    dirty=true;
    window.__atlasStats={count,removed,tiles:city.tiles,
      performance:()=>({city:city.detailStats?.(),terrain:terrainStream?.stats(),...precincts.districtStats()})};
  } catch(error){
    if(!initialLayer)initialMap?.stop();
    document.body.classList.remove('loading-details');
    startup.remove();
    $('#status').classList.remove('ready');
    $('#status').textContent='City data unavailable. Reload to retry.';
    console.error(error);
  }
}
function cameraChanged(){
  paving.cancel();
  markMoving();
}
function markMoving(){
  refreshView();
  moving=true;
  clearTimeout(settle);
  if(walkDetailTimer){
    clearTimeout(walkDetailTimer);
    walkDetailTimer=undefined;
  }
  settle=setTimeout(()=>{
    moving=false;
    // Let lighting settle first. A pause between two mouse strokes
    // shouldn't replace the eight nearby tiles with thirty new ones.
    if(!compact && walk.active)walkDetailTimer=setTimeout(()=>{
      walkDetailTimer=undefined;
      refreshView();
    },360);
    refreshView();
  },160);
}
controls.addEventListener('change',cameraChanged);
const paving=pavingTest(()=>{dirty=true},()=>gpu?null:renderer.getContext());
if(trial)for(const id of ['steps','portico','atmosphere'])$('#places option[value='+id+']').remove();
let applyPaving,loadingPaving=false,applyPortico,loadingPortico=false;
let currentTest;
function testStatus(){
  if(!currentTest)return;
  const hall=currentTest!=='paving';
  if(loadingPaving || (hall && loadingPortico))paving.status('Loading stone…');
  else if(!applyPaving || (hall && !applyPortico))paving.status('Stone unavailable. Reopen the test to retry.');
  else paving.status('');
}
async function preparePortico(){
  if(applyPortico || loadingPortico)return;
  loadingPortico=true;
  try{
    applyPortico=precincts.installPortico(await loadPortico());
    dirty=true;
  }catch(error){
    console.warn(error);
  }finally{
    loadingPortico=false;
    testStatus();
  }
}
async function preparePaving(){
  if(applyPaving)return;
  if(loadingPaving)return;
  loadingPaving=true;
  try{
    applyPaving=await loadPaving(trial?null:renderer,[...historic.pavingMaterials,civic.crossingMaterial]);
    dirty=true;
  }catch(error){
    // Keep the procedural stone on all three surfaces if the scan fails.
    console.warn(error);
  }finally{
    loadingPaving=false;
    testStatus();
  }
}
$('#pavingSun').onclick=()=>$('[data-light='+(lightSetting==='late'?'day':'late')+']').click();
let beforeTest;
const walk=firstPerson({
  camera,controls,canvas:renderer.domElement,changed:cameraChanged,resetLens:adjustLens,
  onTest(test){
    const enteringAtmosphere=test==='atmosphere' && currentTest!==test;
    currentTest=test;
    if(test){
      beforeTest??={light:lightSetting,plain:finishes.getAttribute('aria-pressed')!=='true'};
      if(enteringAtmosphere){
        const light=query.get('atmosphere');
        $('[data-light='+(['day','night'].includes(light)?light:'late')+']').click();
      }else if(lightSetting==='flat')$('[data-light=day]').click();
      if(finishes.getAttribute('aria-pressed')!=='true')finishes.click();
    }else if(beforeTest){
      if(beforeTest.plain)finishes.click();
      $('[data-light='+beforeTest.light+']').click();
      beforeTest=null;
    }
    paving.open(test);
    if(test){
      preparePaving();
      if(test!=='paving')preparePortico();
      testStatus();
    }
  },
  settings:()=>({
    babylon:Boolean(trial),webgpu:Boolean(gpu),tamms,
    cityBlocked:(x,z,germania)=>city?.blocked(x,z,germania),
    rows:southPark.rows,
    trees:treeSwitch.getAttribute('aria-pressed')==='true',
    pavilion:study.proposal.visible,germania:mode==='germania',modern:year===2026,night:lightSetting==='night'
  })
});
window.addEventListener('resize',refreshView);
const resolution=motionResolution(compact);
document.addEventListener('visibilitychange',()=>{
  resolution.reset();
  if(!document.hidden)refreshView();
});
// The separate Babylon preview manages its own canvas size.
const nativeRatio=trial && renderer.getPixelRatio();
let slowFrames=0,lastRender=0;
const animatePool=poolMotion(civic.water);
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
reduceMotion.addEventListener('change',refreshView);
const still=matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px)');
// Open dedicated previews on the action, including with reduced motion.
const trafficPreviews=new Map([['avenue-cross',32],['avenue-right',19.35],['avenue-bike',31],['avenue-board',2.7]]);
let trafficNear=false,trafficTime=trafficPreviews.get(query.get('view'))??0,lastTraffic=0;
let nearGrove=false,lastWind=0,lastActivity=0,sceneSeconds=0,lastSceneTime;
const moveWithKeys=keyboardPan(controls);
function completeDistrict(){
  const step=()=>{
    try{
      if(!moving){
        const {done}=pendingDistrict.next();
        refreshView();
        if(done){
          pendingDistrict=null;
          performance.mark('atlas-district-ready');
          return;
        }
      }
      schedule();
    }catch(error){warn(error)}
  };
  function schedule(){
    if(window.requestIdleCallback)window.requestIdleCallback(step,{timeout:600});
    else setTimeout(step,60);
  }
  schedule();
}
renderer.setAnimationLoop(time=>{
  if(progressive && (!city || initialMap))return;
  const walking=walk.frame(time);
  const progress=paving.frame(time);
  if(walk.replay(progress))markMoving();
  if(!walking){moveWithKeys(time);controls.update()}
  const breezeOnly=!dirty;
  if(dirty)lastActivity=time;
  const waves=!trial && lightSetting!=='flat' && !document.hidden && !reduceMotion.matches && !currentTest;
  if(precincts.bannerWind(camera,waves && historic.group.visible && !moving ? time : 0,compact))dirty=true;
  const waterActive=waves && civic.water.visible && civic.group.visible;
  if(!trial && !dirty && waterways.update(camera,time,false,waves))dirty=true;
  if(animatePool(camera,time,waterActive,dirty,compact))dirty=true;
  // Let the GPU sleep after a short breeze when the camera settles.
  if(!gpu && time-lastActivity<12000 && nearGrove && !moving && !still.matches && lightSetting!=='flat' && !document.hidden && time-lastWind>85){
    civic.wind.value=time*.0013;
    lastWind=time;
    dirty=true;
  }
  // Throttle ambient motion independently from the navigation loop.
  // Keep visible pedestrians moving while the viewer stands still.
  const animate=gpu && !reduceMotion.matches && !document.hidden && lightSetting!=='flat' && !currentTest;
  const square=historic.group.visible?historic.group:civic.group;
  const walkers=animate && project.visible && square.visible;
  const people=walkers && square.userData.walkers;
  if(animate && !moving && (people || (walkers && square.userData.flowInView) || time-lastActivity<15000)){
    const range=square.userData.closestWalker;
    const interval=people?(range<35?15:range<75?32:85):time-lastActivity<320?32:nearGrove?90:180;
    if(time-lastWind>=interval){
      lastWind=time;
      dirty=true;
    }
  }
  if(waves && trafficNear && !moving && time-lastTraffic>=(touch.matches?80:42))dirty=true;
  if(!dirty){
    resolution.reset();
    return;
  }
  dirty=false;
  if(animate || waves)sceneSeconds+=Math.min(.2,Math.max(0,time-(lastSceneTime??time))*.001);
  lastSceneTime=time;
  const adaptive=!trial && lightSetting!=='flat' && !currentTest && !document.hidden;
  const {gpu:gpuMs,quality,pressure}=budget.sample(time,adaptive && moving,resolution.scale());
  const measured=resolution.sample(time,adaptive && moving,pressure);
  const scale=currentTest && compact && moving ? .75 : measured;
  if(trial){
    const interval=time-lastRender;
    lastRender=time;
    slowFrames=moving && interval>22 && interval<250?slowFrames+1:0;
    if(touch.matches && slowFrames>=3 && renderer.getPixelRatio()===nativeRatio){
      renderer.setPixelRatio(Math.max(.8,nativeRatio*.68));
    }else if(!moving && renderer.getPixelRatio()!==nativeRatio){
      renderer.setPixelRatio(nativeRatio);
    }
  }
  const distance=controls.getDistance();
  const aerialPerspective=mode==='germania' && lightSetting!=='flat';
  camera.far=19000+distance*1.65;
  // At street level the skyline fades before the far clip. Bound the city
  // pass even when switching from portrait to landscape mid-walk.
  const mobileSkyline=touch.matches && !trial && aerialPerspective;
  if(aerialPerspective)atmosphericDepth(scene.fog,distance,camera.position.y,lightSetting,mobileSkyline);
  else{
    scene.fog.near=7000+distance;
    scene.fog.far=17000+distance*1.65;
  }
  if(mobileSkyline){
    const fade=THREE.MathUtils.smoothstep(distance,140,1800);
    camera.far=THREE.MathUtils.lerp(1450+distance*2,camera.far,fade);
    scene.fog.far=Math.min(scene.fog.far,camera.far-50);
  }
  // Above the skyline, gain depth precision for the centimetres between
  // paving and turf in the high portrait overview.
  const altitude=camera.position.y;
  camera.near=walking ? .3 : Math.max(2,distance/300,(altitude-400)*.12,
    Math.min(altitude*.06,distance*.025));
  if(trial)camera.near=Math.min(camera.near,Math.max(.035,distance*.025));
  camera.updateProjectionMatrix();
  if(refresh)terrainStream?.update(camera,controls);
  if(!trial && !breezeOnly)waterways.update(camera,time,true,waves);
  if(refresh)updatePlaces(camera,mode==='germania' && year===1942,
    mode==='germania' && finishes.getAttribute('aria-pressed')==='true');
  if(refresh && city){
    const travelling=moving || (walking && walkDetailTimer!==undefined);
    city.update(camera,controls,photo,travelling,trees,mode,treeSwitch.getAttribute('aria-pressed')==='true',moving?quality:1);
    refresh=false;
  }
  $('.north').style.transform='rotate('+controls.getAzimuthalAngle()*180/Math.PI+'deg)';
  let basinBreeze=false;
  if(project.visible){
    updateFacades(camera);
    north.trees.visible=treeSwitch.getAttribute('aria-pressed')==='true';
    civic.trees.visible=north.trees.visible;
    basinBreeze=north.update(camera,year===2026,lightSetting,civic.wind.value);
  }
  // Keep city tile requests and local detail selection on the short
  // frustum. The avenue and arch are already resident in the scene.
  if(mobileSkyline && walking){
    const horizon=avenueHorizon(camera.position,controls.target,camera.far);
    if(horizon>camera.far){
      camera.far=horizon;
      scene.fog.far=horizon-50;
      camera.updateProjectionMatrix();
    }
  }
  const centreOnly=touch.matches && centralView(camera);
  for(const part of land.children){
    if(part.userData.centreCount!==undefined)
      part.geometry.setDrawRange(0,centreOnly?part.userData.centreCount:Infinity);
  }
  if(project.visible){
    precincts.updateStation(camera,moving);
    precincts.updateBoulevard(camera,compact);
    precincts.updateOrnaments?.(camera,moving?quality:1);
  }
  if(project.visible && historic.group.visible)updatePatrol(camera,walkers?sceneSeconds:undefined);
  study.light(lightSetting);
  southPark.setLight(lightSetting);
  precincts.setArchLight(lightSetting);
  if(waves && trafficNear)trafficTime+=Math.min(.2,(time-lastTraffic)*.001);
  lastTraffic=time;
  trafficNear=updateStreet(mode==='germania',year===2026,lightSetting,north.trees.visible,camera,trafficTime);
  civic.setLighting(lightSetting);
  nearGrove=project.visible && civic.updateTrees(camera,walkers?sceneSeconds:undefined,lightSetting==='night');
  if(project.visible && civic.group.visible && study.update(camera,civic.wind.value,civic.trees.visible,finishes.getAttribute('aria-pressed')==='true'))nearGrove=true;
  if(basinBreeze)nearGrove=true;
  if(project.visible && southPark.update(camera,north.trees.visible,civic.wind.value))nearGrove=true;
  applyPaving?.(paving.mode,camera.position.y);
  applyPortico?.(paving.porticoMode,lightSetting);
  try{
    const draw=(motion,ratio)=>renderLight(camera,controls.target,lightSetting,occlusion,mode==='germania',breezeOnly,civic.group.visible,paving.rays,
      historic.group.visible && printLook,motion,ratio,quality,animate || waves?sceneSeconds:0,walking);
    // Compile the reduced resolution pipeline behind the loader. The last
    // draw must still use the actual camera state and full idle effects.
    if(mapMode && !gpu && !city && adaptive){
      // Show the partial map without running full post-processing on every
      // batch of city data. Keep the final full-resolution draw below.
      draw(true,resolution.scale());
      motionPrimed=true;
      return;
    }
    if(!progressive && firstFramePending && adaptive && !motionPrimed && (!compact || !moving)){
      draw(true,compact || (gpu && denseDisplay(renderer.domElement)) ? resolution.scale() : .9);
    }
    budget.render(()=>draw(moving,scale),time,adaptive && moving);
  }catch(error){
    if(!gpu)throw error;
    console.error(error);
    location.replace($('#engineBadge').href);
    return;
  }
  meter?.(time,moving,scale,gpuMs);
  paving.afterFrame();
  if(firstFramePending){
    firstFramePending=false;
    startupProgress(100,'Berlin Atlas ready');
    if(progressive)startup.remove();
    document.body.classList.remove('loading-details');
    performance.mark('atlas-ready');
    window.__atlasReady=true;
    if(pendingDistrict)requestAnimationFrame(()=>{
      completeDistrict();
      preparePaving();
      preparePortico();
    });
    if(!progressive)setTimeout(()=>startup.remove(),180);
  }
});
load();
if(!progressive){
  preparePaving();
  if(!trial)preparePortico();
}
const preview=(trial?['paving']:['portico','steps','paving']).find(key=>query.has(key));
if(['reichstag','reichstag-1942'].includes(query.get('view'))){
  if(query.get('view')==='reichstag')$('[data-year="2026"]').click();
  $('[data-light=late]').click();
  walk.preview('reichstag');
}else if(!trial && query.get('view')==='patrol'){
  if(mode!=='germania')setMode('germania');
  $('[data-year="1942"]').click();
  $('[data-light=late]').click();
  walk.preview('patrol');
}else if(!trial && query.get('view')==='plaza-walk'){
  $('[data-year="2026"]').click();
  $('[data-light=late]').click();
  walk.preview('plaza-walk');
}else if(!trial && query.has('history')){
  const look=query.get('history');
  if(look==='late' || look==='print')$('[data-light=late]').click();
  $('#places').value=look==='lantern'?'historicLantern':'historicView';
  $('#places').dispatchEvent(new Event('change'));
}else if(!trial && !gpu && query.has('atmosphere')){
  $('[data-year="2026"]').click();
  walk.preview(query.has('shafts')?'shafts':'atmosphere');
}else if(query.has('pool')){
  $('[data-year="2026"]').click();
  const light=query.get('pool');
  if(['day','late','night'].includes(light))$('[data-light='+light+']').click();
  walk.preview('pool');
}else if(!gpu && preview)walk.preview(preview);
