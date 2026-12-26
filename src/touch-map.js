import {MathUtils,Plane,Raycaster,Vector2,Vector3} from 'three';

// Equal components give the three world axes the same scale at the centre.
// Keep the perspective camera for depth reconstruction in the lighting passes.
export function mapPosition([x,y,z],distance){
  const offset=distance/Math.sqrt(3);
  return [x+offset,y+offset,z+offset];
}

// Intersect before and after the gesture with the same horizontal plane.
// This also works for the explicit top-down and whole-city presets.
export function mapGesture(camera,controls){
  const ray=new Raycaster(),plane=new Plane(new Vector3(0,1,0));
  const anchor=new Vector3(),point=new Vector3(),offset=new Vector3(),ndc=new Vector2();
  function project({x,y},rect,out){
    camera.updateMatrixWorld();
    ndc.set(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height);
    ray.setFromCamera(ndc,camera);
    return ray.ray.intersectPlane(plane,out);
  }
  return (from,to,rect)=>{
    if(!rect.width||!rect.height)return;
    const target=controls.target;
    plane.constant=-target.y;
    if(!project(from,rect,anchor))return;
    const distance=offset.subVectors(camera.position,target).length();
    const scale=from.span/to.span;
    const radius=MathUtils.clamp(distance*scale,controls.minDistance,controls.maxDistance);
    camera.position.copy(target).add(offset.setLength(radius));
    if(project(to,rect,point)){
      anchor.sub(point).setY(0);
      target.add(anchor);
      camera.position.add(anchor);
    }
    controls.update();
  };
}

export function touchMap(canvas,camera,controls){
  controls.enableRotate=false;
  controls.screenSpacePanning=false;
  controls.enableDamping=false;
  controls.mouseButtons.LEFT=controls.mouseButtons.RIGHT;
  const apply=mapGesture(camera,controls);
  const fingers=new Map();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let tap,lastTap,rect,previous,frame,vx=0,vy=0;
  function stop(){
    cancelAnimationFrame(frame);
    vx=vy=0;
    previous=null;
  }
  // A short coast only after a one-finger flick. Capping the integral
  // prevents delayed frames from throwing the map across the screen.
  function coast(time){
    if(!controls.enabled||reduced.matches||time-previous>180)return;
    const dt=MathUtils.clamp(time-previous,0,45);
    previous=time;
    const decay=Math.exp(-dt/135);
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    apply({x,y,span:1},{x:x+vx*135*(1-decay),y:y+vy*135*(1-decay),span:1},rect);
    vx*=decay;
    vy*=decay;
    if(Math.hypot(vx,vy)>.045)frame=requestAnimationFrame(coast);
  }
  function centre(){
    const [a,b]=fingers.values();
    if(!b)return {...a,span:1};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(12,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function cancel(){
    stop();
    fingers.clear();
    tap=lastTap=null;
  }
  function handle(event){
    if(!controls.enabled || event.pointerType==='mouse')return;
    const {pointerId:id,type,clientX:x,clientY:y,timeStamp:time}=event;
    // Own touch only in map mode. The street camera handles its own pointer events.
    if(type!=='pointerdown'&&!fingers.has(id))return;
    event.stopImmediatePropagation();
    if(type==='pointerdown'){
      stop();
      rect=canvas.getBoundingClientRect();
      canvas.setPointerCapture(id);
      if(!fingers.size)previous=time;
      fingers.set(id,{x,y});
      tap=fingers.size===1?{x,y,time}:null;
      if(!tap)lastTap=null;
    }else if(type==='pointermove'){
      if(tap&&Math.hypot(x-tap.x,y-tap.y)>7)tap=lastTap=null;
      const before=centre();
      fingers.set(id,{x,y});
      if(fingers.size<=2)apply(before,centre(),rect);
      if(previous!==null && time>previous){
        const dt=Math.max(8,time-previous);
        vx=MathUtils.clamp(.35*vx+.65*(x-before.x)/dt,-1.8,1.8);
        vy=MathUtils.clamp(.35*vy+.65*(y-before.y)/dt,-1.8,1.8);
        previous=time;
      }
    }else{
      fingers.delete(id);
      if(type==='pointerup'&&!tap&&previous!==null&&time-previous<65&&Math.hypot(vx,vy)>.3){
        previous=performance.now();
        frame=requestAnimationFrame(coast);
      }
      if(type==='pointerup'&&tap&&time-tap.time<260){
        if(lastTap&&time-lastTap.time<325&&Math.hypot(x-lastTap.x,y-lastTap.y)<28){
          apply({x,y,span:1},{x,y,span:2},rect);
          lastTap=null;
        }else lastTap={x,y,time};
      }
      tap=null;
    }
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(type,handle,true);
  document.addEventListener('pointerdown',event=>{
    if(event.target!==canvas)cancel();
  },true);
  window.addEventListener('blur',cancel);
  window.addEventListener('resize',cancel);
  return cancel;
}
