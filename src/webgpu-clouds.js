import {NodeMaterial,QuadMesh,RenderTarget,RepeatWrapping,LinearMipmapLinearFilter,Vector3} from 'three/webgpu';
import {Fn,If,wgslFn,screenUV,texture,texture3D,sampler,uniform,float,vec3,vec4,mix,smoothstep,
  positionWorld,cameraPosition} from 'three/tsl';
import {cloudNoise as volumeNoise} from './cloud-noise.js';
import {cloudBase,cloudSpan} from './cloud-field.js';

const thickness=820;
const midHeight=cloudBase+thickness*.36;

// XZ runs over the repeating weather tile. Y goes from the cloud base
// to the tops. Use the same volume along the solar and viewing rays.
const density=wgslFn(`
fn cloudDensity(p:vec3f,weather:texture_2d<f32>,s:sampler,volume:texture_3d<f32>,v:sampler)->f32{
  if(p.y<0.0 || p.y>1.0){return 0.0;}
  let field=textureSampleLevel(weather,s,p.xz,0.0);
  let coverage=mix(field.a,field.r,0.49);
  if(coverage<0.32){return 0.0;}
  let q=p*vec3f(4.0,${4*thickness/cloudSpan},4.0);
  let lobes=textureSampleLevel(volume,v,q,0.0).r;
  // Whole periods keep the projected shade seamless at the tile boundary.
  let detail=textureSampleLevel(volume,v,q*5.0,0.0).r;
  let body=coverage+0.32*(lobes-0.5)+0.16*(detail-0.5);
  let profile=0.31*p.y*p.y+0.08*(1.0-smoothstep(0.0,0.21,p.y));
  return smoothstep(0.538,0.67,body-profile)*smoothstep(0.0,0.095,p.y);
}`);

// Cache sunlight transmission once per sun position. The origin of each
// light ray is on the bottom of the cloud layer, independent of terrain.
const sunlight=wgslFn(`
fn cloudSun(st:vec2f,sun:vec3f,weather:texture_2d<f32>,s:sampler,volume:texture_3d<f32>,v:sampler)->vec4f{
  let step=sun*vec3f(${thickness/cloudSpan},1.0,${thickness/cloudSpan})/(16.0*sun.y);
  var p=vec3f(st.x,0.0,st.y)+step*0.5;
  var tau=0.0;
  for(var i=0;i<16;i++){
    tau+=cloudDensity(p,weather,s,volume,v);
    p+=step;
  }
  return vec4f(1.0-exp(-tau*0.36/sun.y),0.0,0.0,1.0);
}`,[density]);

// Inverse stereographic projection. March front to back and estimate
// self-shadowing with two additional probes towards the sun. Store
// premultiplied lighting weights, so the halo and disc stay full resolution.
const hemisphere=wgslFn(`
fn cloudSky(st:vec2f,eye:vec3f,sun:vec3f,steps:f32,weather:texture_2d<f32>,s:sampler,volume:texture_3d<f32>,v:sampler)->vec4f{
  let xy=st*2.0-1.0;
  let r2=dot(xy,xy);
  if(r2>=0.92){return vec4f(0.0);}
  let ray=vec3f(2.0*xy.x,1.0-r2,2.0*xy.y)/(1.0+r2);
  let unit=vec3f(1.0/${cloudSpan}.0,1.0/${thickness}.0,1.0/${cloudSpan}.0);
  let lengthM=${thickness}.0/(ray.y*steps);
  let step=ray*unit*lengthM;
  let start=eye.xz+ray.xz*((${cloudBase}.0-eye.y)/ray.y);
  var p=vec3f(start.x,0.0,start.y)*unit;
  let jitter=fract(52.982*fract(dot(st*1600.0,vec2f(0.06711,0.00584))));
  p+=step*(0.12+0.76*jitter);
  var trans=1.0;
  var lighting=vec3f(0.0);
  for(var i=0;i<i32(steps);i++){
    let d=cloudDensity(p,weather,s,volume,v);
    if(d>0.002){
      let close=cloudDensity(p+sun*unit*95.0,weather,s,volume,v);
      let far=cloudDensity(p+sun*unit*315.0,weather,s,volume,v);
      let light=exp(-1.35*close-1.8*far-0.23*d);
      let absorbed=1.0-exp(-0.012*d*lengthM);
      lighting+=trans*absorbed*vec3f(light,p.y,light*(1.0-d));
      trans*=1.0-absorbed;
      if(trans<0.009){break;}
    }
    p+=step;
  }
  return vec4f(lighting,1.0-trans);
}`,[density]);

function bakePass(renderer,fragment){
  const material=new NodeMaterial();
  material.fragmentNode=fragment;
  material.depthWrite=material.depthTest=false;
  const quad=new QuadMesh(material);
  return target=>{
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(target);
      quad.render(renderer);
    }finally{
      renderer.setRenderTarget(previous);
    }
  };
}

export function volumetricClouds(renderer,mobile,field,sun,drift,dark){
  const skySize=mobile?896:1792,shadeSize=mobile?192:384;
  const shade=new RenderTarget(shadeSize,shadeSize,{depthBuffer:false,generateMipmaps:true,
    minFilter:LinearMipmapLinearFilter,wrapS:RepeatWrapping,wrapT:RepeatWrapping});
  const weather=texture(field),volume=texture3D(volumeNoise());
  const textures=[weather,sampler(weather),volume,sampler(volume)];
  const position=uniform(new Vector3()),forward=new Vector3();
  const bakeSun=bakePass(renderer,sunlight(screenUV,sun,...textures));
  const bakeSky=bakePass(renderer,hemisphere(screenUV,position,sun,float(mobile?16:28),...textures));
  // Keep the old projection while fading to a new viewpoint. Each cache is
  // sampled only when its weight is non-zero. No frame-by-frame history.
  const caches=[0,1].map(()=>({
    target:new RenderTarget(skySize,skySize,{depthBuffer:false}),
    anchor:uniform(new Vector3()),weight:uniform(0)
  }));
  let skySetting,shadeSetting,current=0,transition=-Infinity;

  function update(camera,setting,moving,time=0){
    if(setting!=='day' && setting!=='late' && setting!=='night')return;
    if(shadeSetting!==setting){
      bakeSun(shade);
      shadeSetting=setting;
    }
    const eye=camera.position;
    // Above the deck, or looking straight into the city, only the sun
    // projection is visible. Keep the sky available for low water mirrors.
    if(eye.y>=cloudBase || (eye.y>250 && camera.getWorldDirection(forward).y< -Math.sin(camera.getEffectiveFOV()*Math.PI/360))){
      for(const cache of caches)cache.weight.value=0;
      return;
    }
    position.value.set(eye.x+drift.value.x*cloudSpan,eye.y,eye.z+drift.value.y*cloudSpan);
    const travel=caches[current].anchor.value.distanceToSquared(position.value);
    // Let the existing projection follow a long pan until the view settles.
    // A new sun, first exposure or teleport needs an immediate clean image.
    const changed=skySetting!==setting;
    if(changed || (!moving && travel>400**2) || travel>3000**2){
      const next=1-current;
      bakeSky(caches[next].target);
      caches[next].anchor.value.copy(position.value);
      transition=!changed && time>0 && travel<3000**2?time:-Infinity;
      current=next;
      skySetting=setting;
    }
    if(time<transition)transition=-Infinity;
    const weight=Math.min(1,(time-transition)/.65);
    caches[current].weight.value=weight;
    caches[1-current].weight.value=1-weight;
  }

  // Project onto the light's ray, including the height of each receiver.
  const sheet=positionWorld.xz.add(sun.xz.mul(positionWorld.y.negate().add(cloudBase).div(sun.y.max(.2))));
  const cover=texture(shade.texture,sheet.div(cloudSpan).add(drift)).level(1.6).r;
  const transmission=cover.mul(mix(.54,.42,dark)).oneMinus();
  // Water adds its own specular highlight outside the shadow pass. Dense
  // clouds leave diffuse moonlight but almost no sharp glint on the water.
  const glint=Fn(()=>{
    const visibility=float(1).toVar();
    If(dark.greaterThan(.5),()=>{visibility.subAssign(cover.mul(.96))});
    return visibility;
  })();

  function projection(ray){
    // Reproject a moving observer through the optical centre of the layer.
    // Camera turns, wind and reflected views all share one directional cache.
    return Fn(()=>{
      const result=vec4(0).toVar();
      for(const {anchor,target,weight} of caches){
        If(weight.greaterThan(0),()=>{
          const offset=cameraPosition.xz.add(drift.mul(cloudSpan)).sub(anchor.xz);
          const along=ray.xz.mul(cameraPosition.y.negate().add(midHeight).max(1)).add(offset.mul(ray.y));
          const up=anchor.y.negate().add(midHeight).mul(ray.y).max(0);
          const st=along.div(along.lengthSq().add(up.pow2()).sqrt().add(up).max(.001)).mul(.5).add(.5);
          result.addAssign(texture(target.texture,st).level(0).mul(weight));
        });
      }
      return result;
    })();
  }

  function fade(ray){
    return smoothstep(.06,.27,ray.y).mul(smoothstep(950,cloudBase,cameraPosition.y).oneMinus());
  }

  function composite(ray,backdrop,glow,late,phase,mu,disc){
    const weights=projection(ray);
    const ambient=mix(vec3(.225,.305,.445),vec3(.25,.145,.214),late);
    const direct=mix(vec3(.95,.92,.81),vec3(1.13,.48,.19),late);
    // Weather detail at the integrated height breaks up soft, distant edges.
    const height=weights.g.div(weights.a.max(.04)).mul(thickness).add(cloudBase);
    const point=cameraPosition.xz.add(ray.xz.mul(height.sub(cameraPosition.y).div(ray.y.max(.06))));
    const fine=texture(field,point.div(cloudSpan).add(drift).mul(6)).g.sub(.54);
    const grain=fine.mul(smoothstep(.15,.55,ray.y));
    const light=ambient.mul(weights.a).add(direct.mul(weights.r)).add(weights.g.mul(.37))
      .add(glow.mul(weights.b.mul(mu.pow(6).mul(.72).add(.12)).add(weights.r.mul(phase))));
    const clear=backdrop.add(glow.mul(disc).mul(1.45));
    return clear.add(light.sub(clear.mul(weights.a)).mul(grain.mul(.36).add(1)).mul(fade(ray)));
  }
  return {update,composite,transmission,glint,projection,fade};
}
