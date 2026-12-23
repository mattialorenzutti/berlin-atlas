// Opt-in test of the same camera orbit in the active browser.
export async function benchmark(camera,controls,renderer){
  const frame=()=>new Promise(requestAnimationFrame);
  const start=camera.position.clone(), center=controls.target.clone();
  const axis=center.clone().set(0,1,0);
  const results=[];
  for(let i=0;i<=70;i++){
    camera.position.copy(start).sub(center).applyAxisAngle(axis,i*.004).add(center);
    controls.update();
    results.push(await frame());
  }
  const ms=results.slice(11).map((t,i)=>t-results[10+i]).sort((a,b)=>a-b);
  const out=document.createElement('output');
  out.style.cssText='position:fixed;bottom:48px;left:4px;background:black;color:white;z-index:10;padding:6px;font-size:13px';
  out.textContent=Math.round(60000/(results[70]-results[10]))+' FPS / p95 '+Math.round(ms[56])+' ms / '+renderer.info.render.triangles+' triangles / '+renderer.info.render.calls+' calls';
  document.body.append(out);
  camera.position.copy(start);
  controls.update();
}
