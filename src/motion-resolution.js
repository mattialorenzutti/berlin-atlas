// Above QHD, keep the same lighting pass on both sides of a 90–100%
// resolution change. Warm the pass at its actual starting resolution.
export function denseDisplay({width,height}){
  return width*height>2560*1440;
}

// Fractions of the bounded drawing buffer, independent of devicePixelRatio.
// Keep the last successful level across gestures, never the idle time.
export function motionResolution(compact){
  const levels=[.6,.675,.75,.825,.9,1];
  const budget=1000/60;
  let level=compact?2:levels.length-1;
  let last,frames=0,late=0,stable=0,required=60;
  function reset(){
    last=undefined;
    frames=late=stable=0;
  }
  function sample(time,moving,gpuMs){
    if(!moving){
      reset();
      return 1;
    }
    const elapsed=time-last;
    last=time;
    if(!(elapsed>0) || elapsed>250){
      frames=late=stable=0;
      return levels[level];
    }
    // Tolerate vsync jitter and isolated shader/GC stalls. Downshift
    // quickly on sustained misses, probe upward only after stable pacing.
    if(elapsed>budget+1.5 || gpuMs>budget+1)late++;
    if(++frames===12){
      if(late>=3 && level>0){
        level--;
        required=120;
        stable=0;
      }else if(late<=1 && !(gpuMs>15)){
        stable+=frames;
        if(stable>=required && level<levels.length-1){
          level++;
          stable=0;
          required=60;
        }
      }else stable=0;
      frames=late=0;
    }
    return levels[level];
  }
  return {sample,reset,scale:()=>levels[level]};
}
