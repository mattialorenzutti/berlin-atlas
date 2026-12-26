export function setupMapControls(){
  const toggle=document.querySelector('#controlsToggle');
  const panel=document.querySelector('#mapControls');
  const closeButton=document.querySelector('#closeControls');
  const open=()=>toggle.getAttribute('aria-expanded')==='true';
  function close(restoreFocus=false){
    toggle.setAttribute('aria-expanded','false');
    if(restoreFocus)toggle.focus({preventScroll:true});
  }
  toggle.onclick=()=>{
    if(open())return close();
    toggle.setAttribute('aria-expanded','true');
    panel.scrollTop=0;
    closeButton.focus({preventScroll:true});
  };
  closeButton.onclick=()=>close(true);
  document.addEventListener('keydown',event=>{
    if(open() && event.key==='Escape')close(true);
  });
  function dismiss(event){
    if(open() && !panel.contains(event.target) && !toggle.contains(event.target))close();
  }
  document.addEventListener('pointerdown',dismiss,true);
  document.addEventListener('focusin',dismiss);
  panel.addEventListener('click',event=>{
    if(open() && event.target.closest('.tools button,#visitWalk'))close(true);
  });
  window.addEventListener('resize',()=>{
    if(open() && !toggle.getClientRects().length)close();
  });
}
