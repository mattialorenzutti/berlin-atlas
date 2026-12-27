import {fetchPack} from './geographic-pack.js';
import * as THREE from 'three';
import {location} from './stream.js';

const concurrency=3;
const margin=850;
export const overviewCollisionRange=650;

export async function fetchOverviewIndex(url){
  const response=await fetch(url+'index.json');
  if(!response.ok)throw Error('City overview manifest unavailable');
  const index=await response.json();
  if(!index.regions?.length || !Array.isArray(index.aerial) ||
    ![index.count,index.removed,index.restored].every(n=>Number.isSafeInteger(n) && n>=0) ||
    index.count<index.removed || index.removed<index.restored)throw Error('Invalid city overview manifest');
  let count=0;
  const keys=new Set();
  const regions=index.regions.map(({file,tiles})=>{
    if(!/^[-\d_]+-[a-f\d]+\.pack$/.test(file) || !tiles.length || keys.has(file))
      throw Error('Invalid city overview region');
    keys.add(file);
    const region={file,words:0};
    region.tiles=tiles.map(([x,y,n])=>{
      const key=x+','+y;
      if(![x,y,n].every(Number.isSafeInteger) || n<=0 || keys.has(key))
        throw Error('Invalid city overview tile');
      keys.add(key);
      const tile=location(x,y,1);
      tile.region=region;
      tile.start=region.words;
      region.words+=n*5;
      tile.end=region.words;
      count+=n;
      return tile;
    });
    return region;
  });
  if(count!==index.count)throw Error('Incomplete city overview manifest');
  return {...index,regions};
}

export async function fetchOverviewRegion(url,region,signal){
  const bytes=await fetchPack(url+region.file,signal);
  if(bytes.byteLength!==region.words*2)throw Error('Incomplete city overview region: '+region.file);
  return new Int16Array(bytes);
}

const bounds=new THREE.Box3();
const defaultTarget=new THREE.Vector3(-1450,0,-220);
export function overviewRegions(regions,frustum,position,target=defaultTarget,citywide=false){
  return regions.flatMap(region=>{
    let priority=Infinity;
    for(const tile of region.tiles){
      const nearby=position && Math.abs(tile.center.x-position.x)<=margin &&
        Math.abs(tile.center.z-position.z)<=margin;
      const distance=tile.box.distanceToPoint(target);
      if(nearby || (frustum?frustum.intersectsBox(bounds.copy(tile.box).expandByScalar(margin)):distance<=1400))
        priority=Math.min(priority,nearby?0:distance);
    }
    if(Number.isFinite(priority))return [{region,priority}];
    return citywide?[{region,priority:Infinity}]:[];
  }).sort((a,b)=>a.priority===b.priority?0:a.priority-b.priority).map(entry=>entry.region);
}

export async function initialOverview(regions,load){
  const entries=new Map();
  const controller=new AbortController();
  let next=0;
  try{
    await Promise.all(Array.from({length:Math.min(concurrency,regions.length)},async ()=>{
      while(next<regions.length){
        const region=regions[next++];
        entries.set(region,await load(region,controller.signal));
        controller.signal.throwIfAborted();
      }
    }));
  }catch(error){
    controller.abort();
    throw error;
  }
  return entries;
}

export function overviewStream(load,install,initial,redraw,warn){
  const resident=new Map(),pending=new Map(),failed=new Map(),waiters=new Set();
  for(const [region,packed] of initial)resident.set(region,install(region,packed));
  let wanted=new Set(initial.keys());
  initial.clear();

  function settle(){
    if(!waiters.size)return;
    for(const region of wanted){
      const error=failed.get(region);
      if(error){
        for(const waiter of waiters)waiter.reject(error);
        waiters.clear();
        return;
      }
    }
    for(const region of wanted)if(!resident.has(region))return;
    for(const waiter of waiters)waiter.resolve();
    waiters.clear();
  }

  function pump(){
    for(const region of wanted){
      if(pending.size>=concurrency)break;
      if(resident.has(region) || pending.has(region) || failed.has(region))continue;
      const controller=new AbortController();
      pending.set(region,controller);
      load(region,controller.signal).then(packed=>{
        if(!controller.signal.aborted && wanted.has(region)){
          resident.set(region,install(region,packed));
          redraw();
        }
      }).catch(error=>{
        if(controller.signal.aborted)return;
        failed.set(region,error);
        warn(error);
      }).finally(()=>{
        pending.delete(region);
        pump();
        settle();
      });
    }
  }

  function update(regions){
    wanted=new Set(regions);
    for(const [region,controller] of pending)if(!wanted.has(region))controller.abort();
    for(const region of failed.keys())if(!wanted.has(region))failed.delete(region);
    // Keep a few of the last visible regions for quick re-entry.
    for(const region of wanted){
      if(!resident.has(region))continue;
      const release=resident.get(region);
      resident.delete(region);
      resident.set(region,release);
    }
    let idle=0;
    for(const region of resident.keys())if(!wanted.has(region))idle++;
    for(const [region,release] of resident){
      if(idle<=2)break;
      if(wanted.has(region))continue;
      release();
      resident.delete(region);
      idle--;
    }
    pump();
    settle();
    return regions.filter(region=>resident.has(region));
  }

  function ready(regions){
    return new Promise((resolve,reject)=>{
      waiters.add({resolve,reject});
      update(regions);
    });
  }

  return {update,ready,stats:()=>{
    let records=0;
    for(const region of resident.keys())records+=region.words/5;
    return {overviewRegions:resident.size,overviewPending:pending.size,overviewRecords:records};
  }};
}
