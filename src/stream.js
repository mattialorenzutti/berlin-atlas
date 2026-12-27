import * as THREE from 'three';

// Data is indexed by southwest corner in UTM kilometres. Map north is -Z.
export function location(x,y,size) {
  const center = new THREE.Vector3((x-391+size/2)*1000,0,(5820-y-size/2)*1000);
  const radius = size*500;
  return {x,y,size,center,box:new THREE.Box3(
    new THREE.Vector3(center.x-radius,-1,center.z-radius),
    new THREE.Vector3(center.x+radius,350,center.z+radius)
  )};
}

// A bounded pool per layer. Never install a stale response after a camera move.
export function pool(load,redraw,warn) {
  const active=new Map(), pending=new Set(), failed=new Set();
  let wanted=new Set(), running=0,paused=false;
  function pump(){
    if(paused)return;
    for(const item of wanted){
      if(running>=3) break;
      if(active.has(item)||pending.has(item)||failed.has(item)) continue;
      running++;
      pending.add(item);
      load(item).then(release=>{
        if(wanted.has(item)) active.set(item,release);
        else release();
        redraw();
      }).catch(err=>{
        failed.add(item);
        warn(err);
      }).finally(()=>{
        running--;
        pending.delete(item);
        pump();
      });
    }
  }
  function update(items){
    paused=false;
    wanted=new Set(items);
    for(const [item,release] of active){
      if(!wanted.has(item)){
        release();
        active.delete(item);
      }
    }
    pump();
  }
  // Finish in-flight requests, but don't keep decoding an old view
  // throughout the next movement. Keep resident meshes until selection.
  update.pause=()=>{paused=true};
  return update;
}

export function nearest(tiles,frustum,target,limit){
  return tiles.filter(t=>frustum.intersectsBox(t.box))
    .sort((a,b)=>a.center.distanceToSquared(target)-b.center.distanceToSquared(target))
    .slice(0,limit);
}

export function aerialLayer(scene,entries,redraw,warn){
  const tiles=entries.map(t=>location(...t));
  const overview=tiles.filter(t=>t.size===8), detail=tiles.filter(t=>t.size===2);
  const loader=new THREE.TextureLoader();
  const plane=new THREE.PlaneGeometry(1,1);
  const photos=new THREE.Group();
  scene.add(photos);
  async function load({x,y,size,center}){
    const url=import.meta.env.BASE_URL+'data/aerial/'+x+'_'+y+'_'+size+'.jpg';
    const map=await loader.loadAsync(url);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    const material=new THREE.MeshBasicMaterial({map,depthWrite:false,fog:false});
    const mesh=new THREE.Mesh(plane,material);
    mesh.rotation.x=-Math.PI/2;
    mesh.position.copy(center);
    mesh.position.y=-.01;
    mesh.scale.setScalar(size*1000);
    mesh.renderOrder=size===8?-2:-1;
    photos.add(mesh);
    return ()=>{
      photos.remove(mesh);
      material.dispose();
      map.dispose();
    };
  }
  const coarse=pool(load,redraw,warn),fine=pool(load,redraw,warn);
  return (enabled,frustum,target,distance)=>{
    photos.visible=enabled;
    coarse(enabled?nearest(overview,frustum,target,overview.length):[]);
    fine(enabled && distance<12500?nearest(detail,frustum,target,9):[]);
  };
}
