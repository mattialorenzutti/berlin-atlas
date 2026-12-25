import * as GPU from 'three/webgpu';
import {uniform, mix, clamp, positionWorldDirection, dot, vec3, vec2, texture, smoothstep, reflector, positionViewDirection, normalView, uv, attribute, step, positionLocal, normalLocal, positionView, materialColor, atan, normalMap} from 'three/tsl';
import {cloudNoise} from './atmosphere.js';
import {presets} from './lighting.js';

// Opt-in until every custom WebGL material has a node equivalent.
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
function atmosphere(horizon,zenith,direction,glow,late,dark){
  const ray=positionWorldDirection;
  const h=clamp(ray.y,0,1);
  const mu=clamp(dot(ray,direction),0,1);
  const noise=cloudNoise();
  const top=zenith.mul(mix(vec3(.48,.68,.91),vec3(.22,.32,.62),late));
  const phase=mu.mul(-1.6).add(1.64).pow(-1.25).mul(.028);
  const sky=mix(horizon,top,h.mul(-3.9).exp().oneMinus())
    .add(late.mul(vec3(.23,.053,.028)).mul(h.sub(.17).pow2().mul(-22).exp()))
    .add(glow.mul(phase.add(mu.pow(256).mul(.15))));
  let p=ray.xz.div(h.add(.085)).mul(vec2(2.4,5.9)).add(vec2(31,48));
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

function reflectingWater(water,mobile){
  const mirror=reflector({resolutionScale:mobile ? .35 : .55,bounces:false});
  mirror.target.rotation.x=-Math.PI/2;
  water.add(mirror.target);
  const material=new GPU.MeshBasicNodeMaterial();
  const fresnel=clamp(dot(positionViewDirection,normalView),0,1).oneMinus().pow(4);
  material.colorNode=mix(vec3(.045,.12,.14),mirror.rgb.mul(vec3(.85,.945,.98)),fresnel.mul(.56).add(.36));
  return material;
}

// Elevation batches encode material IDs in the red channel of instanceColor.
// Move those IDs to a dedicated attribute before Three multiplies the albedo.
function elevation(mesh){
  if(mesh.instanceColor){
    const ids=Float32Array.from({length:mesh.count},(_,i)=>mesh.instanceColor.getX(i));
    mesh.geometry.setAttribute('finishId',new GPU.InstancedBufferAttribute(ids,1));
    mesh.instanceColor=null;
  }
  const id=attribute('finishId','float');
  const node=new GPU.MeshStandardNodeMaterial();
  const stone=vec3(.73,.64,.5);
  const glass=vec3(.085,.115,.125);
  const metal=vec3(.14,.095,.055);
  node.colorNode=id.lessThan(.5).select(stone,id.lessThan(1.5).select(glass,
    id.lessThan(2.5).select(metal,id.lessThan(3.5).select(vec3(.47,.62,.61),stone))));
  node.roughnessNode=id.equal(1).select(.2,.78);
  return node;
}

function granite(lit){
  const node=new GPU.MeshStandardNodeMaterial();
  node.copy(lit);
  const coords=uv().mul(vec2(.2,-.2)).add(vec2(.095,.8));
  const albedo=texture(lit.map,coords).rgb;
  const packed=texture(lit.roughnessMap,coords);
  node.colorNode=albedo.sqrt().mul(vec3(1.15,1.19,1.22)).mul(lit.color)
    .mul(smoothstep(.3,.7,packed.a).mul(.42).add(.58));
  node.roughnessNode=clamp(packed.g.sub(.2),.34,.95);
  node.normalScale.setScalar(1.65);
  return node;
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

export function lighting(scene,renderer,water,mobile){
  const sky=new GPU.HemisphereLight();
  const sun=new GPU.DirectionalLight();
  const horizon=uniform(new GPU.Color()),zenith=uniform(new GPU.Color());
  const direction=uniform(new GPU.Vector3()),glow=uniform(new GPU.Color());
  const late=uniform(0),dark=uniform(0),daylight=uniform(new GPU.Color());
  const gradient=atmosphere(horizon,zenith,direction,glow,late,dark);
  const pool=reflectingWater(water,mobile);
  scene.add(sky,sun,sun.target);
  const original=scene.background;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=GPU.PCFShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  sun.shadow.normalBias=.14;
  sun.shadow.bias=-.00015;
  const cache=new WeakMap();
  function surface(source,mesh){
    if(mesh===water && cameraPosition.distanceTo(mesh.getWorldPosition(poolCentre))<220)return pool;
    if(source.isShaderMaterial && source.sunlit){
      if(!cache.has(mesh))cache.set(mesh,elevation(mesh));
      return cache.get(mesh);
    }
    if(source.sunlit?.portico){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,travertine(source.sunlit,late,daylight));
      const node=cache.get(source.sunlit);
      node.color.copy(source.sunlit.color);
      return node;
    }
    if(source.sunlit?.userData.granite){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,granite(source.sunlit));
      return cache.get(source.sunlit);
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
  return (camera,target,setting)=>{
    cameraPosition.copy(camera.position);
    late.value=Number(setting==='late');
    dark.value=Number(setting==='night');
    const preset=presets[setting];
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
      const reach=GPU.MathUtils.clamp(camera.position.distanceTo(target)*.85,200,2200);
      sun.target.position.copy(target);
      sun.position.copy(target).addScaledVector(direction.value,reach*2);
      const c=sun.shadow.camera;
      Object.assign(c,{left:-reach,right:reach,bottom:-reach,top:reach,near:1,far:reach*4});
      c.updateProjectionMatrix();
    }else scene.fog.color.copy(original);
    const saved=[];
    try{
      scene.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        const source=obj.material;
        if(source.isShaderMaterial && !source.sunlit){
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
      renderer.render(scene,camera);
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
