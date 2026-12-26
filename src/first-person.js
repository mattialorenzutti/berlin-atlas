import {museumLiftDestination,museumLiftAt,advance,eyeHeight,floorAt,starts,walkerCollision} from './walking.js';

const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
export function firstPerson({camera,controls,canvas,settings,changed,resetLens,onTest}){
  const el=id=>document.getElementById(id);
  const enter=el('walkMode'),exit=el('walkExit'),hud=el('walkHud');
  const pad=el('walkPad'),knob=el('walkKnob'),run=el('walkRun'),places=el('walkPlaces');
  const light=el('walkLight'),era=el('walkEra');
  const lift=el('museumLift');
  let pavilion=false;
  let saved,locations,p,blocked,germania,modern,look,stick,previous,fast=false;
  let right=0,forward=0,dirty=false;
  const held=new Set();
  function releaseStick(){
    stick=null;
    right=forward=0;
    knob.style.transform='';
  }
  function stop(){
    releaseStick();
    look=null;held.clear();previous=undefined;
  }
  function jump(i){
    stop();
    p={...locations[i]};
    if(p.pool || p.wideFov)p.lensOrigin??={x:p.x,z:p.z};
    onTest(p.test);
    places.value=String(i);
    dirty=true;
  }
  function configure(keep=false){
    const state=settings();
    germania=state.germania;
    modern=state.modern;
    blocked=walkerCollision(state);
    pavilion=state.pavilion!==false;
    locations=starts(germania,state.modern,pavilion);
    if(!pavilion)locations=locations.filter(s=>!s.pool);
    if(state.webgpu)locations=locations.filter(p=>!p.test);
    if(state.babylon)locations=locations.filter(p=>!['steps','portico','atmosphere'].includes(p.test));
    era.hidden=!germania;
    era.textContent=state.modern?'2026':'1942';
    light.setAttribute('aria-pressed',String(state.night));
    if(keep && !blocked(p.x,p.z))locations.unshift({...p,label:'Here'});
    places.replaceChildren(...locations.map(({label},i)=>new Option(label,i)));
    const prompt=new Option('Walk from…','');
    prompt.disabled=true;
    places.prepend(prompt);
    jump(0);
  }
  function enterWalk(){
    if(saved)return;
    saved={position:camera.position.clone(),target:controls.target.clone(),fov:camera.fov};
    // Consume any remaining orbital inertia before handing the camera over.
    const damping=controls.enableDamping;
    controls.enableDamping=false;
    controls.update();
    controls.enableDamping=damping;
    controls.enabled=false;
    document.body.classList.add('walking');
    hud.hidden=false;
    el('controlsToggle').setAttribute('aria-expanded','false');
    camera.zoom=1;
    fast=false;run.setAttribute('aria-pressed','false');
    const dir=saved.target.clone().sub(saved.position);
    p={x:saved.position.x,z:saved.position.z,yaw:Math.atan2(dir.x,-dir.z),pitch:.06};
    configure(saved.position.y<9);
    exit.focus({preventScroll:true});
  }
  enter.onclick=enterWalk;
  // A short transfer between the two lift doors. Walkers arrive facing out.
  lift.onclick=()=>{
    if(!saved||!germania||!modern||!pavilion)return;
    const destination=museumLiftDestination(p.x,p.z);
    if(!destination)return;
    stop();
    p=destination;
    places.value='';
    dirty=true;
  };
  function preview(test){
    enterWalk();
    const index=locations.findIndex(location=>test==='pool'?location.pool:location.test===test || location.view===test);
    if(index>=0)jump(index);
  }
  function leave(){
    if(!saved)return;
    stop();
    document.body.classList.remove('walking');
    hud.hidden=true;
    camera.fov=saved.fov;
    camera.position.copy(saved.position);
    controls.target.copy(saved.target);
    saved=null;
    onTest();
    controls.enabled=true;
    resetLens();
    controls.update();
    changed();
    enter.focus({preventScroll:true});
  }
  exit.onclick=leave;
  places.onchange=()=>jump(Number(places.value));
  era.onclick=()=>{
    document.querySelector(settings().modern?'[data-year="1942"]':'[data-year="2026"]').click();
    configure(true);
  };
  light.onclick=()=>{
    const night=!settings().night;
    document.querySelector(night?'[data-light=night]':'[data-light=day]').click();
    light.setAttribute('aria-pressed',String(night));
  };
  run.onclick=()=>{fast=!fast;run.setAttribute('aria-pressed',String(fast))};
  function steer(e){
    const dx=e.clientX-stick.x,dy=e.clientY-stick.y;
    const length=Math.hypot(dx,dy),radius=stick.radius;
    const k=Math.min(1,radius/(length||1));
    knob.style.transform='translate('+dx*k+'px,'+dy*k+'px)';
    const speed=Math.max(0,Math.min(1,(length/radius-.1)/.9))/(length||1);
    right=dx*speed;forward=-dy*speed;
  }
  pad.onpointerdown=e=>{
    if(stick || e.button!==0)return;
    e.preventDefault();
    const r=pad.getBoundingClientRect();
    stick={id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2,radius:r.width*.34};
    pad.setPointerCapture(e.pointerId);
    steer(e);
  };
  pad.onpointermove=e=>{if(e.pointerId===stick?.id)steer(e)};
  canvas.addEventListener('pointerdown',e=>{
    if(!saved || look || e.button!==0)return;
    e.preventDefault();
    look={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==look?.id)return;
    const gain=2.55/Math.max(310,Math.min(canvas.clientWidth,canvas.clientHeight));
    p.yaw+=(e.clientX-look.x)*gain;
    p.pitch=Math.max(-1.23,Math.min(1.43,p.pitch-(e.clientY-look.y)*gain));
    look.x=e.clientX;look.y=e.clientY;
    dirty=true;
  });
  for(const event of ['pointercancel','pointerup','lostpointercapture']){
    pad.addEventListener(event,e=>{if(e.pointerId===stick?.id)releaseStick()});
    canvas.addEventListener(event,e=>{if(e.pointerId===look?.id)look=null});
  }
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  window.addEventListener('resize',()=>{if(saved){stop();dirty=true}});
  window.addEventListener('keydown',e=>{
    if(!saved || document.querySelector('dialog[open]') || e.ctrlKey || e.altKey || e.metaKey)return;
    if(e.key==='Escape')return leave();
    if(!keys.has(e.code) || e.target===places)return;
    e.preventDefault();held.add(e.code);
  });
  window.addEventListener('keyup',e=>held.delete(e.code));
  const key=(a,b)=>Number(held.has(a)||held.has(b));
  // The trial owns only the lens pose. Never move the walker or change the
  // pool's wide-angle lens, and restore the pose even if the run is stopped.
  let replaying=false;
  function aim({x,z,yaw,pitch}){
    camera.position.set(x,floorAt(x,z,germania,modern,pavilion)+eyeHeight,z);
    camera.rotation.set(pitch,-yaw,0,'YXZ');
    camera.getWorldDirection(controls.target).multiplyScalar(30).add(camera.position);
  }
  function replay(progress){
    if(!saved || progress===undefined){
      if(!replaying)return false;
      replaying=false;
      if(saved)aim(p);
      return Boolean(saved);
    }
    replaying=true;
    aim(motionPose(p,progress,blocked,germania,modern));
    return true;
  }
  function frame(time){
    if(!saved)return false;
    const dt=(time-(previous??time))/1000;
    previous=time;
    const dx=right+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft');
    const dz=forward+key('KeyW','ArrowUp')-key('KeyS','ArrowDown');
    if(advance(p,dx,dz,dt,fast||key('ShiftLeft','ShiftRight'),blocked,germania,modern,pavilion))dirty=true;
    if(dirty){
      const side=germania && modern && pavilion && museumLiftAt(p.x,p.z);
      lift.hidden=!side;
      if(side)lift.textContent=side==='surface'?'↓ Lift · Museum':'↑ Lift · Piazza';
      const start=locations[places.value];
      if(start && Math.hypot(start.x-p.x,start.z-p.z)>2)places.value='';
      // Frame the pool reflection or the Forum canopy at its viewpoint.
      // Ease back to the walking lens as the visitor leaves the viewpoint.
      camera.fov=camera.aspect<1?79:66;
      if(p.lensOrigin){
        const travel=Math.hypot(p.x-p.lensOrigin.x,p.z-p.lensOrigin.z);
        const wide=Math.max(0,1-travel/7);
        const lens=p.view==='historicView' && camera.aspect<1 ? 82 : p.wideFov??115;
        camera.fov+=(lens-camera.fov)*wide*wide*(3-2*wide);
        if(!wide)delete p.lensOrigin;
      }
      camera.zoom=1;
      replaying=false;
      aim(p);
      changed();
      dirty=false;
    }
    return true;
  }
  return {frame,preview,replay};
}

// A 3.2 m lateral pass and return, with a slow pan through the light.
// Step from the same origin each frame so collisions and the measured
// camera poses are independent of the frame rate.
export function motionPose(origin,progress,blocked,germania,modern){
  const pose={x:origin.x,z:origin.z,yaw:origin.yaw,pitch:origin.pitch};
  if(progress<=0 || progress>=1)return pose;
  const angle=2*Math.PI*progress;
  const amount=.5-.5*Math.cos(angle);
  for(let i=0;i<10;i++)advance(pose,1,0,amount*.1,false,blocked,germania,modern);
  pose.yaw+=.24*Math.sin(angle);
  pose.pitch=Math.min(1.43,pose.pitch+.08*amount);
  return pose;
}
