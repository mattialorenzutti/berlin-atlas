import * as T from 'three';

export function overviewRecords(tile){
  if(!tile.packedBoxes)return tile.boxes;
  const packed=tile.packedBoxes,records=new Float32Array(packed.length);
  const east=tile.center.x-500,north=tile.center.z+500;
  for(let i=0;i<packed.length;i+=5){
    records[i]=east+(packed[i]+packed[i+2])/20;
    records[i+1]=north+(packed[i+1]+packed[i+3])/20;
    records[i+2]=(packed[i+2]-packed[i])/10;
    records[i+3]=(packed[i+3]-packed[i+1])/10;
    records[i+4]=packed[i+4]/10;
  }
  return records;
}

// Retain five values per building for re-entry and collision. Expand only
// the current view plus a shadow/pan margin into GPU transforms.
export function mobileOverview(base,makeBoxes){
  const resident=new Set(),bounds=new T.Box3();
  const roof=new T.PlaneGeometry().rotateX(-Math.PI/2);
  const ink=new T.MeshBasicMaterial({color:0x98989a});
  const plans=new Map();
  function flatPlan(tiles){
    const count=tiles.reduce((sum,t)=>sum+((t.packedBoxes??t.boxes).length+t.extraRoofs.length)/5,0);
    const mesh=new T.InstancedMesh(roof,ink,count);
    const m=new T.Matrix4();
    let index=0;
    for(const t of tiles)for(const a of [overviewRecords(t),t.extraRoofs]){
      for(let i=0;i<a.length;i+=5){
        mesh.setMatrixAt(index++,m.makeScale(a[i+2],1,a[i+3]).setPosition(a[i],a[i+4],a[i+1]));
      }
    }
    mesh.frustumCulled=false;
    base.add(mesh);
    return mesh;
  }
  function remove(mesh){
    mesh.removeFromParent();
    // Geometry and material are shared with all other city tiles.
    mesh.dispose();
  }
  function release(tiles){
    const plan=plans.get(tiles);
    if(plan){
      remove(plan);
      plans.delete(tiles);
    }
    for(const tile of tiles){
      if(!resident.delete(tile))continue;
      remove(tile.overview);
      tile.overview=null;
    }
  }
  function update(tiles,frustum,flat,groups=[tiles]){
    if(flat){
      for(const tiles of groups)if(!plans.has(tiles))plans.set(tiles,flatPlan(tiles));
    }
    const wanted=new Set(flat?groups:[]);
    for(const [tiles,plan] of plans){
      if(wanted.has(tiles))continue;
      remove(plan);
      plans.delete(tiles);
    }
    if(!flat)for(const tiles of groups)for(const t of tiles){
      if(!(t.packedBoxes??t.boxes).length || resident.has(t) ||
        !frustum.intersectsBox(bounds.copy(t.box).expandByScalar(320)))continue;
      t.overview=makeBoxes(overviewRecords(t),base);
      t.overview.visible=!(t.high && t.useDetail);
      resident.add(t);
    }
    for(const t of resident){
      if(!flat && frustum.intersectsBox(bounds.copy(t.box).expandByScalar(850)))continue;
      remove(t.overview);
      t.overview=null;
      resident.delete(t);
    }
  }
  return {update,release,stats:()=>({overviewTiles:resident.size,flat:plans.size>0})};
}

export function boxInstances(geometry,material,records){
  if(!records.length)return null;
  const mesh=new T.InstancedMesh(geometry,material,records.length/5);
  mesh.userData.cityShell=true;
  const matrix=new T.Matrix4(),bounds=new T.Box3(),point=new T.Vector3();
  for(let i=0;i<records.length;i+=5){
    const x=records[i],z=records[i+1],w=records[i+2],d=records[i+3],h=records[i+4];
    mesh.setMatrixAt(i/5,matrix.makeScale(w,h,d).setPosition(x,h/2,z));
    bounds.expandByPoint(point.set(x-w/2,0,z-d/2));
    bounds.expandByPoint(point.set(x+w/2,h,z+d/2));
  }
  mesh.boundingBox=bounds;
  mesh.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  return mesh;
}
