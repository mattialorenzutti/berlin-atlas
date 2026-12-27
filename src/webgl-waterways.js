import * as THREE from 'three';
import {mirroredView} from './reflecting-pool.js';

const vertexShader=`
  #include <common>
  #include <shadowmap_pars_vertex>
  #include <fog_pars_vertex>
  attribute vec2 waterFlow;
  attribute float waterEdge;
  varying vec2 flow,metres;
  varying float edge;
  varying vec3 sight,screen;
  void main(){
    vec4 worldPosition=modelMatrix*vec4(position,1.);
    vec4 mvPosition=viewMatrix*worldPosition;
    vec3 transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
    metres=worldPosition.xz;
    sight=cameraPosition-worldPosition.xyz;
    flow=waterFlow;
    edge=waterEdge;
    gl_Position=projectionMatrix*mvPosition;
    screen=gl_Position.xyw;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }`;

const fragmentShader=`
  #include <common>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  #include <fog_pars_fragment>
  uniform sampler2D reflection;
  uniform vec3 horizon,zenith,solar,glow;
  uniform float waveTime,basin,reach;
  varying vec2 flow,metres;
  varying float edge;
  varying vec3 sight,screen;

  // World-locked crests stay continuous through the bends. The current
  // changes their speed, while the short cross waves travel upwind.
  vec2 wave(vec2 axis,float k,float speed,float amplitude){
    float phase=k*dot(axis,metres);
    float resolved=1.-smoothstep(.65,3.,fwidth(phase));
    float drift=k*.5*dot(axis,flow)*(1.-basin);
    float bend=sin(dot(metres,vec2(-axis.y,axis.x))*.26*k+.23*waveTime);
    phase+=1.3*bend-speed*waveTime*mix(.46,1.,basin);
    // Crossfade two short advection intervals. Accumulating variable
    // current indefinitely would stretch wave crests around the bends.
    vec2 elapsed=mod(waveTime+vec2(0.,6.),12.);
    vec2 crest=sin(vec2(phase)-drift*elapsed);
    return axis*amplitude*resolved*mix(crest.x,crest.y,abs(elapsed.x-6.)/6.);
  }
  void main(){
    vec2 slope=wave(vec2(.8,.6),.90,.88,.4)
              +wave(vec2(-.28,.96),2.25,1.65,.75)
              +wave(vec2(.6,.8),5.7,2.43,.55)
              +wave(vec2(-.96,.28),14.3,-3.82,.3);
    slope*=edge*mix(.05,.027,basin);
    vec3 n=normalize(vec3(slope.x,1.,slope.y));
    vec3 v=normalize(sight);
    float grazing=1.-clamp(dot(n,v),0.,1.);
    float fresnel=.12+.84*pow(grazing,3.5);
    vec3 sky=mix(horizon,zenith,.85*sqrt(max(v.y,0.)));
    vec3 bed=horizon*mix(vec3(.056,.133,.132),vec3(.071,.163,.174),basin);
    float wind=1.+.09*sin(dot(metres,vec2(.024,.013)))*sin(dot(metres,vec2(-.009,.031)));
    bed*=wind*mix(.78,1.,edge);
    vec3 reflected=sky;
    if(reach>0.){
      vec2 uv=.5+.5*screen.xy/screen.z*vec2(1.,-1.);
      vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
      uv+=.15*vec2(tilt.x,-tilt.y+tilt.z);
      float weight=1.-smoothstep(.67,1.,length(sight)/reach);
      reflected=mix(sky,texture2D(reflection,uv).rgb,weight);
    }
    float shade=getShadowMask();
    bed*=mix(.43,1.,shade);
    float shine=clamp(dot(n,normalize(v+solar)),0.,1.);
    vec3 glint=glow*(.15*pow(shine,96.)+.8*pow(shine,850.));
    gl_FragColor=vec4(mix(bed,reflected,fresnel)+glint*shade,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

// Use the water surface as an oblique near plane, so even a single merged
// building and foundation mesh cannot reflect its submerged underside.
function clipBelow(mirror,height){
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-height).applyMatrix4(mirror.matrixWorldInverse);
  const clip=new THREE.Vector4(...plane.normal,plane.constant);
  const corner=new THREE.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1)
    .applyMatrix4(mirror.projectionMatrixInverse);
  if(clip.dot(corner)<=0)return false;
  clip.multiplyScalar(2/clip.dot(corner));
  const p=mirror.projectionMatrix.elements;
  p[2]=clip.x;
  p[6]=clip.y;
  p[10]=clip.z+1;
  p[14]=clip.w;
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  return true;
}

export function waterwayPass(renderer,scene,sun,sky,haze,compact){
  const mirror=new THREE.PerspectiveCamera(),size=new THREE.Vector2();
  mirror.layers.set(28);
  const target=new THREE.WebGLRenderTarget(1,1,{colorSpace:THREE.SRGBColorSpace});
  const materials=new WeakMap();
  let last='',height=-Infinity;

  function surface(mesh){
    const data=mesh.userData,plain=mesh.material;
    if(!materials.has(mesh)){
      const {horizon,zenith,solar,glow}=haze.material.uniforms;
      materials.set(mesh,new THREE.ShaderMaterial({
        lights:true,fog:true,
        uniforms:{...THREE.UniformsUtils.merge([THREE.UniformsLib.lights,THREE.UniformsLib.fog]),
          horizon,zenith,solar,glow,reflection:{value:target.texture},
          waveTime:{value:0},reach:{value:0},basin:{value:Number(data.waterKind==='basin')}},
        vertexShader,fragmentShader,side:plain.side,depthWrite:plain.depthWrite,
        polygonOffset:plain.polygonOffset,polygonOffsetFactor:plain.polygonOffsetFactor,
        polygonOffsetUnits:plain.polygonOffsetUnits
      }));
      const shader=materials.get(mesh);
      mesh.geometry.addEventListener('dispose',()=>shader.dispose());
    }
    const material=materials.get(mesh);
    material.uniforms.waveTime.value=data.waterTime??0;
    material.uniforms.reach.value=data.waterNear ? data.waterRange : 0;
    if(data.waterNear)height=Math.max(height,data.waterBounds[0].max.y);
    return material;
  }

  function capture(camera,objects,setting,breezeOnly,beforeRender,scale){
    const level=height;
    height=-Infinity;
    if(!Number.isFinite(level)){last='';return false}
    camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    const ratio=Math.min(scale,(compact?640:1280)/Math.max(size.x,size.y));
    size.multiplyScalar(ratio).round();
    const key=[setting,level,size.x,size.y,...camera.matrixWorld.elements,...camera.projectionMatrix.elements].join('/');
    if(breezeOnly && key===last)return false;
    mirroredView(camera,mirror,level);
    if(!clipBelow(mirror,level))return false;
    target.setSize(size.x,size.y);
    const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
    const centre=haze.position.clone(),enabled=[];
    function include(object){
      enabled.push([object,object.layers.mask,object.receiveShadow]);
      object.layers.enable(28);
      object.receiveShadow=false;
    }
    try{
      beforeRender();
      include(sun);
      include(sky);
      include(haze);
      haze.position.copy(mirror.position);
      for(const [mesh] of objects){
        if((mesh.material.depthWrite || mesh.renderOrder===-2) && !mesh.userData.receiveOnly && !mesh.userData.poolBounds)include(mesh);
      }
      renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      last=key;
    }finally{
      for(const [object,mask,receive] of enabled){
        object.layers.mask=mask;
        object.receiveShadow=receive;
      }
      haze.position.copy(centre);
      renderer.setRenderTarget(previous);
      renderer.shadowMap.enabled=shadows;
    }
    return true;
  }
  return {surface,capture};
}
