import {ARCH,AXIS_ANGLE} from './alignment.js';
import {atmosphericSky,lightPass} from './atmosphere.js';
import {cloudBase,cloudSpan,cloudDrift} from './cloud-field.js';
import {poolPass} from './reflecting-pool.js';
import {waterwayPass} from './webgl-waterways.js';
import {SunLight} from 'three/addons/lights/SunLight.js';
import {bakeLampLight,lampBounds} from './lamp-shadows.js';
import {applyNight,night} from './night.js';
import {skyProbe,plazaWeight,interiorLevel} from './plaza-light.js';
import {ambientOcclusion} from './occlusion.js';
import {aggregate} from './road-finish.js';
import {meadowMap} from './meadow.js';
import * as THREE from 'three';

// Supersample standard-density screens. Bound the total MSAA, depth and
// post-processing allocation on high-density panels and ultrawide displays.
export function renderRatio(width,height,dpr,touch,limit,detail=false){
  const pixels=touch?(detail?1900000:1400000):3840*2160;
  if(touch)dpr=Math.min(dpr,detail?2.5:2);
  return Math.min(Math.max(1.5,dpr),Math.sqrt(pixels/(width*height)),limit/Math.max(width,height));
}

// Extend the mobile horizon only along the avenue. Blend the haze at
// the edges of the corridor so turning away never pops the skyline.
export function avenueHorizon(position,target,far){
  const dx=ARCH.x-position.x,dz=ARCH.z-position.z;
  const along=dx*Math.sin(AXIS_ANGLE)+dz*Math.cos(AXIS_ANGLE);
  const offset=Math.abs(dx*Math.cos(AXIS_ANGLE)-dz*Math.sin(AXIS_ANGLE));
  const reach=Math.min(7000,along*1.75);
  if(reach<=far || offset>=180)return far;
  const vx=target.x-position.x,vz=target.z-position.z;
  const facing=(vx*dx+vz*dz)/(Math.hypot(dx,dz)*Math.max(.001,Math.hypot(vx,vz,target.y-position.y)));
  const weight=THREE.MathUtils.smoothstep(facing,.1,.72)*
    (1-THREE.MathUtils.smoothstep(offset,80,180));
  return THREE.MathUtils.lerp(far,reach,weight);
}

// Art-directed light. Trade some broad fill for a stronger key while keeping
// the pale stone in sunlight close to its previous exposure. Cool open shade
// and warmer ground bounce separate the two sides of a street.
export const presets={night,
  day:{dir:[.79,.91,.54],sun:0xfff1d5,power:3.78,sky:0xcbe2ff,ground:0xd1b093,fill:1.26,horizon:0xcedfea,zenith:0x669ed0},
  late:{dir:[-1,.43,.48],sun:0xffbd80,power:3.78,sky:0xaccaff,ground:0xd9aa95,fill:1.19,horizon:0xffc99e,zenith:0x778dc5}
};

// Approximate sky visibility at street level. Vertex height is already
// in metres for detail tiles, and comes from the instance for overview boxes.
function cityShell(options){
  const material=new THREE.MeshLambertMaterial(options);
  material.onBeforeCompile=shader=>{
    const varying='varying vec3 vCityShade;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float heightM = position.y;
      #ifdef USE_INSTANCING
        heightM = (instanceMatrix * vec4(position, 1.)).y;
      #endif
      float wall = mix(.44, .8, clamp(heightM / 20., 0., 1.));
      // A stable, illustrative slate-to-clay palette for flat roofs.
      vec3 slate = mix(vec3(.59,.68,.79), vec3(1.15,.91,.78), fract(heightM*.73));
      vCityShade = mix(vec3(1.05,1.,.93)*wall, slate, smoothstep(.12, .85, abs(normal.y)));
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb *= vCityShade;
    `);
  };
  return material;
}

// The ground spans the whole city. Reuse the aggregate generator at a
// coarser scale and lower contrast so it reads as weathered hardstanding.
function cityGround(geometry){
  const pixels=aggregate(256);
  for(let i=0;i<pixels.length;i+=4)for(let j=i;j<i+3;j++)pixels[j]=96+(pixels[j]>>1);
  const map=new THREE.DataTexture(pixels,256,256);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(geometry.parameters.width/128,geometry.parameters.height/128);
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  return new THREE.MeshLambertMaterial({color:0x68686a,map,depthWrite:false});
}

// Project the field in metres directly from the surveyed positions. All
// park tiles share a phase without adding another vertex buffer to Berlin.
function cityPark(options,map){
  const material=new THREE.MeshLambertMaterial({...options,map});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      'vMapUv=(mapTransform*vec3(position.x,-position.z,1.)).xy;');
  };
  return material;
}

// The overview and surveyed walls carry different fixed light directions
// in their vertex colours. Leave those intact for the diagram and night.
// Each renderer prepares its own materials for its shadow and AO passes.
export function cityDaylight(shell=cityShell,park=cityPark){
  const boxes=shell({color:0x98989a});
  const walls=shell({color:boxes.color,side:THREE.DoubleSide});
  const roads=new THREE.MeshLambertMaterial({color:0x3b4149,side:THREE.DoubleSide,flatShading:true,depthWrite:false});
  let ground,green;
  return mesh=>{
    if(mesh.userData.cityGround)return ground??=cityGround(mesh.geometry);
    if(mesh.material.userData?.cityRoad)return roads;
    if(mesh.material.userData?.cityPark)return green??=park({
      color:0x45634a,side:THREE.DoubleSide,flatShading:true,depthWrite:false
    },meadowMap());
    // Compare replaces the vertex-coloured material with a solid coral one.
    if(mesh.userData.cityShell && mesh.material.vertexColors)
      return mesh.material.side===THREE.DoubleSide?walls:boxes;
  };
}

export function isAppleTouch(device){
  return /iPhone|iPad|iPod/.test(device?.userAgent) ||
    (/Macintosh/.test(device?.userAgent) && device.maxTouchPoints>1);
}

export function lighting(scene,renderer,roots,compact,precincts,square){
  const city=cityDaylight();
  const pavement={value:null};
  const ao=ambientOcclusion();
  const nightLevel={value:0},interior={value:new THREE.Vector2()};
  const grade={value:0},graded=new WeakSet();
  // A soft shoulder retains colour in bright masonry and metal glints.
  function finishLight(material){
    if(graded.has(material))return;
    graded.add(material);
    const build=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-plaza-light-'+(material.userData.nightKind || 'surface');
    material.onBeforeCompile=function(shader,renderer){
      build.call(this,shader,renderer);
      applyNight(shader,nightLevel,material.userData.nightKind,pavement,lampBounds,interior);
      shader.uniforms.plazaGrade=grade;
      shader.uniforms.skyField=haze.material.uniforms.noiseMap;
      shader.uniforms.drift=haze.material.uniforms.drift;
      shader.uniforms.sunDir=haze.material.uniforms.solar;
      // Project a broad penumbra onto walls and paving in the same world
      // space as the reflected view. Preserve skylight and lamp illumination.
      shader.fragmentShader='uniform sampler2D skyField; uniform vec3 sunDir; uniform vec2 drift;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        if(atlasNight<.5){
          vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
          vec2 sheet=pos.xz+sunDir.xz*(${cloudBase}.0-pos.y)/max(.2,sunDir.y);
          float cover=textureLod(skyField,drift+sheet/${cloudSpan}.0,4.).a;
          float direct=1.-.31*smoothstep(.51,.72,cover);
          reflectedLight.directDiffuse*=direct;
          reflectedLight.directSpecular*=direct;
        }
      `);
      shader.fragmentShader='uniform float plazaGrade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        float excess=max(peak-.65,0.);
        float rolloff=(.65+.35*excess/(.35+excess))/max(peak,.001);
        outgoingLight*=mix(1.,min(1.,rolloff),plazaGrade);
        #include <opaque_fragment>
      `);
    };
  }
  const sun=new SunLight();
  const sky=new THREE.HemisphereLight();
  const original=scene.background;
  const background=new THREE.Color();
  const haze=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),atmosphericSky(background));
  let post,motionPost;
  haze.renderOrder=-100;
  haze.frustumCulled=false;
  haze.visible=false;
  // Both cascades share one horizontal texture. Leave room for both
  // tiles on GPUs whose texture limit is below the requested width.
  const mobile=compact || globalThis.matchMedia?.('(pointer: coarse)').matches;
  // On iOS the hardware comparison sampler can report every sun cascade
  // as occluded. Read the depth directly in both the scene and shaft pass.
  const manualDepth=mobile && isAppleTouch(globalThis.navigator);
  const size=Math.min(manualDepth ? 1536 : mobile ? 1024 : 3072,Math.floor((renderer.capabilities?.maxTextureSize??8192)/2));
  sun.castShadow=true;
  sun.shadow.mapSize.set(size,size);
  sun.shadow.normalBias=mobile ? .075 : .045;
  sun.shadow.bias=manualDepth ? -.00048 : mobile ? -.00007 : -.00004;
  sun.shadow.radius=1.25;
  sun.shadow.camera.near=1;
  sun.shadow.autoUpdate=false;
  renderer.shadowMap.type=manualDepth?THREE.BasicShadowMap:THREE.PCFShadowMap;
  scene.add(sun,sky,haze);
  const waterways=waterwayPass(renderer,scene,sun,sky,haze,mobile);
  sun.visible=sky.visible=false;
  let reflect;
  if(square){
    // The district mesh includes the continuous subfloor. Seen from below
    // the water it hides the sky, so reflect the elevations separately.
    const objects=[sun,sky,haze,...square.reflectors];
    precincts.getObjectByName('Große Halle · exterior').traverse(obj=>{
      if(obj.isMesh)objects.push(obj);
    });
    reflect=poolPass(renderer,scene,square.water,objects,mobile);
  }
  const ordinary=new WeakMap(),bays=new WeakMap();
  // Existing colours contain directional shading. Compress that contrast
  // before applying the new sun, keeping dark trim and material variation.
  function lit(source,isBay){
    const cache=isBay?bays:ordinary;
    if(source.sunlit)return source.sunlit;
    if(!cache.has(source)){
      const material=new THREE.MeshLambertMaterial({
        map:source.map,vertexColors:source.vertexColors,side:source.side,
        polygonOffset:source.polygonOffset,polygonOffsetFactor:source.polygonOffsetFactor,
        polygonOffsetUnits:source.polygonOffsetUnits,
        depthWrite:source.depthWrite,flatShading:!source.depthWrite
      });
      if(source.vertexColors)material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.5);
        `);
      };
      if(isBay)material.userData.nightKind='bays';
      cache.set(source,material);
    }
    const material=cache.get(source);
    material.color.copy(source.color);
    return material;
  }

  let lastKey='',lastLayout='',lastSetting;
  const shadowPosition=new THREE.Vector3(),shadowRotation=new THREE.Quaternion();
  let shadowReach,shadowAspect,shadowFov;
  const direction=sun.position;
  const probes=new Map();
  const hdr=renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float');
  function render(camera,target,setting,occlusion=false,plaza=false,breezeOnly=false,civic=false,rays=true,print=false,moving=false,motionScale=mobile ? .75 : 1,quality=1,time=0){
    const fast=moving && (mobile || motionScale<1);
    const scale=fast ? motionScale : 1;
    interior.value.set(interiorLevel(setting,civic),Number(civic));
    nightLevel.value=setting==='night'?(civic?2:1):0;
    if(nightLevel.value===2 && precincts && !pavement.value)pavement.value=bakeLampLight(precincts,compact);
    const preset=presets[setting];
    reflect?.setActive(civic && preset);
    if(!preset){
      post?.dispose();
      post=null;
      motionPost?.dispose();
      motionPost=null;
      lastKey='';
      haze.visible=sun.visible=sky.visible=renderer.shadowMap.enabled=false;
      scene.background=original;
      scene.fog.color.copy(original);
      renderer.render(scene,camera);
      return;
    }
    haze.visible=true;
    haze.position.copy(camera.position);
    haze.material.uniforms.zenith.value.set(preset.zenith);
    scene.background=background.set(preset.horizon);
    scene.fog.color.copy(background);
    sun.visible=sky.visible=renderer.shadowMap.enabled=true;
    sky.color.set(preset.sky);
    sky.groundColor.set(preset.ground);
    sky.intensity=preset.fill;
    sun.color.set(preset.sun);
    sun.intensity=preset.power;
    const distance=camera.position.distanceTo(target);
    const weight=plaza ? plazaWeight(target,distance) : 0;
    direction.fromArray(preset.dir).normalize();
    const atmosphere=haze.material.uniforms;
    cloudDrift(atmosphere.drift.value,time);
    atmosphere.solar.value.copy(direction);
    atmosphere.glow.value.set(preset===night?0:preset.sun);
    atmosphere.evening.value=Number(setting==='late');
    atmosphere.dark.value=Number(setting==='night');
    grade.value=weight;
    const daylight=setting==='night'?0:weight;
    sky.intensity*=.79-.085*daylight;
    sun.intensity*=.915+.045*daylight;
    const strength=occlusion && !fast ? 1-THREE.MathUtils.smoothstep(distance,3200,4800) : 0;
    // Stable close range, then extend coverage continuously for aerial views.
    // SunLight fits both slices to the view and snaps them to the texel grid.
    const reach=THREE.MathUtils.clamp(distance*1.65,440-105*weight,4800);
    // The two cascades share one normal bias. Scale it with the projected
    // footprint for distant roofs, but keep contact at the base of posts.
    const aerialBias=THREE.MathUtils.smoothstep(distance,280,1000)*Math.min(2,1.45*distance/size);
    sun.shadow.normalBias=(mobile?.075:.045)*(1-.22*weight)+aerialBias;
    sun.shadow.camera.far=reach;
    // During short gestures reuse world-space shadows within a small pose
    // tolerance. Refit on stops, scene changes and larger camera movements.
    // Map drags translate both camera and focus. Reuse the atlas over a
    // small fraction of the view, then refit exactly on the settled frame.
    const tolerance=mobile ? Math.max(1.5,distance*.022) : 1.5;
    const reuse=moving && lastKey && lastSetting===setting &&
      Math.abs(reach-shadowReach)<4 && shadowAspect===camera.aspect &&
      Math.abs(camera.fov-shadowFov)<1 && shadowPosition.distanceToSquared(camera.position)<tolerance*tolerance &&
      shadowRotation.angleTo(camera.quaternion)<.035;
    const key=[setting,reach,...camera.position,...camera.quaternion,...camera.projectionMatrix.elements].join('/');
    const saved=[],water=[];
    let layout='';
    // Tiles arrive asynchronously. Never retain displaced or evicted meshes.
    for(const root of roots)root.traverseVisible(obj=>{
      if(obj.isMesh && obj.userData.waterKind){
        water.push([obj,obj.material,obj.receiveShadow]);
        obj.receiveShadow=true;
        obj.material=waterways.surface(obj);
        return;
      }
      if(!obj.isMesh || obj.material.transparent ||
         !(obj.material.isMeshBasicMaterial || obj.material.sunlit))return;
      const caster=!obj.userData.receiveOnly && !obj.userData.noSunCast;
      if(caster)layout+=obj.id+'-'+obj.geometry.id+'-'+(obj.count??1)+'-'+(obj.instanceMatrix?.version??obj.geometry.index?.version??0)+',';
      saved.push([obj,obj.material,obj.castShadow,obj.receiveShadow]);
      obj.material=(setting!=='night' && city(obj)) || lit(obj.material,obj.userData.bays);
      if(obj.material.isMeshStandardMaterial && hdr){
        if(!probes.has(setting))probes.set(setting,skyProbe(preset,compact));
        obj.material.envMap=probes.get(setting);
        // Roads continue beyond the plaza. Keep a little reflected sky at
        // grazing angles without brightening unrelated buildings or night.
        const light=weight*(setting==='day' ? .48 : .38);
        obj.material.envMapIntensity=obj.material.userData.asphalt && !nightLevel.value
          ? Math.max(light,setting==='day' ? .12 : .10) : light;
      }
      if(obj.name==='Bronze trim' && obj.parent?.name==='Große Halle · exterior' && obj.material.isMeshStandardMaterial)
        obj.material.userData.nightKind='hallBronze';
      finishLight(obj.material);
      ao.prepare(obj.material);
      obj.castShadow=obj.material.depthWrite && caster;
      obj.receiveShadow=true;
    });
    if((!reuse && key!==lastKey) || layout!==lastLayout){
      shadowPosition.copy(camera.position);
      shadowRotation.copy(camera.quaternion);
      shadowReach=reach;
      shadowAspect=camera.aspect;
      shadowFov=camera.fov;
      lastSetting=setting;
      sun.shadow.needsUpdate=true;
      lastKey=key;
      lastLayout=layout;
    }
    try{
      // Leaves are excluded from the opaque depth pass. With a stationary
      // camera the breeze can reuse that pass and the cached shadow map.
      const disableAO=()=>ao.capture(renderer,scene,camera,saved,0);
      const captured=civic && reflect?.capture(camera,preset,setting,disableAO,scale);
      const riverView=waterways.capture(camera,saved,setting,breezeOnly,disableAO,scale);
      if(captured || riverView || !breezeOnly)ao.capture(renderer,scene,camera,saved,strength,moving);
      if(renderer.isWebGLRenderer){
        // Keep both targets alive so touch gestures don't reallocate framebuffers.
        if(fast){
          motionPost??=lightPass(renderer,sun,true,false,true);
          motionPost.render(scene,camera,setting,print,scale);
        }else{
          if(post?.rays!==rays){
            post?.dispose();
            post=lightPass(renderer,sun,mobile,rays);
          }
          post.render(scene,camera,setting,print);
        }
      }else renderer.render(scene,camera);
    }
    finally{
      for(const [mesh,material,receive] of water){
        mesh.material=material;
        mesh.receiveShadow=receive;
      }
      for(const [obj,material,cast,receive] of saved){
        obj.material=material;
        obj.castShadow=cast;
        obj.receiveShadow=receive;
      }
    }
  }
  return render;
}
