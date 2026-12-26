import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {palace,studies} from './prachtallee-studies.js';

const el=s=>document.querySelector(s);
const canvas=el('canvas'), scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2400);
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
const sun=new T.DirectionalLight(0xfff3dc,2.6);
sun.position.set(-140,190,130);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-210,right:210,top:210,bottom:-210,near:1,far:600});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.mapSize.set(2048,2048);
sun.shadow.normalBias=.12;
const floor=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshStandardMaterial({color:0xc3c1b9}));
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
scene.background=new T.Color(0xd5dfe4);
scene.add(floor,sun,new T.HemisphereLight(0xf5f9ff,0xffecd8,1.78));
const orbit=new OrbitControls(camera,canvas);
orbit.maxPolarAngle=Math.PI/2;orbit.minZoom=.32;orbit.maxZoom=12;
const draw=()=>renderer.render(scene,camera);
orbit.addEventListener('change',draw);
const select=el('select');
let study,model,preset;
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const width=Math.max(study.width*1.16,(preset===2?185:study.top+60)*w/h);
  renderer.setSize(w,h,false);
  Object.assign(camera,{left:-width/2,right:width/2,top:width*h/w/2,bottom:-width*h/w/2});
  camera.updateProjectionMatrix();draw();
}
function setView(i){
  preset=i;
  orbit.target.set(0,i===2?0:study.top*.45,i===2?-64:i===1?-36:0);
  camera.position.copy(orbit.target).add(new T.Vector3(...[[0,0,400],[-185,114,340],[0,400,.001],[100,106,-390]][i]));
  camera.zoom=1;orbit.update();resize();
  el('#presets').querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
}
function showSource(){
  const [key,,record]=study.photos[select.selectedIndex];
  if(import.meta.env.DEV){
    el('#open').href=el('#full').href=el('img').src='/raw/boulevard/10-bldam/BLDAM-'+key+'.jpg';
  }else{
    el('#open').hidden=true;
    el('#full').href='https://ns.gis-bldam-brandenburg.de/fotodb/view?docId=fto'+record+'.xml';
  }
  el('#source').textContent='BLDAM · Messbildarchiv · '+key.split('_').slice(1).join('.').replace('-',' ');
}
function change(){
  const id=Object.hasOwn(studies,location.hash.slice(1))?location.hash.slice(1):'aeg';
  if(model){
    scene.remove(model);
    model.children.forEach(m=>{m.geometry.dispose();m.material.dispose();m.dispose()});
  }
  study=studies[id];model=palace(id);scene.add(model);
  el('h1').textContent=study.name;el('#author').textContent=study.author;
  el('#details').textContent=study.evidence;el('#limit').textContent=study.limit;
  select.replaceChildren(...study.photos.map(([key,label])=>new Option(label,key)));
  el('#models').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.value===id));
  showSource();setView(0);
}
for(const [id,s] of Object.entries(studies)){
  const b=document.createElement('button');b.value=id;b.textContent=s.name;
  b.onclick=()=>location.hash=id;el('#models').append(b);
}
select.onchange=showSource;
el('#presets').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>setView(i));
window.onhashchange=change;change();
new ResizeObserver(resize).observe(canvas);
