import * as THREE from 'three';

// A fixed, repeating field keeps the clouds registered to world directions
// in both the camera and its mirror, even when switching comparison modes.
export function cloudNoise(){
  const data=new Uint8Array(256*256);
  let seed=1357;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const noise=new THREE.DataTexture(data,256,256,THREE.RedFormat);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.generateMipmaps=true;
  noise.minFilter=THREE.LinearMipmapLinearFilter;
  noise.magFilter=THREE.LinearFilter;
  noise.needsUpdate=true;
  return noise;
}

export function atmosphericSky(background){
  const noise=cloudNoise();
  return new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    uniforms:{horizon:{value:background},zenith:{value:new THREE.Color()},
      solar:{value:new THREE.Vector3()},glow:{value:new THREE.Color()},
      noiseMap:{value:noise},evening:{value:0},dark:{value:0}},
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,zenith,solar,glow;
      uniform sampler2D noiseMap;
      uniform float evening,dark;
      float field(vec2 p){
        vec2 f=fract(p);
        return texture2D(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      float clouds(vec2 p){
        mat2 turn=mat2(1.72,1.13,-1.13,1.72);
        float n=0.,a=.48;
        for(int i=0;i<6;i++){
          n+=a*field(p);
          p=turn*p+19.2;
          a*=.53;
        }
        return n;
      }
      void main(){
        vec3 v=normalize(ray);
        float h=max(v.y,0.);
        float mu=dot(v,solar),s=max(mu,0.);
        float daylight=1.-dark;
        // Long optical path near the horizon, cool zenith and forward scattering.
        vec3 top=zenith*mix(vec3(.48,.68,.91),vec3(.22,.32,.62),evening);
        vec3 sky=mix(horizon,top,1.-exp(-3.9*h));
        sky+=evening*vec3(.23,.053,.028)*exp(-22.*(h-.17)*(h-.17));
        float phase=.028/pow(1.64-1.6*mu,1.25);
        sky+=glow*(phase+.065*(1.+mu*mu)*exp(-3.*h));
        vec2 p=v.xz/(h+.085);
        p=mat2(.92,.39,-.39,.92)*p;
        vec2 uv=p*vec2(2.4,5.9)+vec2(31.,48.);
        float n=clouds(uv);
        float opacity=smoothstep(.435,.69,n)*smoothstep(.01,.21,h);
        vec3 light=mix(vec3(1.,.99,.96),vec3(1.,.59,.32),evening);
        vec3 shade=mix(vec3(.44,.55,.68),vec3(.46,.33,.39),evening);
        // Estimate self-shadowing from the cloud field towards the sun.
        // It lights the sun-facing edges even when the disc is off screen.
        vec2 sunward=mat2(.92,.39,-.39,.92)*solar.xz;
        float ridge=n-clouds(uv+.32*sunward*vec2(1.,2.45));
        float body=smoothstep(.48,.79,n-.46*ridge);
        vec3 cloud=mix(light,shade,body);
        cloud+=glow*(.24*pow(s,4.)+phase*.42+.34*smoothstep(.03,.23,ridge));
        vec2 cirrusUV=p*vec2(1.8,12.)+vec2(3.,8.);
        float wisps=smoothstep(.49,.82,clouds(cirrusUV))*smoothstep(.08,.48,h);
        sky=mix(sky,light,.15*wisps*daylight);
        sky=mix(sky,mix(cloud,vec3(.037,.055,.102),dark),opacity*mix(.76,.42,dark));
        sky+=vec3(.022,.010,.005)*dark*exp(-11.*h);
        float disc=smoothstep(.99992,.99998,s);
        sky+=glow*disc*daylight*(1.-opacity);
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
  uniform vec2 stepUV;
  uniform mat4 inverseProjection;
  uniform vec3 tint;
  uniform float gain;
  uniform bool printLook;
  void main(){
    vec3 c=texture2D(source,st).rgb;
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
    // Gentle contrast around middle grey, preserving black and white.
    float luminance=dot(c,vec3(.2126,.7152,.0722));
    c+=.45*c*(1.-c)*(luminance-.28);
    if(printLook){
      // A warm silver print with a soft toe and a stable fine grain.
      float grey=dot(c,vec3(.29,.61,.10));
      float paper=.008+pow(grey,1.13)/(.84+.30*grey);
      vec2 r=st-.5;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      c=mix(paper*vec3(1.065,.978,.815),c,.12);
      c*=1.-.34*dot(r,r);
      c+=grain*.056*sqrt(max(paper,0.));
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
    stepUV:new THREE.Vector2(),tint:new THREE.Color(),gain:0,printLook:false});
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
