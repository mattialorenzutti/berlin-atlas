import {bakeLampLight,lampBounds} from './lamp-shadows.js';
import {applyNight,night} from './night.js';
import {skyProbe,plazaWeight} from './plaza-light.js';
import {ambientOcclusion} from './occlusion.js';
import * as THREE from 'three';

// Art-directed light, not a sun-position or insolation study.
const presets={night,
  day:{plaza:[.68,1,.6],sun:0xfff3db,power:3.15,sky:0xd8e8ff,ground:0xd6bcaa,fill:1.74,dir:[.68,1,-.37],horizon:0xe0e8ed,zenith:0x669ed0},
  late:{plaza:[-1,.43,.48],sun:0xffbd80,power:3.65,sky:0xadc5ff,ground:0xd5ac9e,fill:1.43,dir:[1,.48,.42],horizon:0xffd7aa,zenith:0x778dc5}
};

export function lighting(scene,renderer,roots,compact,precincts){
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
  const sun=new THREE.DirectionalLight();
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
  const size=compact ? 1024 : 2048;
  sun.castShadow=true;
  sun.shadow.mapSize.set(size,size);
  sun.shadow.normalBias=.13;
  sun.shadow.bias=-.00012;
  sun.shadow.radius=1.6;
  sun.shadow.camera.near=1;
  sun.shadow.camera.far=1700;
  sun.shadow.autoUpdate=false;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  scene.add(sun,sun.target,sky,haze);
  sun.visible=sky.visible=false;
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
  const direction=new THREE.Vector3(),localSun=new THREE.Vector3();
  const probes=new Map();
  const hdr=renderer.extensions?.has('EXT_color_buffer_float') || renderer.extensions?.has('EXT_color_buffer_half_float');
  function render(camera,target,setting,occlusion=false,plaza=false,breezeOnly=false,civic=false){
    nightLevel.value=setting==='night'?(civic?2:1):0;
    if(nightLevel.value===2 && precincts && !pavement.value)pavement.value=bakeLampLight(precincts,compact);
    const preset=presets[setting];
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
    direction.fromArray(preset.dir).lerp(localSun.fromArray(preset.plaza),weight).normalize();
    const atmosphere=haze.material.uniforms;
    atmosphere.solar.value.copy(direction);
    atmosphere.glow.value.set(preset===night?0:preset.sun);
    atmosphere.amount.value=weight;
    grade.value=weight;
    sky.intensity*=1-.21*weight;
    sun.intensity*=1-.085*weight;
    const strength=occlusion ? 1-THREE.MathUtils.smoothstep(distance,3200,4800) : 0;
    // Track the orbit target anywhere on the map. Quantise each scale to
    // reuse the depth map during small pans and orbiting.
    const citySpan=distance<180 ? 145 : distance<850 ? 490 : 1450;
    const localSpan=distance<95 ? 118 : distance<235 ? 190 : distance<480 ? 345 : 620;
    const span=THREE.MathUtils.lerp(citySpan,localSpan,weight);
    const texel=2*span/size;
    sun.shadow.normalBias=THREE.MathUtils.lerp(.13,Math.min(.16,texel*.55),weight);
    sun.shadow.bias=THREE.MathUtils.lerp(-.00012,-Math.min(.0001,texel*.27/(2*span+1300)),weight);
    sun.shadow.radius=THREE.MathUtils.lerp(1.6,THREE.MathUtils.clamp(.32/texel,1.25,2.35),weight);
    const grid=weight>0 ? (span<200 ? 24 : span<500 ? 64 : 120) : (span<200 ? 40 : span<500 ? 120 : 360);
    const x=Math.round(target.x/grid)*grid;
    const z=Math.round(target.z/grid)*grid;
    const y=Math.round(target.y/grid)*grid;
    const key=[setting,x,y,z,span,weight].join('/');
    const saved=[];
    let layout='';
    // Tiles arrive asynchronously. Never retain displaced or evicted meshes.
    for(const root of roots)root.traverseVisible(obj=>{
      if(!obj.isMesh || obj.material.transparent ||
         !(obj.material.isMeshBasicMaterial || obj.material.sunlit))return;
      if(!obj.userData.receiveOnly)layout+=obj.id+'-'+obj.geometry.id+'-'+(obj.count??1)+'-'+(obj.instanceMatrix?.version??obj.geometry.index?.version??0)+',';
      saved.push([obj,obj.material,obj.castShadow,obj.receiveShadow]);
      obj.material=lit(obj.material,obj.userData.bays);
      if(obj.material.isMeshStandardMaterial && hdr){
        if(!probes.has(setting))probes.set(setting,skyProbe(preset,compact));
        obj.material.envMap=probes.get(setting);
        obj.material.envMapIntensity=weight*(setting==='day' ? .48 : .38);
      }
      finishLight(obj.material);
      ao.prepare(obj.material);
      obj.castShadow=obj.material.depthWrite && !obj.userData.receiveOnly;
      obj.receiveShadow=true;
    });
    if(key!==lastKey || layout!==lastLayout){
      sun.target.position.set(x,y,z);
      sun.position.copy(sun.target.position).addScaledVector(direction,span+650);
      const c=sun.shadow.camera;
      Object.assign(c,{far:2*span+1300,left:-span,right:span,top:span,bottom:-span});
      if(weight){
        // Keep fixed masonry on the same texel lattice when the shadow
        // camera recentres. Both light axes are orthogonal to the sun.
        const right=new THREE.Vector3().crossVectors(c.up,direction).normalize();
        const up=new THREE.Vector3().crossVectors(direction,right);
        const offset=axis=>{
          const projected=sun.target.position.dot(axis);
          return Math.round(projected/texel)*texel-projected;
        };
        const dx=offset(right),dy=offset(up);
        c.left+=dx;c.right+=dx;
        c.bottom+=dy;c.top+=dy;
      }
      c.updateProjectionMatrix();
      sun.shadow.needsUpdate=true;
      lastKey=key;
      lastLayout=layout;
    }
    try{
      // Leaves are excluded from the opaque depth pass. With a stationary
      // camera the breeze can reuse that pass and the cached shadow map.
      if(!breezeOnly)ao.capture(renderer,scene,camera,saved,strength);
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
