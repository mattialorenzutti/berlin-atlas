import * as T from 'three';

// Approximate ground plan ratios from the 1939 plan reproduced by Bürklin,
// plate 7. Coordinates are local to the hall, with the basin at negative z.
const run=(n,pitch)=>Array.from({length:2*n+1},(_,i)=>(i-n)*pitch);
export const landing=6,stairCount=36,tread=.36;
export const northAxes=run(6,8.8);
export const northRows=[-163,-192];
export const northEnds=[-172.5,-182.5];
export const northEdge=197;
export const northWidth=126;
export const northPiers=[-60,60];
export const galleryEdge=231;
export const stairEdge=galleryEdge+stairCount*tread;

// Keep this grid in the avenue frame so it continues into the plaza links.
export function galleryUV(geometry,zOffset=0){
  const {position,normal,uv}=geometry.attributes;
  for(let i=0;i<uv.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)+zOffset;
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
    uv.setXY(i,(nx>Math.max(ny,nz)?z:x)/6,(ny>Math.max(nx,nz)?-z:y)/3);
  }
  return geometry;
}

export function sidePlan(sign){
  const edge=galleryEdge,inner=214;
  const posts=[];
  for(const x of [163,208,217])
    for(const z of run(10,9))posts.push([sign*x,z]);
  for(const z of run(7,9))posts.push([sign*(edge-3),z]);
  for(const s of [-1,1])
    for(const x of [172,181,190,199])posts.push([sign*x,s*90]);
  return {sign,edge,inner,posts};
}

export function loggiaFloor(x,z){
  if(Math.abs(x)<=northWidth/2 && z<=-158 && z>=-northEdge-tread*stairCount)
    return landing*Math.min(stairCount,Math.ceil((z+northEdge)/tread)+stairCount)/stairCount;
  const u=Math.abs(x);
  if(u<158 || Math.abs(z)>102)return null;
  if(u<=galleryEdge)return landing;
  if(Math.abs(z)<=68 && u<stairEdge)
    return landing*(stairCount-Math.floor((u-galleryEdge)/tread))/stairCount;
  return null;
}
const west=sidePlan(-1),east=sidePlan(1);
export function loggiaObstacles(){
  const items=[];
  const post=(x,z,w=3.9,d=w)=>items.push({x,z,w,d});
  for(const x of northAxes)for(const z of northRows)post(x,z,4.35);
  for(const x of northPiers){
    for(const z of northEnds)post(x,z,4.35);
    for(const z of northRows)post(x,z,6,10);
  }
  for(const {sign,edge,posts} of [west,east]){
    for(const [x,z] of posts)post(x,z);
    for(const s of [-1,1]){
      post(sign*(155+edge)/2,s*99,edge-155,6);
      post(217*sign,92*s,5.8);
      post(228*sign,72*s,5.8);
    }
  }
  return items;
}

// A separate pale order for the sheltered passages. The southern granite
// shafts have their own baked lighting coordinates and palm capitals.
function order(stone,bronze,x,z,top,r){
  const base=landing+1.3;
  const h=top-base-1.7;
  const block=(y,w,b)=>stone.push(new T.BoxGeometry(w,b,w).translate(x,y,z));
  block(landing+.38,2.55*r,.76);
  block(top-.33,2.48*r,.66);
  for(const [y,k,b] of [[landing+.91,1.17,.33],[base-.11,1.07,.31],[top-1.58,.91,.28]]){
    stone.push(new T.CylinderGeometry(k*r,k*r,b,24).translate(x,y,z));
  }
  const shaft=new T.CylinderGeometry(.87*r,r,h,48,1,true);
  const p=shaft.attributes.position;
  for(let j=0;j<p.count;j++){
    const t=j%49%3===0?1:.959;
    p.setXYZ(j,p.getX(j)*t,p.getY(j),p.getZ(j)*t);
  }
  shaft.computeVertexNormals();
  stone.push(shaft.translate(x,base+h/2,z));
  bronze.push(new T.CylinderGeometry(.96*r,.96*r,.19,24).translate(x,top-1.38,z));
  stone.push(new T.CylinderGeometry(1.17*r,.9*r,.66,24).translate(x,top-.97,z));
}

export function basinFront({stone,walls,bronze,frames,glass}){
  const block=(list,x,y,d,w,h,b)=>list.push(new T.BoxGeometry(w,h,b).translate(x,y,-d));
  const trim=(...args)=>block(stone,...args);
  // Deep transverse loggia with short colonnaded returns.
  trim(0,3,176,126,6,42);
  for(const x of [-56,56])block(frames,x,6.016,177, .32,.032,38);
  for(const d of [166,189])block(frames,0,6.016,d,112,.032,.32);
  for(const x of run(5,8.8))for(const d of [167.75,177.5,187.25]){
    trim(x+4.4,38.92,d,7.25,.26,7.78);
    block(bronze,x+4.4,38.73,d,1.33,.16,1.33);
  }
  for(let i=0;i<stairCount;i++){
    const h=(stairCount-i)*landing/stairCount;
    trim(0,h/2,northEdge+(i+.5)*tread,northWidth,h,tread);
  }
  for(const x of northAxes)for(const z of northRows)order(stone,bronze,x,z,39,1.7);
  for(const x of northPiers){
    for(const z of northEnds)order(stone,bronze,x,z,39,1.7);
    for(const d of [163,192]){
      block(walls,x,22.5,d,6,33,10);
      for(const y of [6.5,37.7,38.6])trim(x,y,d,6.6,.8,10.5);
    }
  }
  for(const [y,w,h,b] of [[39.4,127,.8,42],[40.45,126,1.3,41],[41.3,128,.4,43],
    [43.3,126,3.6,41],[45.4,128,.6,43],[46.25,130,1.1,45],[47.3,126,1,41],
    [48.08,127,.56,42]])trim(0,y,176.5,w,h,b);
  for(const x of run(20,3.05))trim(x,44.65,197.5,1.09,1.34,1.4);
  for(const x of northAxes)trim(x,38.65,177.5,1.06,.7,37);
  for(const z of [163,172.5,182.5,192])trim(0,38.64,z,122,.72,1.04);
  for(const s of [-1,1]){
    for(let i=0;i<12;i++)trim(63*s,44.65,160+i*3.2,1.26,1.34,1.09);
    block(walls,96*s,38,155.4,65,63,.8);
    for(const x of [67,124])trim(s*x,37.7,156,3.2,62,2.2);
    for(const y of [8,65])trim(s*95.5,y,156,59,1.3,2.5);
  }
  block(walls,0,57.9,155.5,127,19,1);
  for(const y of [50,65.5])trim(0,y,156,128,1.1,2);
  // Door placement is conjectural. No through passage into the unmodelled hall.
  for(const x of run(3,13.2)){
    const w=x===0?9:7;
    block(frames,x,19,155.4,w,26,.8);
    for(const s of [-1,1]){
      trim(x+s*(w/2+.48),19,156,.96,26,2);
      for(let i=0;i<3;i++)block(i===2?glass:bronze,x+s*w*.24,8.7+i*5,155.89,w*.41,4.36,.18);
      block(bronze,x+s*.38,8,156.2,.14,1.34,.31);
    }
    for(let j=-1;j<=1;j++)block(glass,x+j*w*.31,26.48,155.91,w*.28,9.86,.25);
    for(const y of [21.2,32.54])trim(x,y,156,w+2.86,1.02,2.82);
  }
}

export function hallGallery(side,{stone,walls,bronze,frames,soffits,roofs}){
  const {edge,inner,posts}=sidePlan(side);
  const block=(list,u,y,z,w,h,d)=>list.push(new T.BoxGeometry(w,h,d).translate(side*u,y,z));
  const trim=(...args)=>block(stone,...args);
  const slab=(a,b,y,h,d)=>trim((a+b)/2,y,0,b-a,h,d);
  const soffit=(...args)=>block(soffits,...args);
  function roof(a,b,y,d){
    const width=b-a,x=side*(a+b)/2;
    function sheet(geometry,tone){
      const {position,uv}=geometry.attributes;
      const shades=new Float32Array(position.count*3).fill(tone);
      geometry.setAttribute('color',new T.BufferAttribute(shades,3));
      for(let i=0;i<uv.count;i++)uv.setXY(i,position.getZ(i)/11,side*position.getX(i)/7);
      roofs.push(geometry);
    }
    sheet(new T.PlaneGeometry(width,d).rotateX(-Math.PI/2).translate(x,y,0),.91);
    const courses=Math.ceil(d/2.3);
    for(let i=1;i<courses;i++){
      const z=(i/courses-.5)*d;
      sheet(new T.BoxGeometry(width-.08,.04,.08).translate(x,y+.02,z),.76);
    }
  }
  slab(155,edge,3,6,204);
  for(const u of [166,166.55,204.45,205]){
    block(frames,u,6.018,0,.21,.036,174);
    soffit(u,38.71,0,.42,.58,180);
  }
  for(const z of [-87,-86.45,86.45,87])block(frames,185.5,6.018,z,39,.036,.21);
  for(const u of [172,181,190,199])soffit(u,38.7,0,.78,.6,180);
  for(const u of [167.5,176.5,185.5,194.5,203.5])for(let j=-10;j<10;j++){
    const z=9*j+4.5;
    soffit(u,38.91,z,7.4,.24,7.11);
    soffit(u,38.81,z,6.83,.16,6.55);
    block(bronze,u,38.75,z,1.25,.13,1.25);
  }
  for(let i=0;i<stairCount;i++){
    const h=landing*(stairCount-i)/stairCount;
    trim(edge+(i+.5)*tread,h/2,0,tread,h,136);
  }
  // The transverse section shows a taller central ceiling with a lower
  // outer aisle. The small projection on the long elevation stops short
  // of both ends, as in the plan.
  const shoulder=222;
  for(const [top,to,length] of [[39,shoulder,204],[36,edge,148]]){
    const from=top===39?155:inner;
    slab(from,to-.75,top+1.5,3,length-2);
    slab(from,to,top+3.42,.84,length);
    slab(from,to-1,top+4.46,1.24,length-2);
    slab(from,to-.35,top+5.35,.54,length-1);
    const exposed=top===39?214:shoulder;
    roof(exposed,to-.35,top+5.64,length-1.02);
  }
  for(const [x,z] of posts)order(stone,bronze,x,z,Math.abs(x)>inner && Math.abs(z)<74?36:39,1.5);
  for(const x of [163,208])soffit(x,38.55,0,4,.9,198);
  for(const z of run(10,9))soffit((155+inner)/2,38.62,z,inner-155,.76,1.12);
  for(const z of run(7,9))soffit((edge+inner)/2,35.71,z,edge-inner,.58,1.15);
  // Narrow panels and stone rebates articulate the lower covered aisle.
  for(let j=-7;j<7;j++){
    const z=j*9+4.5;
    soffit(224.5,35.94,z,7.2,.24,7.8);
    soffit(224.5,35.82,z,6.4,.14,7);
  }
  for(const x of [220.45,228.55])soffit(x,35.91,0,.27,.24,135);
  // Roof fascia and regular consoles, clear of the projecting outer cornice.
  for(const z of run(23,3))trim(edge-.49,38.52,z,.92,1.16,.83);
  for(const z of run(32,3))trim(shoulder-.42,41.49,z,.82,1.02,.86);
  for(const s of [-1,1]){
    block(walls,(155+shoulder)/2,22.5,99*s,shoulder-155,33,6);
    for(const y of [7,37.9])trim((155+shoulder)/2,y,99*s,shoulder-155,1.6,6.5);
    for(const x of [163,172,181,190,199,208,217]){
      trim(x,22,102.18*s,2.68,29,.71);
      trim(x,36.46,102.19*s,3.36,1.12,.94);
    }
    for(const x of [217,edge-3]){
      const z=x>shoulder?72:92;
      block(walls,x,21,z*s,5.8,30,5.8);
      for(const y of [6.65,35.35])trim(x,y,z*s,6.38,1.3,6.46);
    }
  }
  // Raised flat roof above the central span.
  slab(155,213,48,7,199);
  slab(155,214,52.16,1.32,202);
  slab(155,212.8,53.5,1.38,199);
  slab(155,214,54.5,.62,202);
  for(const z of run(10,9))trim(213,48,z,1.05,6.1,1.76);
  for(let j=-10;j<10;j++){
    const z=j*9+4.5;
    block(frames,213.07,48,z,.16,3.83,5.82);
    for(const dy of [-2,2])trim(213.24,48+dy,z,.61,.24,6.3);
    for(const dz of [-3,3])trim(213.22,48,z+dz,.59,4,.22);
  }
  for(const z of [-99,99])trim(185,55,z,57,.4,1);
  trim(212,55,0,1,.4,198);
  roof(157.51,211.5,54.83,196.98);
}
