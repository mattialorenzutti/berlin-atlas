// Prioritize tiles near the eye and the point of interest, including tiles
// that straddle their boundary. Distant massing remains on the overview.
export function mobileDetailTiles(tiles,frustum,eye,target,distance,moving,quality=1){
  if(distance>=10000)return [];
  const close=distance<1800, district=distance<4500;
  const motionLimit=quality<.35?1:quality<.7?2:3;
  const limit=moving?Math.min(motionLimit,close?3:district?2:1):(close?9:district?6:3);
  const range=close?2400:district?4500:8500;
  return tiles.flatMap(tile=>{
    if(!frustum.intersectsBox(tile.box))return [];
    const fromEye=tile.box.distanceToPoint(eye);
    const fromTarget=tile.box.distanceToPoint(target);
    if(Math.min(fromEye,fromTarget)>range)return [];
    return [{tile,priority:.65*fromEye+fromTarget}];
  }).sort((a,b)=>a.priority-b.priority).slice(0,limit).map(entry=>entry.tile);
}

// Keep a small recency-ordered cache across camera turns. A pending tile
// never reaches geometry construction once its fetch is no longer useful.
export function cityDetailPool(load,redraw,warn,{
  concurrency=2,cacheTiles=4,cacheBytes=16*1024*1024
}={}){
  const ready=new Map(),pending=new Map(),failed=new Set();
  let wanted=new Set(), residentBytes=0;
  function trim(){
    let idle=ready.size;
    for(const item of wanted)if(ready.has(item))idle--;
    for(const [item,{bytes,release}] of ready){
      if(idle<=cacheTiles && residentBytes<=cacheBytes)break;
      if(wanted.has(item))continue;
      ready.delete(item);
      residentBytes-=bytes;
      idle--;
      release();
    }
  }
  function pump(){
    for(const item of wanted){
      if(pending.size>=concurrency)break;
      if(ready.has(item)||pending.has(item)||failed.has(item))continue;
      const controller=new AbortController();
      pending.set(item,controller);
      load(item,controller.signal).then(entry=>{
        if(controller.signal.aborted || !wanted.has(item)){
          entry.release();
          return;
        }
        ready.set(item,entry);
        residentBytes+=entry.bytes;
        trim();
        redraw();
      }).catch(error=>{
        if(controller.signal.aborted)return;
        failed.add(item);
        warn(error);
      }).finally(()=>{
        pending.delete(item);
        pump();
      });
    }
  }
  function update(items){
    wanted=new Set(items);
    for(const [item,controller] of pending){
      if(!wanted.has(item))controller.abort();
    }
    for(const item of failed)if(!wanted.has(item))failed.delete(item);
    for(const item of wanted){
      const entry=ready.get(item);
      if(!entry)continue;
      ready.delete(item);
      ready.set(item,entry);
    }
    trim();
    pump();
  }
  function stats(){
    let visible=0;
    for(const item of wanted)if(ready.has(item))visible++;
    return {requested:wanted.size,pending:pending.size,visible,cached:ready.size-visible,residentBytes};
  }
  return {update,stats};
}
