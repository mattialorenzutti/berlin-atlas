import * as THREE from 'three';

// Five one-metre flags per repeat. The relief is evaluated in the same
// tangent frame as the normal map, even when the hall is rotated.
const repeatM=5;
const fullRelief=6,endRelief=12;

// One texel per metre-wide flag, shared across the apron, square and crossing.
// R/G vary by stone. B/A carry broader mineral changes and wear that survive
// minification. Integer wave counts keep those channels periodic at the seam.
export const pavingSpan=256;
let variation;
export function pavingVariation(){
  if(variation)return variation;
  const n=pavingSpan,data=new Uint8Array(n*n*4);
  let seed=1741;
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
  const lots=Uint8Array.from({length:n*n/128},random);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=4*(j*n+i),x=i*2*Math.PI/n,y=j*2*Math.PI/n;
    const lot=lots[(j>>3)*(n/16)+(i>>4)];
    const vein=Math.sin(3*x+2*y+Math.sin(5*y))*Math.sin(4*y-x);
    data[k]=random();
    data[k+1]=random();
    data[k+2]=Math.round(76+.4*lot+48*vein+23*Math.sin(7*x-5*y));
    data[k+3]=Math.round(128+58*Math.sin(4*x-y)+37*vein+28*Math.cos(5*y));
  }
  variation=new THREE.DataTexture(data,n,n);
  variation.wrapS=variation.wrapT=THREE.RepeatWrapping;
  variation.generateMipmaps=true;
  variation.minFilter=THREE.LinearMipmapLinearFilter;
  variation.magFilter=THREE.LinearFilter;
  variation.needsUpdate=true;
  return variation;
}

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
    shader.uniforms.stoneVariation={value:pavingVariation()};
    shader.fragmentShader='uniform sampler2D stoneVariation;\n'+shader.fragmentShader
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
      const float cell=1./${pavingSpan.toFixed(1)};
      vec2 flag=mix(metres,floor(metres)+.5,fade);
      vec4 variation=textureGrad(stoneVariation,flag*cell,du*5.*cell,dv*5.*cell)-.5;
      float slab=variation.r*fade;
      float warmth=variation.g*fade;
      float aggregate=1.+.34*variation.b;
      vec4 properties=textureGrad(roughnessMap,stoneUV,du,dv);
      vec3 albedo=textureGrad(map,stoneUV,du,dv).rgb;
      // Soften the repeating mineral clouds once the scan is minified.
      vec3 stone=mix(sqrt(albedo),vec3(.40,.34,.28),.72*smoothstep(.035,.18,span));
      float joint=1.-smoothstep(.3,.7,properties.a);
      diffuseColor.rgb*=stone*vec3(1.15,1.19,1.22)*aggregate
        *(1.+.31*slab+vec3(.1,.017,-.09)*warmth)*(1.-.42*joint);
      #define vAoMapUv stoneUV
    `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(properties.g-.16+.16*slab+.15*joint+.13*variation.a,.39,.95);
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
