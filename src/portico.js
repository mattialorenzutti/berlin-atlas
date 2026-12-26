import * as THREE from 'three';

// Linear data, generated offline by scripts/bake_portico.py. Keep the rows
// of the light atlas separate even when the hall is seen from the air.
export async function loadPortico(){
  const loader=new THREE.TextureLoader();
  const maps=await Promise.allSettled(['travertine','bounce'].map(name=>
    loader.loadAsync(import.meta.env.BASE_URL+'materials/portico/'+name+'.png')));
  const failure=maps.find(result=>result.status==='rejected');
  if(failure){
    for(const map of maps)map.value?.dispose();
    throw failure.reason;
  }
  const [stone,light]=maps.map(map=>map.value);
  stone.wrapS=stone.wrapT=light.wrapS=THREE.RepeatWrapping;
  stone.anisotropy=16;
  stone.flipY=light.flipY=false;
  light.generateMipmaps=false;
  light.minFilter=THREE.LinearFilter;
  return {stone,light};
}

// Sample the first bounce in the local frame of the repeating 9 m bay.
// The atlas bands cover treads/landing, risers, shafts and plinths.
const indirect=`
  vec2 bay=vec2(mod(porticoPos.x+4.5,9.)-4.5,porticoPos.z-164.);
  #ifdef STEPS
    float band=porticoN.y>.5 ? 0. : 1.;
    float s=porticoPos.x/9.+.5;
    float t=band==0. ? (bay.y+5.)/20. : (bay.y-3.12)/11.88;
    float coverage=1.-smoothstep(75.,79.,abs(porticoPos.x));
  #else
    float s=atan(abs(bay.x)-1.85,bay.y)/6.2831853;
    #ifdef SHAFT
      float band=2., t=(porticoPos.y-8.)/28.;
    #else
      float band=3., t=(porticoPos.y-6.)/2.;
    #endif
    float coverage=front;
  #endif
  vec3 baked=texture2D(porticoBounce,vec2(s,(band+clamp(t,.5/64.,63.5/64.))*.25)).rgb;
  // Replace part of the uniform hemisphere fill by the locally visible sky.
  // Scale sun-lit stone by its diffuse reflectance and the receiver albedo.
  float openSky=mix(.35,1.,smoothstep(.01,.90,baked.r));
  float weight=coverage*(1.-smoothstep(300.,650.,length(vViewPosition)));
  reflectedLight.indirectDiffuse*=mix(1.,openSky,weight);
  reflectedLight.indirectDiffuse+=weight*diffuseColor.rgb*(
    porticoSun*(mix(baked.g,baked.b,porticoLate)+.075*(1.-openSky)));
`;

function variant(kind,original,maps,sun,late,bounce){
  const material=original?.clone()??new THREE.MeshStandardMaterial();
  // The packed grain supplies both the fine slopes and the roughness.
  // Retain the stair normals at block joints and the rear shaft finish.
  if(kind==='PLINTH')material.normalMap=maps.stone;
  if(kind==='STEPS')material.roughnessMap=null;
  if(bounce)material.portico={kind,maps};
  material.defines={...material.defines,[kind]:1};
  material.customProgramCacheKey=()=>`portico-${kind}-${bounce}`;
  material.onBeforeCompile=shader=>{
    original?.onBeforeCompile(shader);
    shader.uniforms.porticoStone={value:maps.stone};
    shader.uniforms.porticoBounce={value:maps.light};
    shader.uniforms.porticoSun=sun;
    shader.uniforms.porticoLate=late;
    const vary='varying vec3 porticoPos,porticoN;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      porticoPos=position;
      porticoN=normal;
    `);
    shader.fragmentShader=vary+`
      uniform sampler2D porticoStone,porticoBounce;
      uniform vec3 porticoSun;
      uniform float porticoLate;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float front=step(0.,porticoPos.z);
      // The tread UVs unfold over each nosing. Eight repeats close around
      // a shaft, with a separate phase for each column.
      #ifdef STEPS
        vec2 mineralUV=vNormalMapUv*vec2(2.63,1.05);
        // Offset each course without introducing a seam over the nosing.
        mineralUV.x+=.37*floor(vNormalMapUv.y*4.);
        float wear=smoothstep(.08,.28,fract(vNormalMapUv.y*4.));
      #elif defined(SHAFT)
        vec2 mineralUV=vNormalMapUv*vec2(2.,2.);
        float wear=0.;
      #else
        // Two courses of blocks under each circular drum.
        float course=floor(porticoPos.y);
        float across=vNormalMapUv.x+.5*course;
        vec2 mineralUV=vNormalMapUv+vec2(.41*course,.31*floor(porticoPos.x/9.+.5));
        vec2 joint=vec2(across,porticoPos.y);
        vec2 width=max(fwidth(joint),vec2(.0001));
        vec2 edge=abs(fract(joint+.5)-.5);
        vec2 seam=(1.-smoothstep(vec2(.001),width+vec2(.003),edge))*min(vec2(1.),vec2(.004)/width);
        float line=max(seam.x,seam.y)*(1.-abs(porticoN.y));
        float tone=rand(vec2(floor(across),course)/17.)-.5;
        diffuseColor.rgb*=(1.+tone*.085)*(1.-.36*line)*(.78+.22*smoothstep(6.,6.24,porticoPos.y));
        float wear=0.;
      #endif
      vec3 mineral=texture2D(porticoStone,mineralUV).rgb;
      float detail=front*(1.-smoothstep(.012,.11,max(fwidth(mineralUV.x),fwidth(mineralUV.y))));
      float bed=mineral.b-.55;
      diffuseColor.rgb*=1.+vec3(1.15,1.36,1.6)*bed*detail;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      #ifdef STEPS
        roughnessFactor=.68;
      #endif
      roughnessFactor=mix(roughnessFactor,clamp(.62-.36*bed-.10*wear,.38,.90),detail);
    `).replace('#include <normal_fragment_maps>',`
      #ifndef PLINTH
        #include <normal_fragment_maps>
      #endif
      normal=normalize(normal+tbn*vec3((mineral.rg-.5)*2.5*detail,0.));
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      ${bounce ? indirect : ''}
    `);
  };
  return material;
}

// Store pristine shaders before the lighting and AO passes wrap them.
// A/B switches only change the lit material, never the scene or shadows.
export function porticoFinishes(){
  const entries=[];
  const sun={value:new THREE.Color()},late={value:0};
  const stoneTint=new THREE.Color(1,.82,.64);
  function register(kind,source){
    const base=source.sunlit;
    const original=base?.clone();
    if(original)original.onBeforeCompile=base.onBeforeCompile;
    entries.push({kind,source,base,original});
  }
  function install(maps){
    for(const entry of entries){
      const {kind,original}=entry;
      entry.stone=variant(kind,original,maps,sun,late,false);
      entry.bounce=variant(kind,original,maps,sun,late,true);
    }
    let previous;
    return (mode,setting)=>{
      if(mode==='base' && previous===mode)return;
      previous=mode;
      late.value=Number(setting==='late');
      sun.value.set(setting==='night' ? 0x91b5fb : late.value ? 0xffbd80 : 0xfff3db)
        .multiply(stoneTint).multiplyScalar(setting==='night' ? .035 : late.value ? .72 : .60);
      for(const entry of entries){
        const {source,base}=entry;
        source.sunlit=entry[mode];
        if(mode!=='base')source.sunlit.color.copy(base?.color??source.userData.stoneColor);
      }
    };
  }
  return {register,install};
}
