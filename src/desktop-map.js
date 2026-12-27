import {MathUtils,Vector3} from 'three';

const maxTilt=MathUtils.degToRad(63);
const topTilt=.0001;

// Offset from the map centre to a pixel on the target's horizontal plane.
// For low architectural views use a virtual map plane at a safer angle.
// Otherwise a pixel near the horizon can send the camera kilometres away.
function mapOffset(camera,point,rect,distance,bearing,polar){
  const tilt=polar<=maxTilt ? polar : maxTilt-(polar-maxTilt)*.85;
  const scale=Math.tan(camera.getEffectiveFOV()*Math.PI/360);
  const x=(2*(point.x-rect.left)/rect.width-1)*scale*camera.aspect;
  const y=(1-2*(point.y-rect.top)/rect.height)*scale;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const d=distance/Math.max(.08,c-s*y);
  const cos=Math.cos(bearing),sin=Math.sin(bearing);
  return new Vector3(c*x*cos-y*sin,0,-c*x*sin-y*cos).multiplyScalar(d);
}

export function changeMap(camera,controls,rect,from,to,{zoom=1,turn=0,tilt=0}={}){
  if(!rect.width || !rect.height)return;
  const oldTilt=controls.getPolarAngle(),angle=controls.getAzimuthalAngle();
  const distance=controls.getDistance();
  const anchor=mapOffset(camera,from,rect,distance,angle,oldTilt);
  const radius=MathUtils.clamp(distance*zoom,controls.minDistance,controls.maxDistance);
  const polar=MathUtils.clamp(oldTilt+tilt,Math.min(oldTilt,topTilt),Math.max(oldTilt,maxTilt));
  const theta=angle+turn;
  const shift=anchor.sub(mapOffset(camera,to,rect,radius,theta,polar));
  controls.target.add(shift);
  camera.position.setFromSphericalCoords(radius,polar,theta).add(controls.target);
  controls.update();
}

export function wheelScale(event,height){
  const unit=event.deltaMode===1?16:event.deltaMode===2?height:1;
  // Browser pinch gestures arrive as small Ctrl+wheel deltas in pixels.
  const rate=event.ctrlKey && event.deltaMode===0 ? .01 : .0028;
  return MathUtils.clamp(event.deltaY*unit*rate,-.7,.7);
}

export function desktopMap(canvas,camera,controls){
  controls.enableDamping=false;
  controls.screenSpacePanning=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let drag,frame,transition,pending=0,focus,last;
  const pixel=e=>({x:e.clientX,y:e.clientY});
  function cancel(){
    if(frame)cancelAnimationFrame(frame);
    if(transition)cancelAnimationFrame(transition);
    transition=null;
    frame=null;
    pending=0;
    const id=drag?.id;
    drag=null;
    if(id!==undefined && canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  }
  function step(time){
    frame=null;
    if(!controls.enabled)return cancel();
    const dt=MathUtils.clamp(time-last,1,64);
    last=time;
    const part=reduced.matches || Math.abs(pending)<.001 ? pending : pending*(1-Math.exp(-dt/53));
    pending-=part;
    changeMap(camera,controls,canvas.getBoundingClientRect(),focus,focus,{zoom:Math.exp(part)});
    if(pending)frame=requestAnimationFrame(step);
  }
  function zoom(amount,point){
    if(!controls.enabled || drag)return;
    if(transition)cancel();
    const rect=canvas.getBoundingClientRect();
    focus=point??{x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    if(pending*amount<0)pending=0;
    pending=MathUtils.clamp(pending+amount,-2,2);
    if(!frame){
      last=performance.now()-16;
      frame=requestAnimationFrame(step);
    }
  }
  // Capture mouse gestures before OrbitControls. Native touch and Walk own
  // their own input streams and never share the mouse gesture state.
  canvas.addEventListener('pointerdown',e=>{
    if(!controls.enabled || e.pointerType==='touch' || e.button>2)return;
    e.stopImmediatePropagation();
    e.preventDefault();
    cancel();
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,point:pixel(e),origin:pixel(e),orbit:e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey};
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!controls.enabled)return cancel();
    const rect=canvas.getBoundingClientRect(),next=pixel(e);
    if(drag.orbit){
      const gain=Math.PI/Math.max(360,rect.height);
      changeMap(camera,controls,rect,drag.origin,drag.origin,{
        turn:(drag.point.x-next.x)*gain,tilt:(drag.point.y-next.y)*gain*.53
      });
    }else changeMap(camera,controls,rect,drag.point,next);
    drag.point=next;
  },true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    canvas.addEventListener(event,e=>{if(e.pointerId===drag?.id)cancel()},true);
  canvas.addEventListener('wheel',e=>{
    if(!controls.enabled)return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(e.deltaY)zoom(wheelScale(e,canvas.clientHeight),pixel(e));
  },{capture:true,passive:false});
  canvas.addEventListener('dblclick',e=>{
    if(e.button===0 && !e.ctrlKey && !e.metaKey)zoom(Math.log(e.shiftKey?2:.5),pixel(e));
  });
  window.addEventListener('blur',cancel);
  window.addEventListener('resize',cancel);
  document.addEventListener('pointerdown',e=>{if(e.target!==canvas)cancel()},true);
  let lastTilt=Math.PI/3.5;
  function orient(north){
    if(!controls.enabled)return;
    cancel();
    const angle=controls.getPolarAngle();
    if(!north && angle>=.01)lastTilt=angle;
    const tilt=north?angle:angle<.01?lastTilt:topTilt;
    const theta=controls.getAzimuthalAngle(),radius=controls.getDistance();
    const start=performance.now();
    function animate(time){
      if(!controls.enabled)return cancel();
      const t=reduced.matches?1:MathUtils.smoothstep(time-start,0,260);
      const pitch=MathUtils.lerp(angle,tilt,t);
      camera.position.setFromSphericalCoords(radius,pitch,north?theta*(1-t):theta).add(controls.target);
      controls.update();
      transition=t<1?requestAnimationFrame(animate):null;
    }
    animate(start);
  }
  return {cancel,zoom,orient};
}
