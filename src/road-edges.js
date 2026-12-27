import * as THREE from 'three';
import {RUNDER_PLATZ,crossingAt} from './alignment.js';
import {inside} from './runder-plan.js';
import {avenuePlans,eastCorners,dropStart,dropEnd,eastEntrances,vergeEnd,surfaces,surfaces2026,halfRoad} from './tiergarten-plan.js';

// Cross-section in metres, from the shallow gutter to the stone apron.
// The bevel catches a grazing sun without a shadow-casting strip per stone.
const profile=[
  [-.54,.014,0x63615e],[-.22,.017,0x494744],[-.13,.019,0x3b3936],
  [-.095,.084,0x817b70],[-.045,.102,0xc4bbaa],[.36,.102,0xb4aa98],
  [.42,.081,0x958c7c],[.55,-.145,0x786f61]
].map(([offset,h,tint])=>[offset,h,new THREE.Color(tint)]);
// Across the circular gutter the second sample differs from the slope
// between its neighbours by 0.9 mm. Keep the full bevel and drain line.
const ringProfile=profile.filter((_,i)=>i!==1);

export function roadEdges(modern){
  const layers=modern?surfaces2026:surfaces;
  const roads=layers.filter(s=>s.kind==='street'||s.kind==='ring'||s.kind==='fillet');
  roads.push(...avenuePlans.map(points=>({points,y:.4,kind:'avenue'})));
  const masks=modern?layers.filter(s=>(s.kind==='stone' && s.y===.39) || s.kind==='crossing'):[];
  const bounds=[...roads,...masks].map(road=>{
    const xs=road.points.map(p=>p[0]),zs=road.points.map(p=>p[1]);
    return {road,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
  });
  const positions=[],colors=[],indices=[];
  // Upright faces use the existing granite batch. Their outward normal
  // in plan is (delta-Z, -delta-X).
  const top=new THREE.Color(0x928573),foot=new THREE.Color(0x5c554c);
  function face([x,z,h],[u,v,k],base){
    const i=positions.length/3;
    positions.push(x,h,z,u,k,v,x,base,z,u,base,v);
    for(const c of [top,top,foot,foot])colors.push(c.r,c.g,c.b);
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  function cap(first,reverse,width){
    // Copy the exact cross-section so the bevel and gutter end flush.
    const point=i=>[positions[3*i],positions[3*i+2],positions[3*i+1]];
    for(let k=first;k<first+width-1;k++)
      face(point(reverse?k+1:k),point(reverse?k:k+1),.25);
  }
  function section(x,z,dx,dz,y,samples=profile){
    for(const [offset,h,color] of samples){
      positions.push(x+dx*offset,y+h,z+dz*offset);
      colors.push(color.r,color.g,color.b);
    }
  }
  function join(first,closeA,closeB,width=profile.length){
    for(let k=1;k<width;k++){
      const j=first+k,l=j+width;
      indices.push(j-1,j,l-1,j,l,l-1);
    }
    if(closeA)cap(first,true,width);
    if(closeB)cap(first+width,false,width);
  }
  function ribbon(a,b,dx,dz,y,round,closeA,closeB){
    // Adjacent chords share radial end sections, including at both
    // joins between the half-annuli. The inner kerb faces the island.
    function end([x,z]){
      if(!round)return section(x,z,dx,dz,y);
      const v=z-RUNDER_PLATZ.z;
      const scale=1/(x*dx+v*dz);
      section(x,z,x*scale,v*scale,y,ringProfile);
    }
    const first=positions.length/3;
    end(a);
    end(b);
    join(first,closeA,closeB,round?ringProfile.length:profile.length);
  }
  // The asphalt flares under the gate paving. The visible granite edge
  // follows the footway instead, then turns along the oblique street.
  for(const [side,curve] of eastCorners.entries()){
    const dir=side?1:-1;
    const cut=k=>k===dropStart || k===dropEnd;
    for(let i=0;i<curve.length-1;i++){
      if(i>=dropStart && i<dropEnd)continue; // through-walk
      const first=positions.length/3;
      const pair=side?[i,i+1]:[i+1,i];
      for(const k of pair){
        const a=k*Math.PI/(2*(curve.length-1));
        section(...curve[k],Math.cos(a),dir*Math.sin(a),.4);
      }
      join(first,cut(pair[0]),cut(pair[1]));
    }
    for(const i of [dropStart,dropEnd]){
      const [x,z]=curve[i],a=[x,z,.46],b=[x,z-dir*1.25,.4];
      if(i===dropStart?side:!side)face(a,b,.399);
      else face(b,a,.399);
    }
    const at=x=>[x,crossingAt(x)+dir*17];
    const span=(l,r)=>{
      const a=side?l:r,b=side?r:l;
      const end=x=>x===65 || (modern && (x===51 || x===57));
      ribbon(at(a),at(b),0,dir,.4,false,end(a),end(b));
    };
    span(47,51);
    if(!modern)span(51,57);
    span(57,65);
    // The park drops away behind the paving at the two inside corners.
    const back=(x,d)=>[x,crossingAt(x)+dir*d,.46];
    face(back(45,side?23:31),back(45,side?31:23),.05);
    face(back(side?65:45,23),back(side?45:65,23),.05);
  }
  face([45,478.5,.48],[45,crossingAt(45)-31,.48],.4);
  face([45,crossingAt(45)+31,.48],[45,vergeEnd,.48],.4);
  for(const [z,r,h] of eastEntrances){
    for(const dir of [-1,1]){
      const v=z+dir*r;
      const lip=[[43.4,v,.46],[44.4,v,.49],[55,v,.49],[62,v,h+.0003]];
      if(dir>0)lip.reverse();
      for(let i=1;i<lip.length;i++)face(lip[i-1],lip[i],.05);
    }
  }
  for(const road of roads){
    const {points:p,kind,y}=road;
    if(kind==='fillet')continue;
    const area=p.reduce((sum,[x,z],i)=>{const [u,v]=p[(i+1)%p.length];return sum+x*v-z*u},0);
    for(let i=0;i<p.length;i++){
      // A strip has two long sides and two open ends. The two half-annuli
      // use this same convention, so no seam ever crosses a traffic lane.
      if(kind!=='avenue' && (i===p.length/2-1 || i===p.length-1))continue;
      let a=p[i],b=p[(i+1)%p.length];
      if(area>0)[a,b]=[b,a];
      if(kind==='avenue' && a[0]===halfRoad && a[1]===509 && b[1]===477)
        b=[halfRoad,477];
      const [x,z]=a,ux=b[0]-x,uz=b[1]-z,len=Math.hypot(ux,uz);
      if(!len || (kind==='avenue' && Math.abs(uz)<Math.abs(ux)))continue;
      if(kind==='street' && Math.hypot(x+ux/2,z+uz/2-RUNDER_PLATZ.z)>195)continue;
      const dx=-uz/len,dz=ux/len;
      const at=t=>[x+t*ux,z+t*uz];
      // Split only where another surface cuts the kerb. Keep long straight
      // runs in one quad per band, even on the full approach avenue.
      const cuts=[0,1],overlaps=[];
      for(const {road:other,x0,x1,z0,z1} of bounds){
        if(other===road || Math.max(x,b[0])+.6<x0 || Math.min(x,b[0])-.6>x1 ||
          Math.max(z,b[1])+.6<z0 || Math.min(z,b[1])-.6>z1)continue;
        const q=other.points;
        overlaps.push(q);
        for(let j=0;j<q.length;j++){
          const [cx,cz]=q[j],[ex,ez]=q[(j+1)%q.length],vx=ex-cx,vz=ez-cz;
          const det=ux*vz-uz*vx;
          if(Math.abs(det)<1e-8)continue;
          const rx=cx-x-dx*.28,rz=cz-z-dz*.28;
          const t=(rx*vz-rz*vx)/det,u=(rx*uz-rz*ux)/det;
          if(t>0 && t<1 && u>=0 && u<=1)cuts.push(t);
        }
      }
      cuts.sort((a,b)=>a-b);
      for(let k=1;k<cuts.length;k++){
        const start=cuts[k-1],end=cuts[k];
        if((end-start)*len<.02)continue;
        const [u,v]=at((start+end)/2);
        if(overlaps.some(q=>inside(q,u+dx*.28,v+dz*.28)))continue;
        const east=kind==='avenue' && x===halfRoad && v<1084;
        ribbon(at(start),at(end),dx,dz,y,kind==='ring',east && start>0,east && end<1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Runder Platz · granite kerbs and drainage';
  mesh.userData.noSunCast=true;
  return mesh;
}
