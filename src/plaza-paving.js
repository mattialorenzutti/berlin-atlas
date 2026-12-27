import * as THREE from 'three';

// Five one-metre flags per repeat. The relief is evaluated in the same
// tangent frame as the normal map, even when the hall is rotated.
const repeatM=5;
const fullRelief=6,endRelief=12;
const trace=`
  float distanceM=length(vViewPosition);
  if(distanceM<${endRelief.toFixed(1)}){
    float relief=1.-smoothstep(${fullRelief.toFixed(1)},${endRelief.toFixed(1)},distanceM);
    vec3 ray=(vViewPosition/distanceM)*tbn;
    // Move from the top of the stone down to the first intersection.
    // The scan's upper surface is at ~0.8. Clamp oblique offsets and
    // use the original footprint throughout the non-uniform search.
    float layers=ceil(mix(20.,10.,clamp(ray.z,0.,1.)));
    vec2 delta=-ray.xy/max(ray.z,.16)*(.025 / ${repeatM.toFixed(1)})*relief;
    float mip=max(0.,log2(1024.*max(length(du),length(dv)))-.7);
    float previous=.8-textureLod(roughnessMap,stoneUV,mip).a;
    if(previous>0.){
      for(int i=1;i<=20;i++){
        float t=float(i)/layers;
        float gap=.8-textureLod(roughnessMap,stoneUV+t*delta,mip).a-t;
        if(gap<=0.){
          float hit=(float(i-1)+previous/(previous-gap))/layers;
          stoneUV+=hit*delta;
          break;
        }
        previous=gap;
      }
    }
  }
`;

function finish(source,map,normalMap,surface,parallax){
  const {color,vertexColors,polygonOffset,polygonOffsetFactor,polygonOffsetUnits}=source;
  const lit=new THREE.MeshStandardMaterial({
    map,normalMap,roughnessMap:surface,aoMap:surface,
    color,vertexColors,polygonOffset,polygonOffsetFactor,polygonOffsetUnits
  });
  lit.userData.granite=parallax?'parallax':'pbr';
  lit.customProgramCacheKey=()=>parallax?'granite-pom':'granite-pbr';
  lit.onBeforeCompile=shader=>{
    // Build Three's tangent frame from the original metre UVs before
    // shifting any sample. This also works on the cut-out civic floor.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <normal_fragment_begin>','')
      .replace('#include <map_fragment>',`
      #include <normal_fragment_begin>
      vec2 stoneUV=vMapUv;
      vec2 du=dFdx(stoneUV),dv=dFdy(stoneUV);
      vec2 footprint=fwidth(stoneUV)*${repeatM.toFixed(1)};
      ${parallax ? trace : ''}
      // Fade slab tint as individual flags become smaller than a pixel.
      vec2 metres=(stoneUV-vec2(.095,0.))*${repeatM.toFixed(1)};
      float span=max(footprint.x,footprint.y);
      float fade=1.-smoothstep(.12,.65,span);
      vec2 flag=floor(metres);
      float slab=(fract(sin(dot(flag,vec2(127.1,311.7)))*43758.5453)-.5)*fade;
      float warmth=(fract(sin(dot(flag+17.,vec2(127.1,311.7)))*43758.5453)-.5)*fade;
      // Broad changes in aggregate remain visible after the flags blend.
      vec2 wear=(vMapUv-vec2(.095,.8))*${repeatM.toFixed(1)};
      float aggregate=1.+.037*sin(dot(wear,vec2(.081,.049)))*sin(dot(wear,vec2(-.032,.091)))
        +.019*sin(dot(wear,vec2(.174,-.117)));
      vec4 properties=textureGrad(roughnessMap,stoneUV,du,dv);
      vec3 albedo=textureGrad(map,stoneUV,du,dv).rgb;
      // Soften the repeating mineral clouds once the scan is minified.
      vec3 stone=mix(sqrt(albedo),vec3(.40,.34,.28),.72*smoothstep(.035,.18,span));
      float joint=1.-smoothstep(.3,.7,properties.a);
      diffuseColor.rgb*=stone*vec3(1.15,1.19,1.22)*aggregate
        *(1.+.31*slab+vec3(.1,.017,-.09)*warmth)*(1.-.42*joint);
      #define vAoMapUv stoneUV
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(properties.g-.2+.19*slab+.12*joint,.34,.95);
    `).replace('#include <normal_fragment_maps>',`
      vec3 stoneNormal=textureGrad(normalMap,stoneUV,du,dv).xyz*2.-1.;
      stoneNormal.xy*=1.65*fade;
      normal=normalize(tbn*stoneNormal);
    `);
  };
  return lit;
}

// The existing meshes already follow the square's inlays, gardens and
// expansion joints. Only their lit finishes change, with one set of maps.
export function plazaPaving(sources,map,normalMap,surface){
  for(const texture of [map,normalMap,surface]){
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.repeat.set(1/repeatM,-1/repeatM);
    // Align the first scanned joint with x=0 and keep the portico phase.
    texture.offset.set(.095,.8);
    texture.anisotropy=16;
    texture.colorSpace=texture===map ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    texture.needsUpdate=true;
  }
  const variants=sources.map(source=>({
    source,base:source.sunlit,
    pbr:finish(source,map,normalMap,surface,false),
    parallax:finish(source,map,normalMap,surface,true)
  }));
  let active;
  return (mode,cameraY)=>{
    // Skip the entire tracing shader when every floor point is out of range.
    const next=mode==='parallax' && cameraY>=endRelief+.54 ? 'pbr' : mode;
    if(next===active)return;
    active=next;
    for(const variant of variants)variant.source.sunlit=variant[next];
  };
}

export async function loadPaving(renderer,sources){
  const {KTX2Loader}=await import('three/addons/loaders/KTX2Loader.js');
  // Babylon uploads raw pixels. Ask Basis for portable RGBA8 instead
  // of selecting a hardware-specific compressed block format.
  const loader=new KTX2Loader().detectSupport(renderer??{extensions:{has:()=>false}}).setWorkerLimit(2);
  try{
    const files=['color','normal','surface'];
    // Let all workers finish before disposing the pool, even on a missing map.
    const loaded=await Promise.allSettled(files.map(name=>loader.loadAsync(
      import.meta.env.BASE_URL+'materials/granite-04/'+name+'.ktx2')));
    const failure=loaded.find(result=>result.status==='rejected');
    if(failure){
      for(const {value} of loaded)value?.dispose();
      throw failure.reason;
    }
    const maps=loaded.map(result=>result.value);
    if(renderer)return plazaPaving(sources,...maps);
    try{
      const raw=maps.map(texture=>{
        const {data,width,height}=texture.mipmaps[0];
        if(texture.format!==THREE.RGBAFormat || data.byteLength!==width*height*4)
          throw new Error('Expected RGBA8 paving scan');
        const map=new THREE.DataTexture(data,width,height);
        map.generateMipmaps=true;
        map.minFilter=THREE.LinearMipmapLinearFilter;
        map.magFilter=THREE.LinearFilter;
        return map;
      });
      return plazaPaving(sources,...raw);
    }finally{
      for(const texture of maps)texture.dispose();
    }
  }finally{
    loader.dispose();
  }
}
