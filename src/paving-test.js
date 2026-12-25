const granite={base:'Base',pbr:'PBR',parallax:'Parallax'};
const portico={base:'Base',stone:'Travertine',bounce:'+ Light'};
const warmup=8,intervals=40;
// Count only frames requested by the trial. A static atlas normally stops
// drawing, so simply counting animation callbacks would measure the display.
// Rotate the starting finish across repeated runs so any boost after an
// idle frame is shared. Keep the reported rates in the original UI order.
export function trial(modes=Object.keys(granite),first=0){
  let index=0,frames=0,start;
  const rates=[];
  return time=>{
    if(frames===warmup)start=time;
    if(frames===warmup+intervals){
      rates[(index+first)%modes.length]=1000*intervals/(time-start);
      index++;
      frames=0;
    }
    frames++;
    return {mode:index<modes.length?modes[(index+first)%modes.length]:undefined,rates};
  };
}

export function pavingTest(redraw){
  const panel=document.querySelector('#pavingTest');
  const buttons=[...panel.querySelectorAll('[data-paving]')];
  const measure=panel.querySelector('#measurePaving'),output=panel.querySelector('output');
  let run,active,selected,options,first=0;
  function show(mode){
    active=mode;
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.paving===mode));
    redraw();
  }
  function stop(message=''){
    run=null;
    measure.textContent='Test FPS';
    output.textContent=message;
    show(selected);
  }
  for(const button of buttons)button.onclick=()=>{
    selected=button.dataset.paving;
    stop();
  };
  measure.onclick=()=>{
    if(run)return stop();
    run=trial(Object.keys(options),first);
    first=(first+1)%buttons.length;
    measure.textContent='Stop';
    output.textContent='Measuring · Hold still';
  };
  function cancel(){
    if(run)stop('View changed. Run the test again.');
  }
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',cancel);

  function open(test){
    panel.hidden=!test;
    first=0;
    if(!test){
      run=null;
      options=null;
      redraw();
      return;
    }
    const next=test==='paving'?granite:portico;
    if(next!==options)selected=next===granite?'parallax':'bounce';
    options=next;
    panel.setAttribute('aria-label',test==='paving'?'Paving test':'Portico test');
    panel.querySelector('[role=group]').setAttribute('aria-label',test==='paving'?'Granite finish':'Travertine and indirect light');
    Object.entries(options).forEach(([mode,label],i)=>{
      buttons[i].dataset.paving=mode;
      buttons[i].textContent=label;
      buttons[i].title=mode==='bounce'?'Travertine with indirect light':label;
    });
    stop();
  }
  function status(message){
    for(const button of [...buttons,measure])button.disabled=Boolean(message);
    output.textContent=message;
  }
  function frame(time){
    if(!run)return;
    const {mode,rates}=run(time);
    if(!mode){
      stop(Object.values(options).map((label,i)=>label+' '+rates[i].toFixed(1)).join(' · ')+' FPS');
      return;
    }
    if(mode!==active)show(mode);
    else redraw();
  }
  return {open,frame,cancel,status,get mode(){return !panel.hidden && options===granite ? active : 'parallax'},
    get porticoMode(){return !panel.hidden && options===portico ? active : 'bounce'}};
}
