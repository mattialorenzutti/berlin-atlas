import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {crossingAt} from './alignment.js';
import {pathLights,avenueLights,avenuePlans,surfaces,surfaces2026,surfaceHeight,lights} from './tiergarten-plan.js';
import {inside} from './runder-plan.js';
import {lampHalos} from './berlin-columns.js';
import {arcadeLights} from './potsdamer-paving.js';

const obliqueSlope=crossingAt(1)-crossingAt(0);
const obliqueNormal=1/Math.hypot(1,obliqueSlope);

function profile(points){
  return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),10);
}

function groundPatches(modern){
  return [...(modern?surfaces2026:surfaces),...avenuePlans.map(points=>({points,y:.4}))]
    .sort((a,b)=>b.y-a.y)
    .map(({points,y,rise})=>{
      const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
      return {points,y,rise,left:Math.min(...xs),right:Math.max(...xs),near:Math.min(...zs),far:Math.max(...zs)};
    });
}

function pavementLight({x,z,dx,dz,reach,length,power},modern,patches){
  const geometry=new T.PlaneGeometry(2*reach,2*length,14,12);
  const {position,uv}=geometry.attributes;
  const colors=new Float32Array(position.count*3);
  const tint=new T.Color(modern?0xffe9cb:0xffa459);
  const halfX=Math.abs(dx)*reach+Math.abs(dz)*length;
  const halfZ=Math.abs(dz)*reach+Math.abs(dx)*length;
  const nearby=patches.filter(({left,right,near,far})=>
    x+halfX>=left && x-halfX<=right && z+halfZ>=near && z-halfZ<=far);
  for(let i=0;i<position.count;i++){
    const across=uv.getX(i)*2-1,along=1-uv.getY(i)*2;
    const px=Math.fround(x+dx*across*reach-dz*along*length);
    const pz=Math.fround(z+dz*across*reach+dx*along*length);
    const d=across*across+along*along;
    const falloff=power*Math.max(0,Math.exp(-4.8*d)-Math.exp(-4.8));
    colors.set([tint.r*falloff,tint.g*falloff,tint.b*falloff],i*3);
    const ground=nearby.find(({left,right,near,far,points})=>
      px>=left && px<=right && pz>=near && pz<=far && inside(points,px,pz));
    position.setXYZ(i,px,(ground?.rise?.(px,pz)??ground?.y??0)+.027,pz);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return geometry;
}

export function parkLighting(parent,modern){
  const group=new T.Group(),parts=[],panes=[],beams=[],halos=[];
  group.name='Tiergarten · '+(modern?'2026':'1942');
  parent.add(group);
  // The historic silhouette follows the 1939 east–west candelabra precedent.
  // Its placement, dimensions and use on the proposed north–south axis are interpretations.
  const foot=profile(modern?
    [[0,-.08],[.24,-.08],[.24,.10],[.127,.16],[.127,.32]]:
    [[0,-.10],[.42,-.10],[.42,.13],[.31,.16],[.29,.93],[.23,1.06],[.20,1.19]]);
  const historicShade=profile([[0,0],[.31,0],[.38,.08],[.34,.17],[.14,.30],[0,.34]]);
  const historicGlass=profile([[0,0],[.19,0],[.28,.12],[.30,.58],[.28,.69],[0,.69]]);
  for(const [x,z,axisSide,crossSide] of avenueLights){
    const base=surfaceHeight(x,z,modern);
    const dx=axisSide || -crossSide*obliqueSlope*obliqueNormal;
    const dz=crossSide*obliqueNormal;
    const angle=Math.atan2(-dz,dx);
    const top=base+(modern?(axisSide?7.7:6.9):(axisSide?8.45:7.85));
    const shaftBottom=base+(modern?.10:1.10);
    parts.push(foot.clone().translate(x,base,z));
    parts.push(new T.CylinderGeometry(modern?.072:.111,modern?.128:.20,top-shaftBottom,10)
      .translate(x,(top+shaftBottom)/2,z));

    if(modern){
      const fixture=(dir,y,distance,length,width)=>{
        const arm=distance-length*.25;
        const headX=x+dx*dir*distance,headZ=z+dz*dir*distance;
        parts.push(new T.BoxGeometry(arm+.12,.11,.11).rotateY(angle)
          .translate(x+dx*dir*arm/2,y+.025,z+dz*dir*arm/2));
        parts.push(new T.BoxGeometry(length,.12,width).rotateY(angle).translate(headX,y,headZ));
        panes.push(new T.BoxGeometry(length*.84,.026,width*.78).rotateY(angle).translate(headX,y-.068,headZ));
      };
      fixture(-1,top,axisSide?2.18:1.88,.82,.34);
      const offset=axisSide?8.2:6.3;
      beams.push({x:x-dx*offset,z:z-dz*offset,dx,dz,reach:axisSide?12:10,
        length:axisSide?23:21,power:.34});
      if(axisSide){
        fixture(1,base+4.35,1.24,.52,.25);
        beams.push({x:x+dx*7.0,z:z+dz*7.0,dx,dz,reach:7,length:18,power:.17});
      }
    }else{
      parts.push(profile([[.12,0],[.19,.08],[.15,.20],[.095,.24],[.067,.68],[0,.81]])
        .translate(x,top-.18,z));
      for(const side of [-1,1]){
        const reach=(axisSide?1.27:1.12)*side;
        const arm=new T.CatmullRomCurve3([
          new T.Vector3(0,0,0),new T.Vector3(reach*.43,-.09,0),
          new T.Vector3(reach*.87,.01,0),new T.Vector3(reach,.34,0)
        ]);
        parts.push(new T.TubeGeometry(arm,8,.067,6,false).rotateY(angle).translate(x,top-.72,z));
        const headX=x+dx*reach,headZ=z+dz*reach;
        panes.push(historicGlass.clone().translate(headX,top-.40,headZ));
        parts.push(historicShade.clone().translate(headX,top+.26,headZ));
        halos.push([headX,top-.02,headZ]);
      }
      beams.push({x:x-dx*1.1,z:z-dz*1.1,dx,dz,reach:axisSide?19:16,length:20,power:.26});
    }
  }

  if(modern){
    beams.push(...arcadeLights());
    for(const [x,z] of lights){
      const dx=Math.sin(.665),dz=Math.cos(.665);
      panes.push(new T.BoxGeometry(.22,.06,.66).rotateY(.665).translate(x+.41,5.23,z+.53));
      beams.push({x:x+2.4*dx,z:z+2.4*dz,dx,dz,reach:7.6,length:11,power:.106});
    }
    for(const {x,z,u,v} of pathLights){
      parts.push(new T.CylinderGeometry(.088,.118,1.02,8).translate(x,.5,z));
      panes.push(new T.CylinderGeometry(.085,.085,.095,8).translate(x,1.045,z));
      parts.push(new T.CylinderGeometry(.106,.134,.074,8).translate(x,1.124,z));
      beams.push({x:u,z:v,dx:(u-x)/3.75,dz:(v-z)/3.75,reach:6,length:11,power:.18});
    }
    for(const z of [898,1069])for(const side of [-1,1]){
      beams.push({x:side*32,z,dx:side,dz:0,reach:19,length:10,power:.36});
      beams.push({x:side*49,z,dx:side,dz:0,reach:12,length:7,power:.2});
    }
  }
  const body=new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({color:modern?0x536166:0x49493d}));
  body.name='Lamp posts and housings';
  group.add(body);
  const day=new T.MeshBasicMaterial({color:modern?0xd7d5c9:0xd2cabb});
  const tint=modern?0xfff0d4:0xffce8d;
  const glow=new T.MeshBasicMaterial({color:tint,toneMapped:false});
  glow.sunlit=new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:2.2});
  const glass=new T.Mesh(mergeGeometries(panes),day);
  glass.name='Lamp optics';
  group.add(glass);

  // Vertex colors and standard blending keep the same spill in WebGL and WebGPU.
  const patches=groundPatches(modern);
  const spill=new T.Mesh(mergeGeometries(beams.map(beam=>pavementLight(beam,modern,patches))),
    new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,toneMapped:false}));
  spill.name='Pavement light';
  spill.userData.noSunCast=true;
  spill.raycast=()=>{};
  group.add(spill);

  const halo=halos.length?lampHalos(halos):null;
  if(halo){
    halo.name='Lantern halos';
    halo.userData.noSunCast=true;
    halo.raycast=()=>{};
    group.add(halo);
  }
  function setLight(setting){
    const night=setting==='night',late=setting==='late';
    spill.visible=night||late;
    spill.material.opacity=night?1:.25;
    glass.material=spill.visible?glow:day;
    glow.sunlit.emissiveIntensity=night?2.2:.85;
    if(halo)halo.visible=night;
  }
  setLight('day');
  return {group,setLight};
}
