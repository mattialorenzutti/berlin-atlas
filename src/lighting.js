import {poolPass} from './reflecting-pool.js';
import {SunLight} from 'three/addons/lights/SunLight.js';
import {bakeLampLight,lampBounds} from './lamp-shadows.js';
import {applyNight,night} from './night.js';
import {skyProbe,plazaWeight} from './plaza-light.js';
import {ambientOcclusion} from './occlusion.js';
import * as THREE from 'three';

// Art-directed light, not a sun-position or insolation study.
const presets={night,
  day:{dir:[.68,1,.6],sun:0xfff3db,power:3.15,sky:0xd8e8ff,ground:0xd6bcaa,fill:1.74,horizon:0xe0e8ed,zenith:0x669ed0},
  late:{dir:[-1,.43,.48],sun:0xffbd80,power:3.65,sky:0xadc5ff,ground:0xd5ac9e,fill:1.43,horizon:0xffd7aa,zenith:0x778dc5}
};

export function lighting(scene,renderer,roots,compact,precincts,square){
  const pavement={value:null};
  const ao=ambientOcclusion();
  const nightLevel={value:0};
  const grade={value:0},graded=new WeakSet();
  // A soft shoulder retains colour in bright masonry and metal glints.
  function finishLight(material){
    if(graded.has(material))return;
    graded.add(material);
    const build=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-plaza-light-'+(material.userData.nightKind || 'surface');
    material.onBeforeCompile=function(shader,renderer){
      build.call(this,shader,renderer);
      applyNight(shader,nightLevel,material.userData.nightKind,pavement,lampBounds);
      shader.uniforms.plazaGrade=grade;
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
  const haze=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),
    new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,
      uniforms:{horizon:{value:background},zenith:{value:new THREE.Color()},
        solar:{value:new THREE.Vector3()},glow:{value:new THREE.Color()},amount:{value:0}},
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 ray;
        uniform vec3 horizon,zenith,solar,glow;
        uniform float amount;
        void main(){
          vec3 v=normalize(ray);
          float sunAngle=max(dot(v,solar),0.);
          float altitude=mix(smoothstep(-.05,.62,v.y),1.-exp(-3.1*max(v.y,0.)),amount);
          vec3 sky=mix(horizon,zenith,altitude);
          float halo=.23*pow(sunAngle,9.)+.39*pow(sunAngle,175.);
          float disc=smoothstep(.99995,.99999,sunAngle);
          gl_FragColor=vec4(sky+amount*glow*(halo+disc),1.);
          #include <colorspace_fragment>
        }`
    }));
  haze.renderOrder=-100;
  haze.visible=false;
  // Two blended cascades in one horizontal atlas. Keep the mobile
  // footprint close to the old single 1024² map, including on tablets.
  const mobile=compact || globalThis.matchMedia?.('(pointer: coarse)').matches;
  const size=Math.min(mobile ? 768 : 1536,Math.floor((renderer.capabilities?.maxTextureSize??4096)/2));
  sun.castShadow=true;
  sun.shadow.mapSize.set(size,size);
  sun.shadow.normalBias=mobile ? .11 : .075;
  sun.shadow.bias=mobile ? -.00012 : -.00007;
  sun.shadow.radius=1.25;
  sun.shadow.camera.near=1;
  sun.shadow.autoUpdate=false;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  scene.add(sun,sky,haze);
  sun.visible=sky.visible=false;
  let reflect;
  if(square){
    const objects=[sun,sky,haze,precincts,...square.reflectors];
    precincts.getObjectByName('Große Halle · exterior').traverse(obj=>{
      if(obj.isMesh)objects.push(obj);
    });
    reflect=poolPass(renderer,scene,square.water,objects,compact);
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

  let lastKey='',lastLayout='';
  const direction=sun.position;
  const probes=new Map();
  const hdr=renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float');
  function render(camera,target,setting,occlusion=false,plaza=false,breezeOnly=false,civic=false){
    nightLevel.value=setting==='night'?(civic?2:1):0;
    if(nightLevel.value===2 && precincts && !pavement.value)pavement.value=bakeLampLight(precincts,compact);
    const preset=presets[setting];
    reflect?.setActive(civic && preset);
    if(!preset){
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
    atmosphere.solar.value.copy(direction);
    atmosphere.glow.value.set(preset===night?0:preset.sun);
    atmosphere.amount.value=weight;
    grade.value=weight;
    sky.intensity*=.79;
    sun.intensity*=.915;
    const strength=occlusion ? 1-THREE.MathUtils.smoothstep(distance,3200,4800) : 0;
    // Stable close range, then extend coverage continuously for aerial views.
    // SunLight fits both slices to the view and snaps them to the texel grid.
    const reach=THREE.MathUtils.clamp(distance*1.65,mobile ? 440 : 560,4800);
    sun.shadow.camera.far=reach;
    // A cached atlas is valid only for the same camera pose and projection.
    const key=[setting,reach,...camera.position,...camera.quaternion,...camera.projectionMatrix.elements].join('/');
    const saved=[];
    let layout='';
    // Tiles arrive asynchronously. Never retain displaced or evicted meshes.
    for(const root of roots)root.traverseVisible(obj=>{
      if(!obj.isMesh || obj.material.transparent ||
         !(obj.material.isMeshBasicMaterial || obj.material.sunlit))return;
      const caster=!obj.userData.receiveOnly && !obj.userData.noSunCast;
      if(caster)layout+=obj.id+'-'+obj.geometry.id+'-'+(obj.count??1)+'-'+(obj.instanceMatrix?.version??obj.geometry.index?.version??0)+',';
      saved.push([obj,obj.material,obj.castShadow,obj.receiveShadow]);
      obj.material=lit(obj.material,obj.userData.bays);
      if(obj.material.isMeshStandardMaterial && hdr){
        if(!probes.has(setting))probes.set(setting,skyProbe(preset,compact));
        obj.material.envMap=probes.get(setting);
        obj.material.envMapIntensity=weight*(setting==='day' ? .48 : .38);
      }
      finishLight(obj.material);
      ao.prepare(obj.material);
      obj.castShadow=obj.material.depthWrite && caster;
      obj.receiveShadow=true;
    });
    if(key!==lastKey || layout!==lastLayout){
      sun.shadow.needsUpdate=true;
      lastKey=key;
      lastLayout=layout;
    }
    try{
      // Leaves are excluded from the opaque depth pass. With a stationary
      // camera the breeze can reuse that pass and the cached shadow map.
      const captured=civic && reflect?.capture(camera,preset,setting,()=>ao.capture(renderer,scene,camera,saved,0));
      if(captured || !breezeOnly)ao.capture(renderer,scene,camera,saved,strength);
      renderer.render(scene,camera);
    }
    finally{
      for(const [obj,material,cast,receive] of saved){
        obj.material=material;
        obj.castShadow=cast;
        obj.receiveShadow=receive;
      }
    }
  }
  return render;
}
