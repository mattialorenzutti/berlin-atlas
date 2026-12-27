import * as T from 'three';
import {AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {promenadeLine,promenadeSurface,lights,seats,promenadeTrees} from './tiergarten-plan.js';
import {shopFrame,arcadePlan,arcadePosts} from './potsdamer-shops.js';

// The shops are surveyed in city coordinates, while the paving is in the
// avenue frame. Use the wall coordinates even before the detail tile loads.
const sin=Math.sin(AXIS_ANGLE),cos=Math.cos(AXIS_ANGLE);
function frontage(wall){
  const {point}=shopFrame(wall);
  return (u,d)=>{
    const [a,b]=point(u,d),x=a-AXIS_ORIGIN.x,z=b-AXIS_ORIGIN.z;
    return [x*cos-z*sin,x*sin+z*cos];
  };
}
const arcades=arcadePlan().map(wall=>{
  const point=frontage(wall),[x,z]=point(0,0),[u,v]=point(1,0);
  return {wall,point,x,z,dx:u-x,dz:v-z};
});

// Low evening wash under the eaves, merged with the park's existing spill.
export function arcadeLights(){
  const beams=[];
  for(const {wall,point,dx,dz} of arcades){
    const count=Math.ceil(wall.width/6.4),spacing=wall.width/count;
    for(let i=0;i<count;i++){
      const [x,z]=point((i+.5)*spacing,2.12);
      beams.push({x,z,dx:-dz,dz:dx,reach:4.2,length:spacing*1.43,power:.085});
    }
  }
  return beams;
}

// Cross section from the café side to the opposite market. Each entry
// gives the end of a course, its tint and the two slab texture scales.
// Larger granite flags on the clear routes, smaller setts under the trees.
const courses=[
  [-7.1,0x998e7e,1,1],[-5.3,0xdecdb4,1,1],[-4.58,0xdbcab2,1,1],
  [-4.1,0xc2b19c,1,1],[-3.99,0x665d52,2,2],[-3.7,0xe6d9bc,1,1],
  [-3.15,0xb8aa95,2,2],[-2.65,0xb8aa95,2,2],[-2.31,0x827867,2,2],
  [-2.04,0xe9dfc7,1,1],[-.32,0xd7cebb,.8,.72],
  [-.18,0x675e54,1,1],[.18,0xb56842,.25,.5],[.32,0x675e54,1,1],
  [4.63,0xd7cebb,.8,.72],[4.9,0xe9dfc7,1,1],[5.05,0x71695b,2,2],
  [5.7,0xa19b8b,3,3],[6.8,0xa19b8b,3,3],[7.8,0xa19b8b,3,3],
  [9.25,0xa19b8b,3,3],[9.4,0x71695b,2,2],[9.67,0xe9dfc7,1,1],
  [14.5,0xd7cebb,.8,.72],[14.8,0xe9dfc7,1,1],[14.96,0x827867,2,2],
  [15.6,0xb8aa95,2,2],[16,0xb8aa95,2,2],[16.32,0xc2b19c,1,1],
  [17,0xc2b19c,1,1],[18.6,0xdecdb4,1,1],[20,0x998e7e,1,1],[26,0x998e7e,1,1]
].map(([end,tint,u,v])=>({end,color:new T.Color(tint),u,v}));

function contacts(){
  const list=[];
  for(const {wall,point,dx,dz} of arcades){
    function mark(u,d,w,l){
      const [x,z]=point(u,d);
      list.push({x,z,dx,dz,w,l});
    }
    for(const u of arcadePosts(wall))mark(u,2.99,.24,.27);
    if(wall.width>18)for(const side of [-1,1])mark(wall.width*(.5+.29*side),4.33,1.5,.46);
  }
  for(const [set,w,l] of [[lights,.10,.10],[seats,1.15,.35],[promenadeTrees,1.2,1.2]]){
    for(const [x,z] of set)list.push({x,z,dx:Math.cos(.665),dz:-Math.sin(.665),w,l});
  }
  return list;
}

function shade(x,z,nearby){
  let ambient=1,foot=1;
  for(const f of arcades){
    const a=x-f.x,b=z-f.z;
    const u=a*f.dx+b*f.dz,d=b*f.dx-a*f.dz;
    if(d<0 || d>5.6)continue;
    const end=Math.max(-u,u-f.wall.width,0);
    if(end>1.8)continue;
    const strength=.36*(1-T.MathUtils.smoothstep(d,1.4,5.6))+.29*(1-T.MathUtils.smoothstep(d,.48,1.85));
    ambient=Math.min(ambient,1-strength*(1-T.MathUtils.smoothstep(end,0,1.8)));
  }
  for(const p of nearby){
    const a=x-p.x,b=z-p.z;
    const du=Math.max(0,Math.abs(a*p.dx+b*p.dz)-p.w);
    const dv=Math.max(0,Math.abs(b*p.dx-a*p.dz)-p.l);
    foot=Math.min(foot,1-.69*Math.max(0,1-(du*du+dv*dv)/.61)**3);
  }
  return ambient*foot;
}

// Retessellate the exact mitred strip in the plan. The copper centre
// and the boundaries of the walk are shared at every change in direction.
export function promenadePaving(){
  const {points,y}=promenadeSurface,shadows=contacts();
  const positions=[],uv=[],colors=[],indices=[];
  function section(i,d){
    const [x,z,w,other=w]=promenadeLine[i];
    const [u,v]=d<0?points.at(-1-i):points[i];
    // Keep the inner courses parallel through the wide section and
    // gather them gradually as the pavement narrows at the junctions.
    const width=d<0?other:w,limit=d<0?11:26;
    const pivot=Math.min(limit-.5,width-.5,d<0?10:20),s=Math.abs(d);
    const t=(s<=pivot?s:pivot+(s-pivot)*(width-pivot)/(limit-pivot))/width;
    return [x+(u-x)*t,z+(v-z)*t];
  }
  let distance=0;
  for(let i=1;i<promenadeLine.length;i++){
    const [x,z]=promenadeLine[i-1],[u,v]=promenadeLine[i];
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length;
    const marks=shadows.map(p=>({...p,s:(p.x-x)*dx+(p.z-z)*dz,d:(p.z-z)*dx-(p.x-x)*dz}))
      .filter(p=>p.s> -4 && p.s<length+4);
    let start=-11;
    for(const band of courses){
      const {end,color}=band;
      const a=section(i-1,start),b=section(i-1,end),c=section(i,start),e=section(i,end);
      const rows=[0,length];
      const nearby=marks.filter(p=>p.d>start-2 && p.d<end+2);
      for(const p of nearby){
        for(const offset of [0,-p.w,p.w,-p.w-.88,p.w+.88]){
          // Account for the skew of each end of the segment.
          const k=Math.max(0,Math.min(1,(p.d-start)/(end-start)));
          const shift=(pair,other)=>((1-k)*pair[0]+k*other[0]-x)*dx+((1-k)*pair[1]+k*other[1]-z)*dz;
          const from=shift(a,b),to=shift(c,e);
          const s=length*(p.s+offset-from)/(to-from);
          if(s>.04 && s<length-.04)rows.push(s);
        }
      }
      if(start< -2 || end>14)for(let s=2;s<length;s+=2)rows.push(s);
      rows.sort((a,b)=>a-b);
      let last=-1;
      for(const s of rows){
        if(s!==length && s-last<.035)continue;
        const t=s/length,index=positions.length/3;
        for(const [p,q,d] of [[a,c,start],[b,e,end]]){
          const px=p[0]+(q[0]-p[0])*t,pz=p[1]+(q[1]-p[1])*t;
          const light=shade(px,pz,nearby);
          positions.push(px,y,pz);
          uv.push((distance+s)*band.u,-d*band.v);
          colors.push(color.r*light,color.g*light,color.b*light);
        }
        if(last>=0)indices.push(index-2,index-1,index,index-1,index+1,index);
        last=s;
      }
      start=end;
    }
    distance+=length;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
