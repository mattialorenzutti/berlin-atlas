const granite={base:'Base',pbr:'PBR',parallax:'Parallax'};
const portico={base:'Base',stone:'Travertine',bounce:'+ Light'};
const atmosphere={bloom:'Rays off',rays:'Rays on'};
const hints={bounce:'Travertine with indirect light',
  bloom:'Atmospheric sky and bloom',rays:'Atmospheric sky, bloom and volumetric light'};
const stationary={warmup:8,intervals:40};
export const motion={warmup:24,intervals:120};
// Count only frames requested by the trial. A static atlas normally stops
// drawing, so simply counting animation callbacks would measure the display.
// Rotate the starting finish across repeated runs so any boost after an
// idle frame is shared. Keep the reported rates in the original UI order.
export function trial(modes=Object.keys(granite),first=0,profile=stationary){
  const {warmup,intervals}=profile;
  let index=0,frames=0,start,last;
  const rates=[],p95=[],samples=[];
  return time=>{
    if(frames===warmup)start=time;
    if(profile===motion && frames>warmup)samples.push(time-last);
    last=time;
    if(frames===warmup+intervals){
      const slot=(index+first)%modes.length;
      rates[slot]=1000*intervals/(time-start);
      if(samples.length){
        samples.sort((a,b)=>a-b);
        p95[slot]=samples[Math.ceil(.95*intervals)-1];
        samples.length=0;
      }
      index++;
      frames=0;
    }
    const mode=index<modes.length?modes[(index+first)%modes.length]:undefined;
    const progress=frames++/(warmup+intervals-1);
    return profile===motion?{mode,rates,progress,p95}:{mode,rates};
  };
}

// Sample one frame in four, skipping warm-up. Read only finished queries
// at the end of a run so the benchmark never waits for the GPU.
export function gpuTimer(gl,{warmup,intervals}=stationary){
  const ext=gl?.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext)return;
  const samples=[];
  let current=false,frame=0;
  function begin(mode){
    const index=frame++%(warmup+intervals);
    if(index<warmup || (index-warmup)%4)return;
    const query=gl.createQuery();
    if(!query)return;
    samples.push({mode,query});
    gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    current=true;
  }
  function end(){
    if(current)gl.endQuery(ext.TIME_ELAPSED_EXT);
    current=false;
  }
  function dispose(){
    end();
    for(const {query} of samples)gl.deleteQuery(query);
    samples.length=0;
  }
  function read(modes){
    const values=modes.map(()=>[]);
    for(const {query,mode} of samples){
      if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))continue;
      const ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
      if(ms>0)values[modes.indexOf(mode)].push(ms);
    }
    if(gl.getParameter(ext.GPU_DISJOINT_EXT) || values.some(row=>row.length<5))return;
    return values.map(row=>{
      row.sort((a,b)=>a-b);
      return (row[Math.floor(row.length/2)]+row[Math.floor((row.length-1)/2)])/2;
    });
  }
  return {begin,end,read,dispose};
}

export function pavingTest(redraw,context){
  const panel=document.querySelector('#pavingTest');
  const buttons=[...panel.querySelectorAll('[data-paving]')];
  const measure=panel.querySelector('#measurePaving'),output=panel.querySelector('output');
  const move=panel.querySelector('#motionTest');
  let timer,run,active,selected,options,first=0;
  function show(mode){
    active=mode;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.paving===mode));
    redraw();
  }
  function stop(message=''){
    timer?.dispose();
    timer=null;
    run=null;
    measure.textContent='Test FPS';
    move.textContent='Motion';
    output.textContent=message;
    show(selected);
  }
  for(const button of buttons)button.onclick=()=>{
    selected=button.dataset.paving;
    stop();
  };
  function start(profile){
    if(run)return stop();
    const travel=profile===motion;
    if(options===atmosphere)timer=gpuTimer(context?.(),profile);
    run=trial(Object.keys(options),first,profile);
    first=(first+1)%Object.keys(options).length;
    (travel?move:measure).textContent='Stop';
    output.textContent=travel?'Replaying the same walk twice…':'Measuring · Hold still';
  }
  measure.onclick=()=>start(stationary);
  move.onclick=()=>start(motion);
  function cancel(){
    if(run)stop('View changed. Run the test again.');
  }
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',cancel);

  function open(test){
    panel.hidden=!test;
    first=0;
    if(!test){
      if(run)stop();
      options=null;
      redraw();
      return;
    }
    const next=test==='paving'?granite:test==='atmosphere'?atmosphere:portico;
    const entries=Object.entries(next);
    if(next!==options)selected=entries.at(-1)[0];
    options=next;
    move.hidden=options!==atmosphere;
    panel.dataset.test=test;
    panel.setAttribute('aria-label',next===granite?'Paving test':next===portico?'Portico test':'Atmosphere test');
    panel.querySelector('[role=group]').setAttribute('aria-label',next===granite?'Granite finish':
      next===portico?'Travertine and indirect light':'Volumetric light comparison');
    buttons.forEach((button,i)=>button.hidden=i>=entries.length);
    entries.forEach(([mode,label],i)=>{
      buttons[i].dataset.paving=mode;
      buttons[i].textContent=label;
      buttons[i].title=hints[mode]??label;
    });
    stop();
  }
  function status(message){
    for(const button of [...buttons,measure,move])button.disabled=Boolean(message);
    output.textContent=message;
  }
  function frame(time){
    if(!run)return;
    const {mode,rates,progress,p95}=run(time);
    if(!mode){
      const gpu=timer?.read(Object.keys(options));
      const labels=Object.values(options);
      if(options!==atmosphere){
        stop(labels.map((label,i)=>label+' '+rates[i].toFixed(1)).join(' · ')+' FPS');
        return;
      }
      stop();
      const cells=[p95?'Motion':'Still',...labels,'FPS',...rates.map(f=>f.toFixed(1))];
      if(p95)cells.push('P95 ms',...p95.map(ms=>ms.toFixed(1)));
      if(gpu)cells.push('GPU ms',...gpu.map(ms=>ms.toFixed(2)));
      for(const text of cells){
        const cell=document.createElement('span');
        cell.textContent=text;
        output.append(cell);
      }
      return;
    }
    timer?.begin(mode);
    if(mode!==active)show(mode);
    else redraw();
    return progress;
  }
  return {open,frame,afterFrame(){timer?.end()},cancel,status,get mode(){return !panel.hidden && options===granite ? active : 'parallax'},
    get rays(){return panel.hidden || options!==atmosphere || active==='rays'},
    get porticoMode(){return !panel.hidden && options===portico ? active : 'bounce'}};
}
