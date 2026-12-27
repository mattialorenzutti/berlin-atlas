// Run against a production preview with Chrome and playwright-core on NODE_PATH.
// node scripts/mobile-regions.cjs [url] [webgl|webgpu] [network]
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=new URL(process.argv[2] || 'http://127.0.0.1:4173/berlin-atlas/');
const engine=process.argv[3] || 'webgl';
const throttled=process.argv[4]==='network';
url.searchParams.set('engine',engine);

async function smoke(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:393,height:790},deviceScaleFactor:3,hasTouch:true,isMobile:true});
    const errors=[],full=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
    page.on('response',response=>{
      if(response.status()>=400)errors.push(response.status()+' '+response.url());
    });
    page.on('request',request=>{
      const path=new URL(request.url()).pathname;
      if(/\/data\/(overview|green|water|water-flow|bridges|roads|detail\/\d+_\d+)\.bin$/.test(path))full.push(path);
    });
    const session=await page.context().newCDPSession(page);
    if(throttled){
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',{
        offline:false,latency:70,downloadThroughput:1250000,uploadThroughput:375000
      });
    }
    await page.addInitScript(()=>performance.setResourceTimingBufferSize(5000));
    await page.goto(url.href,{waitUntil:'commit'});
    await page.waitForFunction(()=>performance.getEntriesByName('atlas-district-ready').length,null,{timeout:90000});
    let previous=0;
    async function check(stage){
      // Let the camera settle before checking any deferred region loads.
      await page.waitForTimeout(400);
      await page.waitForFunction(()=>{
        const {city,terrain}=window.__atlasStats.performance();
        return !city?.pending && !city?.overviewPending && !terrain?.pending;
      },null,{timeout:90000});
      const result=await page.evaluate(start=>{
        const entries=performance.getEntriesByType('resource');
        const resources=entries.slice(start).filter(e=>e.name.includes('/data/')).map(e=>({
          file:new URL(e.name).pathname.split('/data/').pop(),bytes:e.transferSize,
          start:Math.round(e.startTime),end:Math.round(e.responseEnd)
        }));
        const {city,terrain}=window.__atlasStats.performance();
        return {engine:document.body.dataset.engine,warning:!document.querySelector('#warning').hidden,
          marks:Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('atlas-'))
            .map(m=>[m.name,Math.round(m.startTime)])),city,terrain,entries:entries.length,
          transferBytes:entries.reduce((sum,e)=>sum+e.transferSize,0),resources};
      },previous);
      previous=result.entries;
      console.log(JSON.stringify({stage,throttled,...result}));
      assert.deepEqual(errors,[]);
      assert.deepEqual(full,[]);
      assert.equal(result.engine,engine);
      assert.equal(result.warning,false);
      if(stage==='cold'){
        for(const layer of ['overview','terrain','detail']){
          assert.ok(result.resources.some(({file,bytes})=>file.startsWith(layer+'/') &&
            file.endsWith('.pack') && bytes>0), 'No '+layer+' region transferred');
        }
      }
      assert.ok(result.city.overviewRegions>0 && result.city.overviewRecords>0,'No city regions loaded');
      if(stage==='overview'){
        assert.equal(result.city.overviewRecords,641813);
        assert.ok(result.city.flat && result.terrain.overview);
        return result;
      }
      assert.ok(!result.terrain.overview);
      if(stage==='cold'||stage==='reset')assert.ok(result.city.overviewRecords<100000);
      assert.ok(result.terrain.visible>0,'No terrain regions visible');
      assert.ok(result.city.visible>0,'No city detail visible');
      return result;
    }
    const cold=await check('cold');
    const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',{x:90,y:320});
    for(let i=1;i<=10;i++)await touch('touchMove',{x:90+20*i,y:320+14*i});
    await touch('touchEnd');
    await page.locator('.mapZoom [aria-label="Zoom out"]').tap();
    const moved=await check('drag-zoom');
    assert.ok(moved.city.overviewTiles>cold.city.overviewTiles,'Zoom out did not expand the map');
    for(const view of ['suedNorth','archOblique',...(throttled?[]:['overview']),'reset']){
      await page.evaluate(place=>{
        if(place==='reset'||place==='overview')return document.getElementById(place).click();
        const select=document.querySelector('#places');
        select.value=place;
        if(!select.value)throw Error('Unknown place '+place);
        select.dispatchEvent(new Event('change'));
        if(select.value)throw Error('Place not handled '+place);
      },view);
      await check(view);
    }
  }finally{await browser.close()}
}
smoke().catch(error=>{console.error(error);process.exitCode=1});
