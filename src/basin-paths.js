import {basin,headTowers,navy,police,townHall} from './north-plan.js';

export const stops=[-252,-602,-952];
export const shore=basin.width/2;
export const treeSites=[],lampSites=[],seats=[],parks=[];
export const quayObstacles=[...headTowers];
for(const [lot,depth] of [[townHall,8.4],[police,3.8],[navy,5]]){
  const {x,w,z,d}=lot;
  quayObstacles.push({x:x-Math.sign(x)*(w+depth)/2,z,w:depth,d});
}
for(const [x,z] of [[347,-165],[-272,-1020],[343,-1022]]){
  quayObstacles.push({x:x-Math.sign(x)*3.5,z,w:7,d:38});
}
for(const side of [-1,1]){
  for(let z=-24;z>-1200;z-=36){
    if(stops.some(v=>Math.abs(v-z)<15))continue;
    lampSites.push([side*217,z]);
    seats.push([side*219,z-6]);
  }
  for(let z=-18;z>-1190;z-=16){
    if([...stops,-185,-1020,-368,-842].some(v=>Math.abs(v-z)<30))continue;
    treeSites.push([side*234,z]);
  }
}
for(const z of [-173,-342,-840,-1020]){
  for(const side of [-1,1]){
    const centre=z+side*36;
    parks.push({x:296,z:centre,w:66,d:58});
    for(const x of [271,321])for(const dz of [-20,0,20])treeSites.push([x,centre+dz]);
  }
}

export function quayBarriers(modern,trees){
  const list=quayObstacles.slice();
  for(const [x,z] of lampSites)list.push({x,z,w:.44,d:.44});
  if(modern){
    if(trees)for(const [x,z] of treeSites)list.push({x,z,w:.66,d:.66});
    for(const [x,z] of seats)list.push({x,z,w:.8,d:3.4});
    for(const side of [-1,1])for(const stop of stops)
      for(const dx of [168,182])for(const dz of [-10,10])
        list.push({x:side*dx,z:stop+dz,w:.3,d:.3});
  }
  return list;
}

export function quayFloor(x,z,modern){
  const u=Math.abs(x);
  if(z>36 || z< -1262 || u>460)return null;
  // Short ends and long sides share the same five steps at the corners.
  const edge=Math.max(u-shore,z,-basin.length-z);
  if(modern && u>=164 && u<=215 && stops.some(v=>
    Math.abs(v-z)<(u<186?14:4)))return 2.04;
  if(edge<0)return null;
  if(edge<15)return .53+.32*Math.floor(edge/3);
  if(edge<=37)return 2;
  if(z< -1237 && u<=237)return Math.max(.375,2+(z+1237)*1.625/19);
  if(edge<56)return 2-(edge-37)*1.74/19;
  if(modern && parks.some(p=>Math.abs(x-p.x)<p.w/2 && Math.abs(z-p.z)<p.d/2))return .43;
  return z< -1237 ? .375 : .26;
}
