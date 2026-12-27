import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {glows} from './forecourt.js';
import {inside} from './runder-plan.js';
import {surfaceHeight} from './tiergarten-plan.js';

// Each pocket opens straight onto an existing diagonal. Positive local Z
// points away from the walk, so seats and cycle stands face the open apron.
const pockets=[
  {start:[-199,866],end:[-108,878],t:.48,side:-1,width:3,cycles:true},
  {start:[-168,723],end:[-199,866],t:.58,side:-1,width:2.4},
  {start:[100,821],end:[179,895],t:.48,side:-1,width:2,cycles:true},
  {start:[140,938],end:[242,965],t:.58,side:1,width:3},
  {start:[164,700],end:[100,821],t:.48,side:-1,width:2.4}
].map(({start,end,t,side,width,cycles})=>{
  const [x,z]=start,dx=end[0]-x,dz=end[1]-z,length=Math.hypot(dx,dz);
  const u=side*dx/length,v=side*dz/length;
  return {x:x+t*dx-v*(width+2.5),z:z+t*dz+u*(width+2.5),u,v,cycles};
});

const point=(p,x,z)=>[p.x+p.u*x-p.v*z,p.z+p.v*x+p.u*z];
const timber=0xab7950,iron=0x363c37,steel=0x535b55,stone=0xa09881;
export const restView=[121,3.1,842,141,1.3,853.24];

const halfWidth=(p,modern)=>modern&&p.cycles?4.8:3.6;
const apron=w=>[[-w+1,-2.61],[-w,-1.25],[-w,1.58],[-w+.58,2.18],
  [w-.58,2.18],[w,1.58],[w,-1.25],[w-1,-2.61]];
const benchLevel=(p,modern)=>surfaceHeight(p.x,p.z,modern)+.035;
function apronHeight(p,z,modern){
  const level=benchLevel(p,modern);
  const path=surfaceHeight(...point(p,0,-2.59),modern)+.002;
  return T.MathUtils.lerp(level,path,(-z+2.18)/4.79);
}

export function furnitureFloor(x,z,modern){
  for(const p of pockets){
    const dx=x-p.x,dz=z-p.z;
    if(Math.abs(dx)>6 || Math.abs(dz)>6)continue;
    const u=dx*p.u+dz*p.v,v=dz*p.u-dx*p.v;
    if(inside(apron(halfWidth(p,modern)),u,v))return apronHeight(p,v,modern);
  }
  return null;
}

function layout(modern,{pad,box,round,solid,lamp}){
  for(const p of pockets){
    const half=halfWidth(p,modern);
    pad(p,half);
    const seats=modern&&p.cycles?[-1.65]:[-1.65,1.65];
    for(const x of seats){
      const w=modern?2.6:2.12,z=1.35;
      solid(p,x,z+.08,w,.74);
      for(const side of [-1,1]){
        if(modern){
          box(p,x+side*.89,.24,z,.19,.48,.47,steel);
          box(p,x+side*.89,.63,z+.25,.055,.57,.055,steel);
        }else{
          box(p,x+side*.82,.23,z,.075,.46,.42,iron);
          box(p,x+side*.82,.65,z+.26,.075,.64,.075,iron);
          box(p,x+side*.82,.68,z-.045,.075,.07,.55,iron);
          box(p,x+side*.82,.55,z-.25,.075,.23,.075,iron);
        }
      }
      for(let i=0;i<4;i++)box(p,x,.48,z-.22+i*.135,w,.065,.11,modern?timber+i*0x030201:0x5e654b);
      for(let i=0;i<(modern?3:2);i++)box(p,x,.66+i*.11,z+.28,w,.09,.055,modern?timber+i*0x030201:0x687155);
    }
    if(!modern)continue;

    // Set the post and bollard beyond the bench ends. A low cap shades the path light.
    const x=-half+.43,z=-.8;
    round(p,x,.29,z,.115,.58,steel);
    round(p,x,.59,z,.087,.09,0xede4c6,true);
    round(p,x,.67,z,.128,.07,steel);
    solid(p,x,z,.27,.27);
    lamp(p,x,z);

    if(p.cycles){
      for(const stand of [1.13,2.26,3.39]){
        for(const offset of [-.31,.31])round(p,stand,.335,1.12+offset,.038,.67,steel);
        box(p,stand,.68,1.12,.073,.072,.66,steel);
        solid(p,stand,1.12,.11,.75);
      }
      const sign=half-.4;
      box(p,sign,.665,.69,.086,1.33,.11,steel);
      box(p,sign,1.33,.69,.52,.42,.12,0x314e43);
      for(const dz of [-.064,.064]){
        box(p,sign,1.43,.69+dz,.34,.018,.008,0xf3e8ca);
        box(p,sign-.055,1.35,.69+dz,.21,.013,.008,0xc8d3aa);
        box(p,sign-.084,1.27,.69+dz,.152,.013,.008,0xc8d3aa);
      }
      solid(p,sign,.69,.52,.2);
    }else{
      // A short, flush stone margin behind the paved seating bay.
      box(p,0,.015,2.16,half*1.7,.05,.16,stone);
    }
  }
}

const skip=()=>{};
export function furnitureBarriers(modern){
  const barriers=[];
  layout(modern,{pad:skip,box:skip,round:skip,lamp:skip,solid(p,u,v,w,d){
    const [x,z]=point(p,u,v);
    barriers.push({x,z,w:Math.abs(p.u)*w+Math.abs(p.v)*d,d:Math.abs(p.v)*w+Math.abs(p.u)*d});
  }});
  return barriers;
}

export function parkFurniture(parent){
  const versions=[false,true].map(modern=>{
    const group=new T.Group(),parts=[],panes=[],lights=[];
    group.name=modern?'Tiergarten · contemporary rest areas':'Tiergarten · park benches';
    parent.add(group);

    const floor=p=>benchLevel(p,modern);
    function add(geometry,p,u,y,v,tint,glass=false,onApron=true){
      const [x,z]=point(p,u,v);
      const g=geometry.rotateY(-Math.atan2(p.v,p.u)).translate(x,(onApron?apronHeight(p,v,modern):floor(p))+y,z);
      const color=new T.Color(tint),normals=g.attributes.normal;
      const rgb=new Float32Array(normals.count*3);
      for(let i=0;i<normals.count;i++){
        const shade=.82+.18*normals.getY(i)+.07*normals.getX(i);
        rgb[i*3]=color.r*shade;
        rgb[i*3+1]=color.g*shade;
        rgb[i*3+2]=color.b*shade;
      }
      g.setAttribute('color',new T.BufferAttribute(rgb,3));
      (glass?panes:parts).push(g);
    }
    layout(modern,{
      pad(p,w){
        const outline=apron(w);
        const g=new T.ShapeGeometry(new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z))))
          .rotateX(-Math.PI/2);
        const positions=g.attributes.position;
        for(let i=0;i<positions.count;i++){
          const z=positions.getZ(i);
          positions.setY(i,apronHeight(p,z,modern)-floor(p));
        }
        g.computeVertexNormals();
        add(g,p,0,0,0,modern?0xa5a092:0xa4987e,false,false);
      },
      box:(p,x,y,z,w,h,d,color)=>add(new T.BoxGeometry(w,h,d),p,x,y,z,color),
      round:(p,x,y,z,r,h,color,glass)=>add(new T.CylinderGeometry(r,r,h,9),p,x,y,z,color,glass),
      solid:skip,
      lamp(p,x,z){
        const [a,b]=point(p,x,z),[u,v]=point(p,x,-3.2);
        lights.push([u,v,0,3.5,.19]);
        lights.push([a,b,apronHeight(p,z,modern)+.6,1.4,.07]);
      }
    });
    const material=new T.MeshBasicMaterial({vertexColors:true});
    material.sunlit=new T.MeshLambertMaterial({vertexColors:true});
    const mesh=new T.Mesh(mergeGeometries(parts),material);
    group.add(mesh);
    if(!modern)return {group,light:skip};

    const daylight=new T.MeshBasicMaterial({vertexColors:true});
    const glow=new T.MeshBasicMaterial({color:0xffdda4,toneMapped:false});
    glow.sunlit=new T.MeshStandardMaterial({color:0xffdda4,emissive:0xffdda4,emissiveIntensity:1.6});
    const glass=new T.Mesh(mergeGeometries(panes),daylight);
    group.add(glass);
    const spill=glows(group,lights.filter(l=>l[2]===0),.22,false);
    const halo=glows(group,lights.filter(l=>l[2]!==0),-.02,false);
    for(const overlay of [spill,halo])overlay.traverse(o=>{if(o.isMesh)o.raycast=skip;});
    return {group,light(night,late){
      glass.material=night||late?glow:daylight;
      spill.setLight(night,late);
      halo.setLight(night,late);
    }};
  });
  function update(modern,light){
    for(const [index,version] of versions.entries()){
      version.group.visible=index===Number(modern);
      version.light(light==='night',light==='late');
    }
  }
  update(false,'day');
  return update;
}
