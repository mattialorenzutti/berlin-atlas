import {DataTexture,DoubleSide,FrontSide,MeshLambertNodeMaterial,NearestFilter,
  LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,RedFormat} from 'three/webgpu';
import {Fn,If,vec2,vec3,texture,positionWorld,normalLocal,positionWorldDirection,
  mix,dot,smoothstep} from 'three/tsl';
import {night} from './night.js';

// An art-directed, low northwestern moon. Reuse the directional light,
// shadow map and environment probe so the disc and reflections agree.
export const moonlight={...night,dir:[-.408,.293,-.913],sun:0xa5caff,power:.53,
  sky:0x89a8de,ground:0x715d5d,fill:.5,horizon:0x454863,zenith:0x08132c};

function randomSequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// One small lookup per sky pixel. RG gives sub-cell position, B brightness
// and A colour temperature. The border leaves room for a soft point spread.
export function starField(){
  const size=88,stars=new Uint8Array(size*size*4);
  const random=randomSequence(715);
  for(let i=0;i<stars.length;i+=4){
    if(random()>.25)continue;
    stars[i]=36+random()*184;
    stars[i+1]=36+random()*184;
    stars[i+2]=24+231*random()**4;
    stars[i+3]=255*random();
  }
  const map=new DataTexture(stars,size,size);
  map.magFilter=map.minFilter=NearestFilter;
  map.generateMipmaps=false;
  map.needsUpdate=true;
  return map;
}

function starlight(ray,catalogue,pixel){
  // Equal-area hemisphere projection avoids a seam along north and keeps
  // the points fixed as the camera turns. Filter in angular screen pixels.
  const uv=ray.xz.div(ray.y.add(1).sqrt()).mul(.5).add(.5);
  const star=texture(catalogue,uv).level(0);
  const cells=catalogue.image.width;
  const delta=uv.mul(cells).fract().sub(star.rg);
  const radius=pixel.mul(cells*.51).mul(star.b.mul(.44).add(.67)).clamp(.022,.109);
  const intensity=delta.lengthSq().div(radius.pow2()).mul(-1.6).exp().mul(star.b);
  const hue=mix(vec3(.62,.78,1),vec3(1,.78,.53),star.a);
  return hue.mul(intensity.mul(1.18)).mul(smoothstep(.085,.51,ray.y));
}

// Moon and stars sit behind the clouds. The silver rims use the direct
// lighting integral, while the undersides pick up warm light from the city.
export function nightSky(volume,field,direction,horizon,zenith){
  const catalogue=starField();
  const ray=positionWorldDirection;
  const weights=volume.projection(ray);
  return Fn(()=>{
    const h=ray.y.max(0);
    const air=mix(horizon,zenith,h.mul(-5.6).exp().oneMinus()).toVar();
    const pixel=ray.fwidth().length().mul(.62).max(.0001).toVar();
    If(h.greaterThan(0),()=>{
      const delta=ray.sub(direction);
      const d2=dot(delta,delta);
      const radius=.0105;
      const halo=d2.mul(-15).exp();
      const corona=d2.mul(-390).exp().mul(.17).add(halo.mul(.042));
      const lunar=vec3(.64,.8,1);
      const stars=starlight(ray,catalogue,pixel).mul(d2.mul(-90).exp().oneMinus());
      const glow=smoothstep(0,.16,h);
      const clear=air.add(stars).add(lunar.mul(corona).mul(glow)).toVar();
      // Soft gibbous terminator and mottling only inside the lunar disc.
      // Its angular diameter is exaggerated for the wide walking lens.
      If(d2.lessThan(radius*radius*2),()=>{
        const disc=smoothstep(pixel.mul(-.6).add(radius),pixel.mul(.6).add(radius),d2.sqrt()).oneMinus();
        const z=d2.div(radius*radius).oneMinus().max(0).sqrt();
        const phase=smoothstep(-.08,.32,z.mul(.86).add(delta.x.mul(.48/radius)));
        const dust=texture(field,delta.xy.mul(5.6).add(vec2(.65,.12))).level(0).r;
        const face=smoothstep(.39,.66,dust).mul(.63).add(.25).mul(phase);
        clear.addAssign(vec3(1,.95,.83).mul(disc).mul(face));
      });
      const veil=h.mul(-4).exp();
      const base=mix(vec3(.014,.021,.044),vec3(.088,.067,.076),veil);
      const silver=weights.r.mul(.052).add(halo.mul(weights.b.mul(.17).add(weights.r.mul(.115))));
      const cloud=base.mul(weights.a).add(lunar.mul(silver)).add(weights.g.mul(.017));
      air.assign(clear.add(cloud.sub(clear.mul(weights.a)).mul(volume.fade(ray))));
    });
    return air;
  })();
}

// Filter window groups into broad, dim bands on distant streets. Only
// surveyed city shells use these texels. The landmarks have their own lamps.
function windowTile(){
  const size=128,data=new Uint8Array(size*size);
  const random=randomSequence(359);
  for(let row=0;row<size;row+=8)for(let col=0;col<size;col+=8){
    if(random()>.32)continue;
    const value=45+210*random()**2;
    for(let y=2;y<6;y++)for(let x=2;x<5;x++)data[(row+y)*size+col+x]=value;
  }
  const map=new DataTexture(data,size,size,RedFormat);
  map.wrapS=map.wrapT=RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function nightCity(){
  const windows=windowTile(),p=positionWorld;
  const amber=vec3(1,.54,.245);
  function facade(side){
    const wall=new MeshLambertNodeMaterial({color:0x929098,side});
    const along=p.x.mul(normalLocal.z).sub(p.z.mul(normalLocal.x));
    const uv=vec2(along.div(51.2),p.y.div(56)).toVarying();
    const vertical=normalLocal.y.abs().lessThan(.18).select(1,0);
    const bounce=p.y.max(0).mul(-.13).exp().mul(.023);
    const occupied=texture(windows,uv).r.mul(.58);
    wall.emissiveNode=amber.mul(occupied.add(bounce).mul(vertical));
    return wall;
  }
  const walls=facade(DoubleSide),boxes=facade(FrontSide);
  const roads=new MeshLambertNodeMaterial({color:0x393b48,side:DoubleSide,flatShading:true,depthWrite:false});
  const variation=p.x.mul(.036).sin().mul(p.z.mul(.043).cos()).mul(.013);
  roads.emissiveNode=amber.mul(variation.add(.024));
  return mesh=>{
    if(mesh.material.userData?.cityRoad)return roads;
    if(mesh.userData.cityShell && mesh.material.vertexColors)
      return mesh.material.side===DoubleSide?walls:boxes;
  };
}
