// NODE_PATH must include playwright-core. Chrome and the app's Vite dev
// server are local. Probes are installed in memory only in this server.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {parseArgs}=require('node:util');
const {values:args}=parseArgs({options:{
  reference:{type:'string'},candidate:{type:'string'},out:{type:'string',default:'walk-results'},
  routes:{type:'string',default:'walk26,map26,walk42,map42'},rounds:{type:'string',default:'3'},
  engine:{type:'string',default:'webgpu'},profile:{type:'boolean'},'eye-y':{type:'string'}
}});

const routes=['walk26','map26','walk42','map42','run','bank','river','return','mapBack',
  'west','mapWest','west42','mapWest42','platz','mapPlatz','platzLate','mapPlatzLate','arcade',
  'mapApollo42','mapArch42','mapAxis42','apollo42','arch42','mapApollo','mapArch','mapAxis','apollo','arch',
  'turnApollo42','turnArch42','turnApollo','turnArch'];
const keys=args.routes.split(',');
assert.ok(keys.every(k=>routes.includes(k)) && Number.isInteger(+args.rounds) && +args.rounds>0);
assert.ok(['webgpu','webgl'].includes(args.engine));
const eyeY=args['eye-y'];
if(eyeY!==undefined)assert.ok(eyeY.trim() && Number.isFinite(Number(eyeY)),'Invalid fixed eye height');

// Starting the timer on the first rendered frame keeps trajectories in
// lockstep. The two-second lead-in is outside every measurement window.
function pathAt(name,t){
  // Reverse the same ten measured seconds (t=2..12) after the lead-in.
  const angle=Math.sin((name==='mapBack'?14-t:t)*Math.PI/6.25);
  // Orbit, zoom and cross the district boundary without preloading the
  // southern district on the direct approach from Runder Platz.
  const zoom=.5+.5*Math.cos(t*Math.PI/6.25);
  if(name.startsWith('mapApollo'))return [0,1530,68+120*zoom,.8+1.5*angle,26+116*zoom];
  if(name.startsWith('mapArch'))return [0,4159.34,176+330*zoom,Math.PI+.89*angle,78+261*zoom];
  if(name.startsWith('mapAxis'))return [0,1640-zoom*110+Math.max(0,t-2)*255,210,Math.PI+.36*angle,209];
  // Look around twice while walking, including both long views up the axis.
  if(name.startsWith('turnApollo'))return [49,1550-3.2*t,-1.5+t*Math.PI*.4,.09*angle];
  if(name.startsWith('turnArch'))return [0,4075+3.2*t,Math.PI+t*Math.PI*.4,.25+.22*angle];
  if(name.startsWith('apollo'))return [49,1550-3.2*t,-1.5+.36*angle,.09];
  if(name.startsWith('arch'))return [0,3915+3.2*t,Math.PI+.28*angle,.22];
  if(name==='run')return [40,914-8*t,0,-.10];
  if(name==='return'){
    const u=Math.max(0,Math.min(1,(t-5)/2));
    return [40,568+4*(Math.hypot(6-t,.4)-.4),Math.PI*u*u*(3-2*u),-.21];
  }
  if(name==='bank')return [362,166-3.2*t,-.51+.12*angle,.12];
  if(name==='river')return [350,77,146,.92+.32*angle,65];
  if(name==='west'||name==='west42')return [-434,103-3.2*t,.48+.14*angle,.07];
  if(name.startsWith('mapWest')){
    const q=.5+.5*Math.cos(t*Math.PI/6.25);
    return [-390,28,50+123*q,.05+.65*angle,44+56*q];
  }
  if(name.startsWith('platz')||name==='arcade'){
    // Same surveyed wall and offsets as in the Potsdamer collision checks.
    // The long route starts its measured interval at the café corner.
    const covered=name==='arcade',s=3.2*(covered?t-2:t),d=covered?1.8:6.5;
    return [189.646+.78539*s+.619*d,1369.266-.619*s+.78539*d,
      covered?.84+.18*angle:.49+.29*angle,.018];
  }
  if(name.startsWith('mapPlatz')){
    // Stay over the public space during both halves of the zoom.
    const q=.5+.5*Math.cos(t*Math.PI/6.25);
    return [225.09,1354.23,32+10*q,-.903+.102*angle,36+57*q];
  }
  if(name.startsWith('map'))return [38,565,105,.65+.54*angle,86];
  return [40,712-3.2*t,-.05+.25*angle,-.072-.07*Math.sin(t*Math.PI/12.5)];
}

function plugin(profile){
  // Use the real navigation invalidation, floor and shadow/render loops.
  // An optional fixed eye isolates visual changes across different floors.
  const walkHeight=eyeY===undefined?'pilotFloor(here.x,here.z,true,year===2026)+pilotEye':Number(eyeY);
  // Freeze the last camera pose during the settle and idle samples.
  const camera=`
    const p=window.pilot;
    if(p.start && p.zero==null)p.zero=time;
    const elapsed=p.zero==null?0:Math.min(time-p.zero,p.end);
    if(p.zero!=null && time-p.zero<=p.end)markMoving();
    const [x,z,a,b,height]=(${pathAt})(p.key,elapsed/1000);
    const here=pilotPoint(z,x);
    if(walking){
      camera.position.set(here.x,${walkHeight},here.z);
      camera.rotation.set(b,pilotAngle-a,0,'YXZ');
      camera.getWorldDirection(controls.target).multiplyScalar(30).add(camera.position);
    }else{
      const eye=pilotPoint(z+a*Math.cos(b),x+a*Math.sin(b));
      camera.position.set(eye.x,height,eye.z);
      controls.target.set(here.x,0,here.z);
      camera.lookAt(controls.target);
    }`;
  const events={
    'geography.js':[
      ['previousActive=active;',`for(const t of active)if(!previousActive.has(t))window.logPilot('on',t.x,t.y,+!!t.high);
       for(const t of previousActive)if(!active.has(t))window.logPilot('off',t.x,t.y); $&`],
      ['async function loadDetail(tile,signal){',"$& window.logPilot('load',tile.x,tile.y);"],
      ['tile.high=meshes;', "window.logPilot('ready',tile.x,tile.y);$&"]
    ],
    'grove.js':[['if(level!==tree.level){changed=true;', "if(level!==tree.level){window.logPilot('lod',tree.x,tree.z,tree.level,level);changed=true;"]],
    'park-woods.js':[['lastLevels=levels;',"$& window.logPilot('shrub');"]],
    'frame-budget.js':[['last=time;',"$& window.logPilot('gpu',time,result.delta,ms,high);"]],
    'webgpu.js':[['lastShadowTime=time;',"window.logPilot('shadow',+footsteps,reach);$&"]],
    'webgpu-waterways.js':[['mirror.reflector.updateBefore({renderer,scene,camera,material:source});',"window.logPilot('mirror',height,reach);$&"]]
  };
  return {name:'walk-benchmark',enforce:'pre',transform(code,id){
    if(!id.includes('/src/'))return;
    const file=path.basename(id);
    const edits=file==='main.js'?[
      ['const walking=walk.frame(time);','const pilotStart=performance.now();window.frameTime=time;$&'],
      ['if(!walking){moveWithKeys(time);controls.update()}','$&'+camera],
      ['budget.render(()=>draw(moving,scale),time,adaptive && moving);',
        'p.draw=performance.now();$&'],
      ['meter?.(time,moving,scale,gpuMs);',`
        p.pose=[camera.position.toArray(),controls.target.toArray(),lightSetting,year];
        if(p.start)p.frames.push([time,+moving,scale,gpuMs,quality,x,z,camera.position.y,
          p.draw-pilotStart,performance.now()-p.draw]);
        $&`]
    ]:profile?events[file]:null;
    if(!edits)return;
    for(const [anchor,text] of edits){
      assert.ok(code.includes(anchor),'Missing probe in '+file+' at '+anchor);
      code=code.replace(anchor,text);
    }
    if(file==='main.js')code=`import {pointOnAxis as pilotPoint,AXIS_ANGLE as pilotAngle} from './alignment.js';
      import {floorAt as pilotFloor,eyeHeight as pilotEye} from './walking.js';\n`+code;
    return {code,map:null};
  }};
}

const pct=(list,q)=>list.length?list.slice().sort((a,b)=>a-b)[Math.floor(q*list.length)]:null;
const avg=list=>list.reduce((s,n)=>s+n,0)/list.length;
function measure(data){
  const {frames,zero,end}=data;
  const run=frames.filter(f=>f[0]>=zero+2000 && f[0]<zero+end);
  const dt=run.slice(1).map((f,i)=>f[0]-run[i][0]);
  const idle=frames.filter(f=>f[0]>=zero+end && !f[1]);
  assert.ok(dt.length && dt.every(x=>x>0) && run.every(f=>f[1]));
  assert.ok(run.at(-1)[0]-run[0][0]>end-2500 && idle.length,'Incomplete movement or stop');
  const scale=run.map(f=>f[2]);
  return {fps:1000/avg(dt),p95:pct(dt,.95),p99:pct(dt,.99),gpu:pct(run.map(f=>f[3]).filter(Boolean),.5),
    scale:avg(scale)*100,min:Math.min(...scale)*100,n:dt.length,
    over20:dt.filter(x=>x>20).length,over50:dt.filter(x=>x>=49.95).length,peak:Math.max(...dt),
    settled:idle[0][0]-zero-end,idleScale:idle.at(-1)[2]};
}

async function run(browser,url,key,name){
  const map=key.startsWith('map')||key==='river',year=key.endsWith('42')?1942:2026;
  const sun=year===1942||['bank','river','west','mapWest','platz','mapPlatz'].includes(key)?'day':'late';
  const view=map?'junction':'tiergarten-walk';
  const end=key==='run'?54625:key==='arcade'?2000+90500/3.2:12000;
  const page=await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:2,reducedMotion:'no-preference'});
  try{
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'||/shader error|validation error/i.test(m.text()))errors.push(m.text().slice(0,300))});
    await page.addInitScript(({key,end})=>{
      const p=window.pilot={key,events:[],frames:[],end};
      window.logPilot=(...a)=>{if(p.start)p.events.push([window.frameTime,performance.now(),...a])};
    },{key,end});
    const response=await page.goto(url+'?engine='+args.engine+'&view='+view+'&sun='+sun+'&year='+year,{waitUntil:'commit'});
    assert.ok(response.ok(),response.statusText());
    await page.waitForFunction(()=>window.__atlasReady && window.pilot.pose,null,{timeout:85000});
    await page.waitForTimeout(4500);
    const initial=await page.evaluate(()=>{
      const c=document.querySelector('canvas'),p=window.pilot;
      return {engine:document.body.dataset.engine,pose:p.pose,buffer:[c.width,c.height],
        ready:performance.getEntriesByName('atlas-ready')[0]?.startTime};
    });
    assert.equal(initial.engine,args.engine);
    assert.deepEqual(initial.pose.slice(2),[sun,year]);
    await page.evaluate(()=>{window.pilot.start=true});
    await page.waitForTimeout(end+1800);
    const data=await page.evaluate(()=>{
      // Read once after settling. JS heap excludes GPU storage.
      window.pilot.heap=performance.memory?.usedJSHeapSize;
      return window.pilot;
    });
    assert.deepEqual(errors,[]);
    const stats=measure(data);
    const result={name,...initial,...stats,heap:data.heap};
    fs.writeFileSync(path.join(args.out,name+'.json'),JSON.stringify({result,...data}),{flag:'wx'});
    fs.appendFileSync(path.join(args.out,'runs.ndjson'),JSON.stringify(result)+'\n');
    console.log(name,JSON.stringify(stats,(_,n)=>typeof n==='number'?+n.toFixed(3):n));
  }finally{await page.close()}
}

async function main(){
  const {createServer}=await import('vite');
  fs.mkdirSync(args.out,{recursive:true});
  const roots={A:args.reference||process.cwd()};
  if(args.candidate)roots.B=args.candidate;
  const servers={},browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']});
  try{
    for(const [id,root] of Object.entries(roots)){
      const server=await createServer({root:path.resolve(root),plugins:[plugin(args.profile)],
        server:{host:'127.0.0.1',port:52865,fs:{allow:[path.resolve(root)]},hmr:false,watch:null},logLevel:'error'});
      servers[id]=server;
      await server.listen();
    }
    for(let i=1;i<=+args.rounds;i++){
      const order=Object.keys(servers);
      if(i%2===0)order.reverse();
      for(const key of keys)for(const id of order)
        await run(browser,servers[id].resolvedUrls.local[0],key,id+'-'+key+'-'+i);
    }
  }finally{
    await browser.close();
    for(const s of Object.values(servers))await s.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
