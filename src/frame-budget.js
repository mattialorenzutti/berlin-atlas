// Sample one submission every twelve moving frames. Never wait on a readback.
export function frameBudget(timer){
  let pending=false,frames=0,ms,last=-Infinity,quality=1,high=0;
  function render(draw,time,moving){
    if(!moving || !timer || pending || frames++%12)return draw();
    try{timer.begin()}catch{timer=null;return draw()}
    try{return draw()}finally{
      pending=true;
      try{
        timer.end().then(result=>{
          if(result?.delta>0 && Number.isFinite(result.delta)){
            high=result.delta>17.67?(time-last<750?high+1:1):0;
            ms=time-last>750?result.delta:ms*.65+result.delta*.35;
            last=time;
          }
        }).catch(()=>{timer=null}).finally(()=>{pending=false});
      }catch{timer=null;pending=false}
    }
  }
  function sample(time,moving,scale){
    const gpu=time-last<750?ms:undefined;
    const target=!moving?1:gpu>16.67 || scale<.75 ? 0 :
      gpu>15 || scale<.9 ? .45 : gpu>12 ? .75 : 1;
    quality+=Math.max(-.12,Math.min(.04,target-quality));
    // A slow compilation or a lone readback must not trigger repeated drops.
    const pressure=high>=2?gpu:Math.min(gpu??0,16);
    return {gpu,quality,pressure};
  }
  return {render,sample};
}
