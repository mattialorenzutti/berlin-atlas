// Keep navigation separate from selection. Only a click, Enter or Space
// can move the walker to a destination. Letters always belong to walking.
export function walkPlaces(button,list,{stop,jump}){
  const label=button.querySelector('span');
  let selected=-1;
  function close(restore=false){
    if(list.hidden)return;
    list.hidden=true;
    button.setAttribute('aria-expanded','false');
    if(restore)button.focus({preventScroll:true});
  }
  function select(index=-1){
    list.children[selected]?.setAttribute('aria-selected','false');
    selected=index;
    const item=list.children[index];
    item?.setAttribute('aria-selected','true');
    label.textContent=item?.textContent??'Walk from…';
    button.setAttribute('aria-label',item?'Walk from '+item.textContent:'Walk from');
  }
  function setLocations(locations){
    close();
    list.replaceChildren(...locations.map(({label},i)=>{
      const item=document.createElement('div');
      item.textContent=label;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      item.tabIndex=-1;
      item.onclick=()=>{close(true);jump(i)};
      return item;
    }));
  }
  function focus(item,block='nearest'){
    item.focus({preventScroll:true});
    item.scrollIntoView({block});
  }
  button.onclick=()=>{
    if(!list.hidden)return close(true);
    stop();
    list.hidden=false;
    button.setAttribute('aria-expanded','true');
    focus(list.children[selected]??list.firstElementChild,'center');
  };
  list.addEventListener('keydown',event=>{
    const {key,target}=event;
    if(key==='ArrowDown')focus(target.nextElementSibling??list.firstElementChild);
    else if(key==='ArrowUp')focus(target.previousElementSibling??list.lastElementChild);
    else if(key==='Home')focus(list.firstElementChild);
    else if(key==='End')focus(list.lastElementChild);
    else if(key==='Enter'||key===' ')target.click();
    else if(key==='Escape' || (key==='Tab' && event.shiftKey))close(true);
    else return;
    event.preventDefault();
    event.stopPropagation();
  });
  function dismiss({target}){
    if(!list.hidden && !button.contains(target) && !list.contains(target))close();
  }
  document.addEventListener('pointerdown',dismiss,true);
  document.addEventListener('focusin',dismiss);
  window.addEventListener('blur',()=>close());
  return {setLocations,select,close,get selected(){return selected}};
}
