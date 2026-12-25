import {places} from './landmarks.js';
import {skyProbe} from './plaza-light.js';
import {cloudShade,facadeStone,weathered,lawn,leaves,lampHalo,blades} from './webgpu-finishes.js';
import {surface as stoneTexture} from './street.js';
import {parliament,fosterGlass} from './webgpu-reichstag.js';
import {granite} from './webgpu-stone.js';
import {bakeLampLight} from './lamp-shadows.js';
import {effects} from './webgpu-effects.js';
import * as GPU from 'three/webgpu';
import {uniform, sin, fwidth, length, mix, clamp, positionWorldDirection, dot, vec3, vec2, texture, smoothstep, reflector, positionViewDirection, normalView, uv, attribute, step, positionWorld, positionLocal, normalLocal, positionView, materialColor, atan, normalMap} from 'three/tsl';
import {cloudNoise} from './atmosphere.js';
import {presets} from './lighting.js';

export function timer(renderer){
  return renderer.hasFeature('timestamp-query')?new GPU.GPUTimer(renderer):null;
}

export async function create(){
  const renderer=new GPU.WebGPURenderer({antialias:false,powerPreference:'high-performance'});
  await renderer.init();
  if(!renderer.backend.isWebGPUBackend){
    renderer.dispose();
    throw Error('No WebGPU adapter');
  }
  return renderer;
}

// Reuse the same deterministic field as the WebGL sky, sampled in world space.
function atmosphere(horizon,zenith,direction,glow,late,dark,noise,clock){
  const ray=positionWorldDirection;
  const h=clamp(ray.y,0,1);
  const mu=clamp(dot(ray,direction),0,1);
  const top=zenith.mul(mix(vec3(.48,.68,.91),vec3(.22,.32,.62),late));
  const phase=mu.mul(-1.6).add(1.64).pow(-1.25).mul(.028);
  const sky=mix(horizon,top,h.mul(-3.9).exp().oneMinus())
    .add(late.mul(vec3(.23,.053,.028)).mul(h.sub(.17).pow2().mul(-22).exp()))
    .add(glow.mul(phase.add(mu.pow(256).mul(.15))));
  let p=ray.xz.div(h.add(.085)).mul(vec2(2.4,5.9)).add(vec2(31,48)).add(clock.mul(vec2(.012,.003)));
  let field=texture(noise,p.div(256)).r.mul(.48);
  for(let i=1;i<5;i++){
    p=vec2(p.x.mul(1.72).sub(p.y.mul(1.13)),p.x.mul(1.13).add(p.y.mul(1.72))).add(19.2);
    field=field.add(texture(noise,p.div(256)).r.mul(.48*.53**i));
  }
  const opacity=smoothstep(.425,.67,field).mul(smoothstep(.01,.21,h));
  const light=mix(vec3(1,.99,.96),vec3(1,.59,.32),late);
  const shade=mix(vec3(.44,.55,.68),vec3(.46,.33,.39),late);
  const clouds=mix(light,shade,smoothstep(.48,.79,field)).add(glow.mul(phase.mul(.42)));
  return mix(sky,mix(clouds,vec3(.037,.055,.102),dark),opacity.mul(.74))
    .add(glow.mul(smoothstep(.99992,.99998,mu)).mul(opacity.oneMinus()));
}

function reflectingWater(water,mobile,dark){
  const mirror=reflector({resolutionScale:mobile ? .35 : .55,bounces:false});
  mirror.target.rotation.x=-Math.PI/2;
  water.add(mirror.target);
  const material=new GPU.MeshBasicNodeMaterial();
  const t=uniform(0),x=positionLocal.x,z=positionLocal.z;
  material.waveTime=t;
  // Local metres anchor the ripples as the viewer walks around the rim.
  const footprint=length(fwidth(positionLocal.xz));
  const calm=smoothstep(.04,.22,footprint).oneMinus();
  const a=sin(z.mul(17).add(x.mul(2.7)).sub(t.mul(2.1)).add(sin(x.mul(4).add(z).add(t.mul(.38)))));
  const b=sin(z.mul(31).sub(x.mul(3.6)).add(t.mul(2.8)).add(sin(z.mul(6).add(x))));
  const c=sin(z.mul(8).add(x.mul(1.7)).sub(t.mul(1.4)).add(sin(x.mul(3).sub(t.mul(.31)))));
  const short=vec2(a.mul(.3).add(c.mul(.24)),a.add(b.mul(.52)).add(c.mul(.45))).mul(calm);
  const swell=sin(z.mul(3.8).add(x.mul(.9)).sub(t.mul(.92)).add(sin(x.mul(1.7).sub(z.mul(2.2)).add(t.mul(.42)))));
  const long=vec2(sin(x.sub(z.mul(1.5)).add(t.mul(.73))).mul(.22),swell.mul(.65)).mul(smoothstep(.12,.8,footprint).oneMinus());
  mirror.uvNode=mirror.uvNode.add(short.add(long).mul(.0032));
  const fresnel=clamp(dot(positionViewDirection,normalView),0,1).oneMinus().pow(4);
  material.colorNode=mix(vec3(.045,.12,.14).mul(dark.mul(-.94).add(1)),mirror.rgb.mul(vec3(.85,.945,.98)),fresnel.mul(.56).add(.36));
  material.mirror=mirror.reflector;
  // Surface-only frames sample the last reflection. Camera, lighting and
  // asset changes still go through Three's regular reflection pass.
  const capture=material.mirror.updateBefore.bind(material.mirror);
  material.mirror.updateBefore=frame=>{
    if(material.reuseReflection && material.mirror.hasOutput)return false;
    return capture(frame);
  };
  return material;
}

// Elevation batches encode material IDs in the red channel of instanceColor.
// Move those IDs to a dedicated attribute before Three multiplies the albedo.
function elevation(mesh,litNight,modern){
  if(mesh.instanceColor){
    const ids=Float32Array.from({length:mesh.count},(_,i)=>mesh.instanceColor.getX(i));
    mesh.geometry.setAttribute('finishId',new GPU.InstancedBufferAttribute(ids,1));
    mesh.instanceColor=null;
  }
  const id=attribute('finishId','float');
  const node=new GPU.MeshStandardNodeMaterial();
  const stone=facadeStone(mesh.material.uniforms.grain?.value??stoneTexture('stone'),modern);
  const glass=vec3(.085,.115,.125);
  const metal=vec3(.14,.095,.055);
  node.colorNode=id.lessThan(.5).select(stone,id.lessThan(1.5).select(glass,
    id.lessThan(2.5).select(metal,id.lessThan(3.5).select(vec3(.47,.62,.61),stone))));
  const cell=positionWorld.x.add(positionWorld.z).div(6).floor().add(positionWorld.y.div(5).floor().mul(17));
  const warmth=cell.mul(12.9898).sin().mul(43758.54).fract();
  node.emissiveNode=vec3(.83,.55,.31).mul(smoothstep(.54,.89,warmth).mul(.55).add(.05))
    .mul(id.equal(1).select(litNight,0));
  node.roughnessNode=id.equal(1).select(.17,id.equal(2).select(.38,.83));
  node.metalnessNode=id.equal(2).select(.63,0);
  return node;
}

// The original plan is unlit at night. The 2026 installation uses warm
// grazing light on stone and a cooler falloff along the copper dome.
function facadeLight(name){
  const h=positionLocal.y;
  const wall=normalLocal.y.abs().oneMinus();
  const amber=vec3(1,.62,.32);
  const beam=(offset,width)=>offset.div(width).pow2().negate().exp();
  if(name==='Glazing')return vec3(1,.62,.29).mul(h.greaterThan(85).select(.56,.29));
  if(name==='Seamed dome' || name==='Copper ribs'){
    const flutes=atan(positionLocal.x,positionLocal.z).mul(36).cos().mul(.19).add(.81);
    return vec3(.39,.64,.74).mul(flutes).mul(h.sub(116).max(0).mul(-.017).exp().mul(.82).add(.17))
      .mul(normalLocal.z.abs().mul(.62).add(.38));
  }
  const bay=positionLocal.x.add(4).mod(8).sub(4);
  if(name==='Portico steps')return amber.mul(beam(positionLocal.z.sub(172),7))
    .mul(beam(bay,1.85).mul(.31).add(.22));
  const wash=beam(h.sub(12),24).mul(.56).add(.16);
  const ledge=beam(h.sub(57),5).mul(.18).add(beam(h.sub(111),3).mul(.21));
  return amber.mul(wash.mul(wall).add(ledge).add(.04))
    .mul(normalLocal.z.mul(.56).add(.58).max(.15));
}

// Match the four bands in the baked, repeating eight-metre portico atlas.
function travertine(lit,late,daylight){
  const {kind,maps}=lit.portico;
  const steps=kind==='STEPS',shaft=kind==='SHAFT';
  const node=new GPU.MeshStandardNodeMaterial();
  node.copy(lit);
  const p=positionLocal;
  const bay=p.z.sub(164);
  const x=p.x.add(4).mod(8).sub(4);
  const tread=normalLocal.y.greaterThan(.5);
  const s=steps?p.x.div(8).add(.5):atan(x,bay).div(Math.PI*2);
  const band=steps?tread.select(0,1):shaft?2:3;
  const height=steps?tread.select(bay.add(5).div(20),bay.sub(3.12).div(11.88)):
    shaft?p.y.sub(10).div(46):p.y.sub(6).div(4);
  const light=texture(maps.light,vec2(s,clamp(height,.5/64,63.5/64).add(band).mul(.25)));
  const cover=steps?smoothstep(75,79,p.x.abs()).oneMinus():step(0,p.z);
  const fade=cover.mul(smoothstep(300,650,positionView.length()).oneMinus());
  const mineral=texture(maps.stone,uv().mul(steps?vec2(2.63,1.05):vec2(2,2)));
  node.colorNode=materialColor.rgb.mul(mineral.b.sub(.55).mul(fade).add(1));
  node.aoNode=mix(1,smoothstep(.01,.9,light.r).mul(.65).add(.35),fade);
  node.emissiveNode=materialColor.rgb.mul(daylight).mul(fade).mul(mix(light.g,light.b,late));
  node.roughnessNode=clamp(mineral.b.mul(-.36).add(.82),.38,.9);
  node.normalNode=normalMap(vec3(mineral.rg,1),vec2(.65,.65));
  return node;
}

export function lighting(scene,renderer,water,mobile,precincts,reflectors=[]){
  const sky=new GPU.HemisphereLight();
  const sun=new GPU.DirectionalLight();
  const horizon=uniform(new GPU.Color()),zenith=uniform(new GPU.Color());
  const direction=uniform(new GPU.Vector3()),glow=uniform(new GPU.Color());
  const late=uniform(0),dark=uniform(0),daylight=uniform(new GPU.Color());
  const noise=cloudNoise(),clock=uniform(0),modern=uniform(0),probes=new Map();
  const gradient=atmosphere(horizon,zenith,direction,glow,late,dark,noise,clock);
  const shade=cloudShade(noise,direction,clock,dark);
  function shaded(node){
    node.colorNode=node.colorNode.mul(shade);
    return node;
  }
  const pool=reflectingWater(water,mobile,dark);
  scene.add(sky,sun,sun.target);
  // Layer 29 mirrors only the square, as on the WebGL path. Never draw
  // distant city tiles, traffic or the other side of Berlin in the pool.
  const reflected=[sun,sky,precincts,...reflectors];
  precincts?.getObjectByName('Große Halle · exterior')?.traverse(obj=>{
    if(obj.isMesh)reflected.push(obj);
  });
  for(const obj of reflected)obj?.layers.enable(29);
  const original=scene.background;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=GPU.PCFShadowMap;
  sun.castShadow=true;
  // The pool can trigger the shared shadow pass before the main camera.
  // With only layer 0 Three inherits the triggering camera's mask, which
  // would restrict sunlight blockers to the reflection subset (29).
  sun.shadow.camera.layers.enable(29);
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  sun.shadow.normalBias=.14;
  sun.shadow.bias=-.00015;
  const cache=new WeakMap(),nightCache=new WeakMap();
  const litNight=uniform(0);
  let lamps;
  function illuminate(node,mesh){
    const wash=facadeLight(mesh.name).mul(materialColor.rgb).mul(litNight);
    node.emissiveNode=node.emissiveNode?node.emissiveNode.add(wash):wash;
    return node;
  }
  function surface(source,mesh){
    if(mesh.userData.turfEye && source.sunlit){
      if(!cache.has(source))cache.set(source,blades(source,mesh.userData.turfEye.value,clock));
      return cache.get(source);
    }
    if(mesh.userData.lampHalo || source.userData.foliage || source.userData.lawn){
      if(!cache.has(source))cache.set(source,mesh.userData.lampHalo?lampHalo():
        source.userData.foliage?leaves(source,clock,direction,daylight):shaded(lawn(source)));
      return cache.get(source);
    }
    if(source.sunlit?.userData.nightKind==='parliament'){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,shaded(parliament(dark,source.sunlit)));
      return cache.get(source.sunlit);
    }
    if(mesh.name==='Foster · glazing'){
      if(!cache.has(source))cache.set(source,fosterGlass(horizon));
      return cache.get(source);
    }
    if(mesh===water && cameraPosition.distanceTo(mesh.getWorldPosition(poolCentre))<220)return pool;
    if(source.isShaderMaterial && source.sunlit){
      if(!cache.has(mesh))cache.set(mesh,shaded(elevation(mesh,litNight,modern)));
      return cache.get(mesh);
    }
    if(source.sunlit?.portico){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,illuminate(shaded(travertine(source.sunlit,late,daylight)),mesh));
      const node=cache.get(source.sunlit);
      node.color.copy(source.sunlit.color);
      return node;
    }
    if(source.sunlit?.userData.granite){
      const materials=litNight.value?nightCache:cache;
      if(!materials.has(source.sunlit)){
        if(litNight.value && precincts)lamps??=bakeLampLight(precincts,mobile,undefined,true);
        materials.set(source.sunlit,shaded(granite(source.sunlit,mobile,litNight.value?lamps:null)));
      }
      return materials.get(source.sunlit);
    }
    if(source.sunlit?.isMeshStandardMaterial && mesh.parent?.name==='Große Halle · exterior'){
      const lit=source.sunlit;
      if(!cache.has(lit))cache.set(lit,illuminate(shaded(weathered(lit,mesh.name,modern)),mesh));
      const node=cache.get(lit);
      node.color.copy(lit.color);
      node.metalness=lit.metalness;
      node.roughness=lit.roughness;
      return node;
    }
    if(source.sunlit)return source.sunlit;
    if(!source.isMeshBasicMaterial || source.transparent)return source;
    let lit=cache.get(source);
    if(!lit){
      const {map,vertexColors,side,depthWrite,polygonOffset,polygonOffsetFactor,polygonOffsetUnits,alphaTest}=source;
      lit=new GPU.MeshLambertMaterial({map,vertexColors,side,depthWrite,polygonOffset,
        polygonOffsetFactor,polygonOffsetUnits,alphaTest,flatShading:!depthWrite});
      cache.set(source,lit);
    }
    lit.color.copy(source.color);
    return lit;
  }
  const cameraPosition=new GPU.Vector3(),poolCentre=new GPU.Vector3();
  let post,lastSetting,lastCivic;
  const shadowCentre=new GPU.Vector3(Infinity,Infinity,Infinity);
  const parliamentCentre=new GPU.Vector3(places.reichstag.x,0,places.reichstag.z);
  const crowd=reflectors.find(obj=>obj?.userData.visitors);
  let lastReach=0,lastCrowd=-1,lastShadowTime=-Infinity,lastReflection=-Infinity,reflectedVersion;
  return (camera,target,setting,occlusion=true,plaza=false,breeze=false,civic=false,rays=true,printing=false,moving=false,motionScale=mobile ? .75 : 1,quality=1,time=0)=>{
    cameraPosition.copy(camera.position);
    clock.value=time;
    modern.value=Number(civic);
    pool.waveTime.value=water.userData.waveTime.value;
    // Refresh moving silhouettes in the water at a lower cadence than the ripples.
    pool.reuseReflection=breeze && (time-lastReflection<.16 ||
      crowd?.geometry.attributes.position.version===reflectedVersion);
    if(!pool.reuseReflection){
      reflectedVersion=crowd?.geometry.attributes.position.version;
      lastReflection=time;
    }
    late.value=Number(setting==='late');
    dark.value=Number(setting==='night');
    litNight.value=Number(civic && setting==='night');
    const fast=moving && (mobile || motionScale<1);
    if(civic && presets[setting])pool.mirror.getVirtualCamera(camera).layers.set(29);
    const preset=presets[setting];
    if(preset && !probes.has(setting))probes.set(setting,skyProbe(preset,mobile));
    scene.environment=preset?probes.get(setting):null;
    scene.environmentIntensity=setting==='day' ? .33 : setting==='late' ? .27 : .15;
    sun.visible=sky.visible=!!preset;
    scene.backgroundNode=preset?gradient:null;
    scene.background=preset?null:original;
    if(preset){
      horizon.value.set(preset.horizon);
      zenith.value.set(preset.zenith);
      daylight.value.set(preset.sun).multiply(new GPU.Color(1,.82,.64))
        .multiplyScalar(setting==='night' ? .035 : setting==='late' ? .72 : .6);
      glow.value.set(setting==='night'?0:preset.sun);
      direction.value.fromArray(preset.dir).normalize();
      scene.fog.color.copy(horizon.value);
      sky.color.set(preset.sky);
      sky.groundColor.set(preset.ground);
      sky.intensity=preset.fill*.85;
      sun.color.set(preset.sun);
      sun.intensity=preset.power*.88;
      // At plaza level a 1024-wide map spanning 400 m can miss an
      // 18 cm pole. Match desktop texel density here, retaining depth
      // for tall blockers and easing back to city coverage outside.
      const proximity=cameraPosition.distanceTo(water.getWorldPosition(poolCentre));
      const minimum=mobile && civic
        ? 100+100*GPU.MathUtils.smoothstep(proximity,215,320)
        : 200;
      // Maintain fine shadows near the west facade too, on either date.
      const west=cameraPosition.distanceTo(parliamentCentre);
      const close=100+100*GPU.MathUtils.smoothstep(west,125,215);
      const reach=GPU.MathUtils.clamp(camera.position.distanceTo(target)*.85,Math.min(close,minimum),2200);
      // The orthographic map is in world space. Small camera movements
      // can use the same map until the centre leaves its safe margin.
      const version=crowd?.geometry.attributes.position.version??0;
      const footsteps=civic && version!==lastCrowd && time-lastShadowTime>(mobile ? .10 : .066);
      sun.shadow.autoUpdate=!moving && !breeze;
      if(footsteps || (!moving && !breeze) || lastSetting!==setting || lastCivic!==civic ||
         shadowCentre.distanceToSquared(target)>36 || Math.abs(lastReach-reach)>5){
        sun.shadow.needsUpdate=true;
        shadowCentre.copy(target);
        lastSetting=setting;
        lastCivic=civic;
        lastReach=reach;
        lastCrowd=version;
        lastShadowTime=time;
        sun.target.position.copy(target);
        const depth=Math.max(200,reach);
        sun.position.copy(target).addScaledVector(direction.value,depth*2);
        const c=sun.shadow.camera;
        Object.assign(c,{left:-reach,right:reach,bottom:-reach,top:reach,near:1,far:depth*4});
        c.updateProjectionMatrix();
      }
    }else if(original?.isColor)scene.fog.color.copy(original);
    const saved=[];
    try{
      scene.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        const source=obj.material;
        if(source.isShaderMaterial && !source.sunlit && !obj.userData.lampHalo){
          saved.push([obj,source,obj.castShadow,obj.receiveShadow]);
          obj.visible=false;
          return;
        }
        if(!preset && !source.isShaderMaterial)return;
        saved.push([obj,source,obj.castShadow,obj.receiveShadow]);
        obj.material=surface(source,obj);
        obj.castShadow=!!preset && !obj.userData.receiveOnly && !obj.userData.noSunCast &&
          obj.material.depthWrite && !obj.material.transparent;
        obj.receiveShadow=!!preset;
      });
      if(renderer.isWebGPURenderer && preset){
        post??=effects(renderer,scene,camera,sun,mobile);
        post(setting,occlusion,rays,printing,camera.position.distanceTo(target),fast,motionScale,quality,time>0);
      }else renderer.render(scene,camera);
    }finally{
      for(const [obj,source,cast,receive] of saved){
        obj.castShadow=cast;
        obj.receiveShadow=receive;
        obj.visible=true;
        obj.material=source;
      }
    }
  };
}
