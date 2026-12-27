import * as THREE from 'three';
import {cloudBase,cloudSpan,cloudNoise} from './cloud-field.js';
import {colorGrade} from './post-processing.js';

// Retain Three's built-in fog on all surfaces. Pitch affects the path
// through the low haze layer. Looking straight down keeps the plan clear.
// Short phone frusta already compress the fade to about 1.5 km.
export function atmosphericDepth(fog,distance,altitude,setting,mobile){
  const {smoothstep,lerp}=THREE.MathUtils;
  const pitch=altitude/Math.max(distance,1);
  const path=(1-smoothstep(pitch,.58,.92))*(1-smoothstep(altitude,4200,10500));
  const influence=path*(mobile?smoothstep(distance,140,1800):1);
  const reach=setting==='late'?5350:setting==='night'?6800:6050;
  fog.near=lerp(390+distance,75+.79*distance,influence);
  fog.far=lerp(7800+distance*1.65,reach+distance*1.45,influence);
}

export function atmosphericSky(background){
  const noise=cloudNoise();
  return new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    uniforms:{horizon:{value:background},zenith:{value:new THREE.Color()},
      solar:{value:new THREE.Vector3()},glow:{value:new THREE.Color()},
      noiseMap:{value:noise},drift:{value:new THREE.Vector2()},evening:{value:0},dark:{value:0}},
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,zenith,solar,glow;
      uniform sampler2D noiseMap;
      uniform vec2 drift;
      uniform float evening,dark;
      void main(){
        vec3 v=normalize(ray);
        float h=max(v.y,0.),mu=clamp(dot(v,solar),0.,1.);
        float daylight=1.-dark;
        // Anchor every view to the same colour as fully fogged geometry.
        float air=smoothstep(0.,.13,h);
        vec3 top=zenith*mix(vec3(.32,.57,.92),vec3(.21,.31,.61),evening);
        vec3 sky=mix(horizon,top,1.-exp(-4.5*h));
        float phase=.021/pow(1.57-1.54*mu,1.24);
        sky+=air*(glow*(phase+.17*pow(mu,240.))
          +evening*vec3(.235,.049,.042)*exp(-27.*(h-.155)*(h-.155))
          +dark*vec3(.014,.005,.002)*exp(-11.*h));

        // Two heights within the lower deck give its sunlit shoulders
        // some depth at grazing angles. A higher layer shears in the wind.
        vec2 slope=v.xz/max(.052,h);
        vec2 p=drift+(cameraPosition.xz+slope*max(900.,${cloudBase}.0-cameraPosition.y))/${cloudSpan}.0;
        vec4 base=texture2D(noiseMap,p);
        vec4 crest=texture2D(noiseMap,p+slope*.007);
        float edge=texture2D(noiseMap,p*4.1).g-.54;
        float upstream=texture2D(noiseMap,p+solar.xz*(.012/max(.32,solar.y))).a;
        float ice=texture2D(noiseMap,drift*1.35+vec2(.53,.24)+slope*.31).b;
        // Fold fine edges back into the broad mass near the horizon.
        float detail=smoothstep(.085,.42,h);
        float density=mix(base.a,max(base.r,crest.r-.054)+edge*.17,detail);
        float opacity=smoothstep(.543,.7,density)*smoothstep(.034,.295,h)
          *(1.-smoothstep(950.,${cloudBase}.0,cameraPosition.y));
        float ridge=density-upstream;
        float body=smoothstep(.54,.78,base.a*.58+upstream*.42-.35*ridge+.08*edge);
        vec3 light=mix(vec3(1.04,1.03,1.),vec3(1.19,.59,.32),evening);
        vec3 shade=mix(vec3(.31,.413,.56),vec3(.31,.218,.339),evening);
        float silver=smoothstep(.026,.19,ridge);
        vec3 cloud=mix(light,shade,body);
        cloud+=glow*(phase*.34+silver*(.19+.59*pow(mu,6.)));
        float wisps=smoothstep(.535,.8,ice)*smoothstep(.05,.5,h);
        sky=mix(sky,light,.24*wisps*daylight);
        sky=mix(sky,mix(cloud,vec3(.046,.061,.098),dark),opacity*mix(.92,.45,dark));
        float disc=smoothstep(.999935,.999989,mu);
        sky+=glow*disc*daylight*(1.-opacity)*1.45;
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  });
}

// SunLight packs two orthographic projections into a horizontal shadow atlas.
// Each matrix already includes its tile's scale and offset.
const integrate=`
  #ifdef MANUAL_DEPTH
  uniform highp sampler2D atlas;
  #else
  uniform highp sampler2DShadow atlas;
  #endif
  uniform sampler2D depthMap;
  uniform mat4 inverseProjection,world,nearShadow,farShadow;
  uniform vec3 solar;
  uniform float split;
  varying vec2 st;
  void main(){
    float depth=texture2D(depthMap,st).r;
    vec4 eye=inverseProjection*vec4(st*2.-1.,2.*depth-1.,1.);
    vec3 ray=normalize(eye.xyz);
    float distanceToEnd=min(length(eye.xyz)/eye.w,280.);
    vec3 dir=mat3(world)*ray;
    vec3 origin=world[3].xyz;
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    float sum=0.;
    // Sample more densely near the observer where shafts are narrowest.
    const int steps=48;
    for(int i=0;i<steps;i++){
      float u=(float(i)+jitter)/float(steps);
      float t=distanceToEnd*u*u;
      vec3 p=origin+dir*t;
      mat4 shadow=(-ray.z*t<split)?nearShadow:farShadow;
      vec3 q=(shadow*vec4(p,1.)).xyz;
      #ifdef MANUAL_DEPTH
      float lit=step(q.z,texture2D(atlas,q.xy).r);
      #else
      float lit=texture(atlas,q);
      #endif
      float density=exp(-max(p.y-4.,0.)*.032-t*.011);
      sum+=lit*density*2.*u;
    }
    // Store integrated metres of sunlit air, and a compressed depth for
    // edge-aware reconstruction around nearby figures and column silhouettes.
    float metres=sum*distanceToEnd/float(steps);
    gl_FragColor=vec4(metres/110.,max(dot(dir,solar),0.),0.,sqrt(distanceToEnd/280.));
  }`;

const highlights=`
  uniform sampler2D source;
  uniform vec2 pixel;
  uniform float threshold;
  varying vec2 st;
  void main(){
    vec3 sum=vec3(0.);
    for(int i=0;i<4;i++){
      vec2 signXY=vec2(i%2,i/2)*2.-1.;
      vec3 c=texture2D(source,st+signXY*pixel).rgb;
      float l=dot(c,vec3(.35,.55,.10));
      sum+=c*smoothstep(threshold*.65,threshold*1.45,l);
    }
    gl_FragColor=vec4(sum*.25,1.);
  }`;

const blur=`
  uniform sampler2D source;
  uniform vec2 delta;
  varying vec2 st;
  void main(){
    vec3 sum=texture2D(source,st).rgb*.227;
    sum+=(texture2D(source,st-delta*1.385).rgb+texture2D(source,st+delta*1.385).rgb)*.3162;
    sum+=(texture2D(source,st-delta*3.23).rgb+texture2D(source,st+delta*3.23).rgb)*.0703;
    gl_FragColor=vec4(sum,1.);
  }`;

const composite=`
  varying vec2 st;
  uniform sampler2D source,depthMap,volume,halo;
  uniform vec2 stepUV,pixel;
  uniform mat4 inverseProjection;
  uniform vec3 tint,grade;
  uniform float gain;
  uniform bool printLook;
  void main(){
    vec3 c=texture2D(source,st).rgb;
    const vec3 weightsRGB=vec3(.2126,.7152,.0722);
    #ifdef MOTION
    // During reduced-resolution motion MSAA is off. Blend only diagonal
    // edges with significant contrast, using the source pixel footprint.
    vec3 n=texture2D(source,st+vec2(0.,pixel.y)).rgb;
    vec3 s=texture2D(source,st-vec2(0.,pixel.y)).rgb;
    vec3 e=texture2D(source,st+vec2(pixel.x,0.)).rgb;
    vec3 w=texture2D(source,st-vec2(pixel.x,0.)).rgb;
    vec2 gradient=abs(vec2(dot(n-s,weightsRGB),dot(e-w,weightsRGB)));
    float diagonal=min(gradient.x,gradient.y);
    c=mix(c,(n+s+e+w)*.25,.39*smoothstep(.03,.18,diagonal));
    #endif
    #ifdef VOLUMETRIC
    float depth=texture2D(depthMap,st).r;
    vec4 eye=inverseProjection*vec4(st*2.-1.,2.*depth-1.,1.);
    float d=sqrt(min(1.,length(eye.xyz)/(280.*eye.w)));
    vec2 air=vec2(0.);
    float weights=0.;
    for(int i=0;i<4;i++){
      vec2 signXY=vec2(i%2,i/2)*2.-1.;
      vec4 tap=texture2D(volume,st+signXY*.5*stepUV);
      float w=1./(.0004+(d-tap.a)*(d-tap.a));
      air+=w*tap.rg;
      weights+=w;
    }
    air/=weights;
    float phase=.045+.18*pow(air.g,5.)+.5*pow(air.g,35.);
    c+=tint*air.r*phase*(1.-c);
    #endif
    #ifndef MOTION
    c+=gain*texture2D(halo,st).rgb*(1.-c);
    #endif
    float luminance=dot(c,weightsRGB);
    if(printLook){
      // A warm silver print with a soft toe and a stable fine grain.
      c+=.45*c*(1.-c)*(luminance-.28);
      float grey=dot(c,vec3(.29,.61,.10));
      float paper=.008+pow(grey,1.13)/(.84+.30*grey);
      vec2 r=st-.5;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      c=mix(paper*vec3(1.065,.978,.815),c,.12);
      c*=1.-.34*dot(r,r);
      c+=grain*.056*sqrt(max(paper,0.));
    }else{
      float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
      vec3 warmth=mix(vec3(-.078,.002,.095),vec3(.052,.009,-.042),smoothstep(.025,.52,luminance));
      vec3 curve=(luminance-.32)*grade.x+warmth*grade.z;
      float sat=grade.y*(1.-smoothstep(.05,.48,chroma));
      c=clamp(c+c*(1.-c)*curve+(c-luminance)*sat,0.,1.);
    }
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`;

// Skip both depth resolution and the scattering pass for the comparison
// with rays disabled. Bloom and colour grading stay identical.
export function lightPass(renderer,sun,compact,rays=true,motion=false){
  const size=new THREE.Vector2();
  const frame=new THREE.WebGLRenderTarget(1,1,{
    colorSpace:THREE.SRGBColorSpace,resolveDepthBuffer:rays,
    depthTexture:rays?new THREE.DepthTexture(1,1):null,
    samples:motion?0:Math.min(renderer.capabilities.maxSamples,compact?2:4)
  });
  const surface=()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const volume=rays?surface():null,bright=surface(),soft=surface();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const make=(fragmentShader,values)=>new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,fragmentShader,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    uniforms:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]))
  });
  const common={depthMap:frame.depthTexture,inverseProjection:new THREE.Matrix4()};
  const trace=rays?make(integrate,{...common,world:null,solar:sun.position,atlas:null,split:0,
    nearShadow:sun.shadow.getMatrix(0),farShadow:sun.shadow.getMatrix(1)}):null;
  const extract=make(highlights,{source:frame.texture,pixel:new THREE.Vector2(),threshold:0});
  const smooth=make(blur,{source:null,delta:new THREE.Vector2()});
  const finish=make(composite,{...common,source:frame.texture,volume:volume?.texture,halo:bright.texture,
    stepUV:new THREE.Vector2(),pixel:new THREE.Vector2(),grade:new THREE.Vector3(),tint:new THREE.Color(),gain:0,printLook:false});
  if(rays && renderer.shadowMap.type===THREE.BasicShadowMap)trace.defines.MANUAL_DEPTH=1;
  if(rays)finish.defines.VOLUMETRIC=1;
  if(motion)finish.defines.MOTION=1;
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),finish);
  function draw(material,target){
    quad.material=material;
    renderer.setRenderTarget(target);
    renderer.render(quad,camera);
  }
  function render(scene,view,setting,print=false,scale=1){
    const {x:w,y:h}=renderer.getDrawingBufferSize(size).multiplyScalar(scale).ceil();
    frame.setSize(w,h);
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(frame);
      renderer.render(scene,view);
      const night=setting==='night',late=setting==='late';
      if(rays){
        const scale=compact?3:2;
        volume.setSize(Math.ceil(w/scale),Math.ceil(h/scale));
        common.inverseProjection.copy(view.projectionMatrixInverse);
        trace.uniforms.world.value=view.matrixWorld;
        trace.uniforms.atlas.value=sun.shadow.map.depthTexture;
        // Practical split used by the two-cascade SunLightShadow.
        const near=view.near,far=Math.min(view.far,sun.shadow.camera.far);
        trace.uniforms.split.value=(near+far)*.25+Math.sqrt(near*far)*.5;
        draw(trace,volume);
        finish.uniforms.stepUV.value.set(1/volume.width,1/volume.height);
        finish.uniforms.tint.value.copy(sun.color).multiplyScalar(night ? .11 : late ? 1.3 : .68);
      }
      // Spend the mobile motion budget on geometry resolution instead of three bloom passes.
      if(!motion){
        bright.setSize(Math.ceil(w/4),Math.ceil(h/4));
        soft.setSize(bright.width,bright.height);
        extract.uniforms.pixel.value.set(1/w,1/h);
        extract.uniforms.threshold.value=night ? .21 : late ? .5 : .72;
        draw(extract,bright);
        smooth.uniforms.source.value=bright.texture;
        smooth.uniforms.delta.value.set(1.55/bright.width,0);
        draw(smooth,soft);
        smooth.uniforms.source.value=soft.texture;
        smooth.uniforms.delta.value.set(0,1.55/bright.height);
        draw(smooth,bright);
      }
      finish.uniforms.printLook.value=print;
      colorGrade(finish.uniforms.grade.value,setting);
      if(motion)finish.uniforms.pixel.value.set(1/w,1/h);
      finish.uniforms.gain.value=night ? .32 : .135;
      draw(finish,previous);
    }finally{
      renderer.setRenderTarget(previous);
    }
  }
  function dispose(){
    for(const item of [frame,volume,bright,soft,trace,extract,smooth,finish,quad.geometry])item?.dispose();
  }
  return {render,dispose,rays};
}
