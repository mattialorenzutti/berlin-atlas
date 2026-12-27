// NODE_PATH must include playwright-core. Each visit gets a fresh Chrome context.
// node scripts/compare-arch.cjs BEFORE_URL [AFTER_URL [ROUNDS [YEAR]]]
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

const [before,after,rounds=after?3:1,year='1942']=process.argv.slice(2);
const apollo='Apollo fountain',arch='Triumphbogen · north';
assert.ok(before && Number.isInteger(+rounds) && +rounds>0 && ['1942','2026'].includes(year));

function observe(){
  const data=window.archTrace={frames:[],tasks:[],buffers:[],marks:{}};
  function tick(time){
    data.frames.push(time);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  new PerformanceObserver(list=>{
    for(const task of list.getEntries())data.tasks.push([task.startTime,task.duration]);
  }).observe({type:'longtask',buffered:true});
  if(window.GPUDevice){
    const create=GPUDevice.prototype.createBuffer;
    GPUDevice.prototype.createBuffer=function(descriptor){
      data.buffers.push([performance.now(),descriptor.size]);
      return create.call(this,descriptor);
    };
  }
  // Mark before the app jumps. Waiting for Playwright's click to return
  // would miss a stall that blocks the very first destination frame.
  document.addEventListener('click',event=>{
    const option=event.target.closest('#walkPlaceList [role=option]');
    if(option)data.marks[option.textContent]=performance.now();
  },true);
  for(const type of ['keydown','keyup'])document.addEventListener(type,event=>{
    if(event.code==='KeyW')data.marks[type]??=performance.now();
  },true);
}

function report({frames,tasks,buffers,marks,ready}){
  const round=x=>Math.round(x*10)/10;
  function range(start,end){
    // Keep the preceding timestamp even if the click fell between callbacks.
    const gaps=[];
    for(let i=1;i<frames.length;i++){
      if(frames[i]>=start && frames[i-1]<end)gaps.push(frames[i]-frames[i-1]);
    }
    const within=([t])=>t>=start && t<end;
    const created=buffers.filter(within),long=tasks.filter(within);
    return {ms:round(end-start),frames:gaps.length,peakMs:round(Math.max(0,...gaps)),
      over20:gaps.filter(ms=>ms>20).length,longTasks:long.length,
      longMs:round(long.reduce((sum,[,ms])=>sum+ms,0)),buffers:created.length,
      MiB:round(created.reduce((sum,[,bytes])=>sum+bytes,0)/1048576)};
  }
  const jump=marks[arch];
  assert.ok(ready<marks[apollo] && marks[apollo]<jump && jump+500<=marks.keydown && marks.keydown<marks.keyup);
  assert.ok(frames[0]<jump && frames.at(-1)>=marks.keyup,'Incomplete frame trace');
  return {readyMs:round(ready),prewarm:range(ready,marks[apollo]),apollo:range(marks[apollo],jump),
    jump:range(jump,jump+500),walk:range(marks.keydown,marks.keyup)};
}

async function visit(browser,base){
  const page=await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:2,reducedMotion:'no-preference'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error'||/validation error|shader error/i.test(m.text()))errors.push(m.text().slice(0,200))});
  try{
    await page.addInitScript(observe);
    const url=new URL(base);
    const query={view:'tiergarten-walk',engine:'webgpu',year,sun:year==='1942'?'day':'late'};
    for(const [k,v] of Object.entries(query))url.searchParams.set(k,v);
    await page.goto(url.href,{waitUntil:'commit'});
    await page.waitForFunction(()=>window.__atlasReady,null,{timeout:120000});
    assert.equal(await page.locator('body').getAttribute('data-engine'),'webgpu');
    const places=page.locator('#walkPlaces');
    for(const [name,delay] of [[apollo,2200],[arch,2600]]){
      await page.waitForTimeout(delay);
      await places.click();
      await page.locator('#walkPlaceList').getByRole('option',{name,exact:true}).click();
      assert.equal(await places.locator('span').textContent(),name);
    }
    await page.waitForTimeout(550);
    await page.keyboard.down('w');
    await page.waitForTimeout(2000);
    await page.keyboard.up('w');
    await page.waitForTimeout(150);
    assert.equal(await places.locator('span').textContent(),'Walk from…');
    assert.deepEqual(errors,[]);
    return report(await page.evaluate(()=>({...window.archTrace,
      ready:performance.getEntriesByName('atlas-ready')[0].startTime})));
  }finally{await page.close()}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    for(let round=1;round<=rounds;round++){
      const order=after?['before','after']:['live'];
      if(round%2===0)order.reverse();
      for(const version of order){
        const result=await visit(browser,version==='after'?after:before);
        console.log(JSON.stringify({version,round,year,...result}));
      }
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
