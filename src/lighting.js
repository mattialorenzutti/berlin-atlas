import {ambientOcclusion} from './occlusion.js';
import * as THREE from 'three';
import {pointOnAxis} from './alignment.js';

// Art-directed light, not a sun-position or insolation study.
const presets={
  day:{sun:0xfff3db,power:3.15,sky:0xd8e8ff,ground:0xd6bcaa,fill:1.74,dir:[.68,1,-.37],horizon:0xe0e8ed,zenith:0x669ed0},
  late:{sun:0xffbd80,power:3.65,sky:0xadc5ff,ground:0xd5ac9e,fill:1.43,dir:[1,.48,.42],horizon:0xffd7aa,zenith:0x778dc5}
};

export function lighting(scene,renderer,roots,compact){
  const ao=ambientOcclusion();
  const sun=new THREE.DirectionalLight();
  const sky=new THREE.HemisphereLight();
  const original=scene.background;
  const background=new THREE.Color();
  const haze=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16),
    new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,
      uniforms:{horizon:{value:background},zenith:{value:new THREE.Color()}},
      vertexShader:`
        varying float altitude;
        void main(){
          altitude=normalize(position).y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying float altitude;
        uniform vec3 horizon,zenith;
        void main(){
          gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.05,.62,altitude)),1.);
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
  const cache=new WeakMap();
  const participants=[];
  for(const root of roots)root.traverse(obj=>{
    if(!obj.isMesh || obj.material.transparent)return;
    participants.push(obj);
  });

  // Existing colours contain directional shading. Compress that contrast
  // before applying the new sun, keeping dark trim and material variation.
  function lit(source){
    if(source.sunlit)return source.sunlit;
    if(!cache.has(source)){
      const material=new THREE.MeshLambertMaterial({
        map:source.map,vertexColors:source.vertexColors,side:source.side
      });
      if(source.vertexColors)material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb = mix(diffuseColor.rgb,sqrt(max(diffuseColor.rgb,vec3(0.))),.5);
        `);
      };
      cache.set(source,material);
    }
    const material=cache.get(source);
    material.color.copy(source.color);
    return material;
  }

  let lastKey='',lastLayout='';
  const centre=pointOnAxis(265,-54);
  const direction=new THREE.Vector3();
  function render(camera,target,setting,occlusion=false){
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
    const offset=Math.hypot(target.x-centre.x,target.z-centre.z);
    const distance=camera.position.distanceTo(target);
    const close=distance<180 && offset<390;
    const strength=occlusion ? (1-THREE.MathUtils.smoothstep(offset,390,530))*
      (1-THREE.MathUtils.smoothstep(distance,320,540)) : 0;
    // Quantise the centre so that small pans and camera rotations reuse
    // the depth map. Widen the footprint for the whole square.
    const x=close ? Math.round(target.x/40)*40 : centre.x;
    const z=close ? Math.round(target.z/40)*40 : centre.z;
    const span=close ? 145 : 490;
    const key=[setting,x,z,span].join('/');
    const saved=[];
    let layout='';
    for(const obj of participants){
      if(!obj.visible)continue;
      let visible=true;
      for(let p=obj.parent;p;p=p.parent)if(!p.visible){visible=false;break}
      if(!visible)continue;
      layout+=obj.id+'-'+obj.geometry.id+',';
      saved.push([obj,obj.material]);
      obj.material=lit(obj.material);
      ao.prepare(obj.material);
      obj.castShadow=obj.receiveShadow=true;
    }
    if(key!==lastKey || layout!==lastLayout){
      sun.target.position.set(x,24,z);
      sun.position.copy(sun.target.position).addScaledVector(direction.fromArray(preset.dir).normalize(),800);
      const c=sun.shadow.camera;
      Object.assign(c,{left:-span,right:span,top:span,bottom:-span});
      c.updateProjectionMatrix();
      sun.shadow.needsUpdate=true;
      lastKey=key;
      lastLayout=layout;
    }
    try{
      ao.capture(renderer,scene,camera,saved,strength);
      renderer.render(scene,camera);
    }
    finally{
      for(const [obj,material] of saved){
        obj.material=material;
        obj.castShadow=obj.receiveShadow=false;
      }
    }
  }
  return render;
}
