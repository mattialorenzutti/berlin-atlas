import * as THREE from 'three';
import {RUNDER_PLATZ} from './alignment.js';
import {inside} from './runder-plan.js';
import {avenuePlans,surfaces,surfaces2026} from './tiergarten-plan.js';

// Cross-section in metres, from the shallow gutter to the stone apron.
// The bevel catches a grazing sun without a shadow-casting strip per stone.
const profile=[
  [-.54,.014,0x63615e],[-.22,.017,0x494744],[-.13,.019,0x3b3936],
  [-.095,.084,0x817b70],[-.045,.102,0xc4bbaa],[.36,.102,0xb4aa98],
  [.42,.081,0x958c7c],[.55,-.145,0x786f61]
].map(([offset,h,tint])=>[offset,h,new THREE.Color(tint)]);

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
  function section(x,z,dx,dz,y){
    for(const [offset,h,color] of profile){
      positions.push(x+dx*offset,y+h,z+dz*offset);
      colors.push(color.r,color.g,color.b);
    }
  }
  function ribbon(a,b,dx,dz,y,round){
    // Adjacent chords share radial end sections, including at both
    // joins between the half-annuli. The inner kerb faces the island.
    function end([x,z]){
      if(!round)return section(x,z,dx,dz,y);
      const v=z-RUNDER_PLATZ.z;
      const scale=1/(x*dx+v*dz);
      section(x,z,x*scale,v*scale,y);
    }
    const first=positions.length/3;
    end(a);
    end(b);
    for(let k=1;k<profile.length;k++){
      const j=first+k,l=j+profile.length;
      indices.push(j-1,j,l-1,j,l,l-1);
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
        if(!overlaps.some(q=>inside(q,u+dx*.28,v+dz*.28)))ribbon(at(start),at(end),dx,dz,y,kind==='ring');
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
