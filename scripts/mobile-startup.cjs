// Optional browser smoke test. Run with playwright-core on NODE_PATH and
// a local Chrome installation, against a production Vite preview.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const url=new URL(process.argv[2] || 'http://127.0.0.1:4173/berlin-atlas/');
const runs=Number(process.argv[3] || 1);

async function measure(engine,scenario){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:393,height:790},deviceScaleFactor:3,hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    if(scenario==='fallback')await page.route('**/data/startup.pack',route=>route.abort());
    const session=await page.context().newCDPSession(page);
    if(scenario==='network'){
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',{
        offline:false,latency:70,downloadThroughput:1250000,uploadThroughput:375000
      });
    }
    url.searchParams.set('engine',engine);
    await page.goto(url.href,{waitUntil:'commit'});
    if(scenario==='touch'){
      await page.waitForFunction(()=>performance.getEntriesByName('atlas-map-interactive').length);
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',{x:100,y:360});
      try{
        for(let i=1;i<=12;i++)await send('touchMove',{x:100+8*i,y:360+3*i});
        await page.waitForFunction(()=>performance.getEntriesByName('atlas-map-moved').length,null,{timeout:5000});
        assert.equal(await page.evaluate(()=>!!window.__atlasReady),false);
      }finally{await send('touchEnd')}
    }
    await page.waitForFunction(()=>performance.getEntriesByName('atlas-district-ready').length,null,{timeout:90000});
    const result=await page.evaluate(()=>({
      engine:document.body.dataset.engine,
      marks:Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('atlas-'))
        .map(m=>[m.name,Math.round(m.startTime)])),
      ready:!!window.__atlasReady && !document.getElementById('startup'),
      count:window.__atlasStats.count
    }));
    assert.deepEqual(errors,[]);
    assert.ok(result.ready);
    assert.ok(result.count>0);
    if(scenario!=='fallback')assert.ok(result.marks['atlas-map-interactive']<result.marks['atlas-ready']);
    console.log(JSON.stringify({scenario,...result}));
  }finally{await browser.close()}
}

(async()=>{
  if(process.argv[4])return measure(process.argv[5]||'webgl',process.argv[4]);
  for(let i=0;i<runs;i++)for(const engine of ['webgl','webgpu'])await measure(engine,'cold');
})().catch(error=>{console.error(error);process.exitCode=1});
