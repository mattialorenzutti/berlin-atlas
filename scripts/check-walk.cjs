// Run with Chrome and playwright-core against a preview or a deployed site.
// Example: node scripts/check-walk.cjs http://127.0.0.1:4173/berlin-atlas/
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');

async function check(browser,base,engine,touch){
  const page=await browser.newPage({
    viewport:touch?{width:393,height:852}:{width:1440,height:900},
    reducedMotion:'reduce',hasTouch:touch,isMobile:touch
  });
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    if(response.status()>=400)errors.push([response.status(),response.url()]);
  });
  try{
    const url=new URL(base);
    url.searchParams.set('engine',engine);
    url.searchParams.set('year','2026');
    url.searchParams.set('sun','day');
    url.searchParams.set('view','platz-plan');
    await page.goto(url.href,{waitUntil:'commit'});
    await page.waitForFunction(()=>window.__atlasReady,null,{timeout:120000});
    const places=page.locator('#walkPlaces'),list=page.locator('#walkPlaceList');
    const label=()=>places.locator('span').textContent();
    const walking=()=>page.locator('#walkHud').isVisible();
    const press=key=>page.keyboard.press(key);
    const click=element=>touch?element.tap():element.click();
    assert.equal(await page.locator('body').getAttribute('data-engine'),engine);
    if(!touch){
      const header=await page.locator('header').boundingBox();
      assert.ok(header.height>=44 && header.height<=55);
    }
    await click(page.locator('#walkMode'));
    await click(places);
    const avenue='Tiergarten · avenue';
    await click(list.getByRole('option',{name:avenue,exact:true}));
    assert.equal(await label(),avenue);
    assert.ok(!await list.isVisible());
    if(!touch){
      // The prompt replaces the name after walking two metres. A native
      // select would instead jump to "West · Circular court" on the W key.
      assert.ok(await places.evaluate(b=>document.activeElement===b));
      await page.keyboard.down('w');
      try{
        await page.waitForFunction(()=>document.querySelector('#walkPlaces span').textContent==='Walk from…',
          null,{timeout:5000});
      }finally{await page.keyboard.up('w')}
      await press('Enter');
      await press('Home');
      await press('ArrowDown');
      const target=await list.locator(':focus').textContent();
      assert.equal(await label(),'Walk from…');
      await press('Enter');
      assert.equal(await label(),target);
      await press('Space');
      await press('End');
      await press('Escape');
      assert.ok(await walking() && !await list.isVisible());
      assert.equal(await label(),target);
      await click(places);
      await press('w');
      assert.ok(!await list.isVisible());
      assert.equal(await label(),target);
    }
    await click(places);
    await click(list.getByRole('option',{name:'Spree · west gardens'}));
    assert.equal(await label(),'Spree · west gardens');
    await click(page.locator('#walkEra'));
    assert.equal(await list.getByText('Potsdamer Platz · tower promenade').count(),0);
    await click(page.locator('#walkEra'));
    await click(places);
    await click(list.getByRole('option',{name:'Potsdamer Platz · tower promenade'}));
    assert.equal(await label(),'Potsdamer Platz · tower promenade');
    await click(page.locator('#walkExit'));
    assert.ok(!await walking());
    assert.ok(!await page.locator('#warning').isVisible());
    assert.deepEqual(errors,[]);
    console.log(engine,touch?'touch':'desktop','Walk OK',url.origin);
  }finally{await page.close()}
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    for(const engine of process.argv.slice(3).length?process.argv.slice(3):['webgpu','webgl']){
      await check(browser,process.argv[2],engine,false);
      await check(browser,process.argv[2],engine,true);
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
