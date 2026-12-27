import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Shared horizontal mirror for any set of equally sized basins. Each
// plane retains its own edge UVs and uses common coordinates for waves.
export const pool={x:0,z:237.5,w:36,d:48,y:.52};
export function reflectingPool(basins=[pool],centre=pool){
  const planeFor=({x,z,w,d})=>new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2)
    .translate(x-centre.x,0,z-centre.z);
  const planes=basins.map(planeFor);
  const mesh=new THREE.Mesh(mergeGeometries(planes),new THREE.MeshBasicMaterial({color:0x547681}));
  mesh.name='Großer Platz · reflecting water gardens';
  mesh.position.set(centre.x,centre.y,centre.z);
  mesh.userData.noSunCast=true;
  mesh.userData.waveTime=new THREE.Uniform(0);
  mesh.userData.poolExtent=new THREE.Vector2(basins[0].w,basins[0].d);
  mesh.userData.poolBounds=planes.map(plane=>{
    plane.computeBoundingBox();
    plane.dispose();
    return plane.boundingBox;
  });
  return mesh;
}

function poolVisibility(mesh){
  const frustum=new THREE.Frustum(),projection=new THREE.Matrix4(),bounds=new THREE.Box3();
  return camera=>{
    camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true,false);
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
      camera.coordinateSystem,camera.reversedDepth);
    let distance=Infinity;
    for(const basin of mesh.userData.poolBounds){
      bounds.copy(basin).applyMatrix4(mesh.matrixWorld);
      if(frustum.intersectsBox(bounds))distance=Math.min(distance,bounds.distanceToPoint(camera.position));
    }
    return distance;
  };
}

// One mirror covers all four basins. Use the nearest visible edge instead
// of the garden centre, and switch to reflected sky before the aerial view.
export const mirrorNear=100,mirrorFar=180;
export function poolReflection(mesh){
  const distance=poolVisibility(mesh);
  return camera=>1-THREE.MathUtils.smoothstep(distance(camera),mirrorNear,mirrorFar);
}

// Wake the renderer only for nearby water in the main camera. The
// reflection is stationary while the surface moves underneath it.
export function poolMotion(mesh){
  const distanceToVisiblePool=poolVisibility(mesh);
  let visible=false,last=-Infinity;
  return (camera,time,enabled,changed,compact)=>{
    if(!enabled || !mesh.visible || mesh.parent?.visible===false){
      visible=false;
      return false;
    }
    if(changed)visible=distanceToVisiblePool(camera)<100;
    if(!visible || (!changed && time-last<(compact?64:48)))return false;
    last=time;
    mesh.userData.waveTime.value=time*.001;
    return true;
  };
}

export function mirroredView(source,mirror,height=pool.y){
  source.updateMatrixWorld();
  // Flip the camera across the water and invert the image's vertical axis
  // to keep the camera right handed, including when looking straight down.
  mirror.matrix.makeScale(1,-1,1).setPosition(0,2*height,0)
    .multiply(source.matrixWorld).scale(new THREE.Vector3(1,-1,1));
  mirror.matrix.decompose(mirror.position,mirror.quaternion,mirror.scale);
  mirror.projectionMatrix.copy(source.projectionMatrix);
  mirror.projectionMatrixInverse.copy(source.projectionMatrixInverse);
  mirror.near=source.near;
  mirror.far=source.far;
  mirror.updateMatrixWorld();
}

const fragmentShader=`
  uniform sampler2D reflection;
  uniform vec2 viewport,extent;
  uniform vec3 skyTint,zenith,solar,sunTint;
  uniform float strength,waveTime,night;
  varying vec2 metres,basin;
  varying vec3 sight;
  void main(){
    vec2 clearance=extent*.5-abs(basin);
    float edge=min(clearance.x,clearance.y);
    vec2 st=gl_FragCoord.xy/viewport;
    st.y=1.-st.y;
    // Short, low capillary waves. Filter them away as the camera rises.
    float footprint=length(fwidth(metres));
    float calm=1.-smoothstep(.04,.22,footprint);
    float x=metres.x,z=metres.y,t=waveTime;
    float a=sin(17.*z+2.7*x-2.1*t+sin(4.*x+z+.38*t));
    float b=sin(31.*z-3.6*x+2.8*t+sin(6.*z+x));
    float c=sin(8.*z+1.7*x-1.4*t+sin(3.*x-.31*t));
    vec2 slope=vec2(.3*a+.24*c,a+.52*b+.45*c)*calm;
    // Lower-frequency ripples remain visible past the short-wave cutoff.
    float swell=sin(3.8*z+.9*x-.92*t+sin(1.7*x-2.2*z+.42*t));
    slope+=vec2(.22*sin(x-1.5*z+.73*t),.65*swell)*(1.-smoothstep(.12,.8,footprint));
    slope*=smoothstep(.39,2.1,edge);
    st+=.0032*slope;
    vec3 reflected=texture2D(reflection,st).rgb;
    vec3 eye=normalize(sight);
    vec3 n=normalize(vec3(-.025*slope.x,1.,-.025*slope.y));
    float fresnel=.065+.9*pow(1.-clamp(dot(eye,n),0.,1.),3.8);
    vec3 ray=reflect(-eye,n);
    vec3 sky=mix(skyTint,zenith,smoothstep(0.,.82,ray.y))*.78;
    float sheen=max(0.,dot(n,normalize(eye+solar)));
    vec3 sun=sunTint*(.14*pow(sheen,96.)+.46*pow(sheen,640.)*calm);
    // A longer, filtered swell still reads from the plaza galleries.
    float swellMask=1.-smoothstep(1.2,3.8,footprint);
    float ripple=sin(.51*z+.16*x-t*.59+sin(.37*x-.24*z)) * swellMask;
    vec3 bed=mix(skyTint*vec3(.047,.115,.138),vec3(.009,.034,.048),night);
    bed*=.72+.28*smoothstep(.2,4.,edge);
    // A near pool leaving the frame must not change a distant pool's tint.
    float localStrength=1.-smoothstep(${mirrorNear.toFixed(1)},${mirrorFar.toFixed(1)},length(sight));
    vec3 reflectionColor=mix(sky,reflected*vec3(.87,.95,.99),min(strength,localStrength));
    vec3 water=mix(bed,reflectionColor,fresnel)*(.97+.055*ripple)+sun;
    // Light spill from the real columns at ±54 / ±159 m, and from the
    // narrow inset along the short return facing the central promenade.
    float across=min(abs(abs(x)-54.),abs(abs(x)-159.));
    float alongLamp=mod(z+12.,24.)-12.;
    float glint=exp(-.0042*across*across-.033*alongLamp*alongLamp);
    float strip=exp(-.55*abs(abs(z)-10.));
    water+=night*vec3(1.,.66,.32)*(.12*glint+.065*strip)*(.88+.12*ripple);
    // The water stops at the modelled coping. Keep just the narrow dark
    // overflow slot, fading it as the opening becomes subpixel.
    float aa=max(.003,fwidth(edge));
    float slot=(1.-smoothstep(.07-aa,.07+aa,edge))*(1.-smoothstep(.07,.25,aa));
    gl_FragColor=vec4(mix(water,bed*.3,slot),1.);
    #include <colorspace_fragment>
  }
`;

// A restricted camera layer shares the real lit meshes. The main ground,
// water, map and city tiles never participate in the reflection pass.
export function poolPass(renderer,scene,mesh,objects,compact){
  const mirror=new THREE.PerspectiveCamera();
  mirror.layers.set(29);
  for(const object of objects)object.layers.enable(29);
  // Preserve fine mouldings and low-light gradients in the reflected hall.
  const target=new THREE.WebGLRenderTarget(1,1,{
    colorSpace:THREE.SRGBColorSpace,resolveDepthBuffer:false,
    samples:Math.min(renderer.capabilities?.maxSamples??0,compact?0:4)
  });
  const size=new THREE.Vector2(1,1),centre=new THREE.Vector3();
  const reflectionStrength=poolReflection(mesh);
  const uniforms={
    waveTime:mesh.userData.waveTime,viewport:{value:size},extent:{value:mesh.userData.poolExtent},
    zenith:{value:new THREE.Color()},solar:{value:new THREE.Vector3()},sunTint:{value:new THREE.Color()},
    night:{value:0},skyTint:{value:new THREE.Color()},strength:{value:0},reflection:{value:target.texture}
  };
  const plain=mesh.material;
  const water=new THREE.ShaderMaterial({
    uniforms,fragmentShader,
    vertexShader:`
      uniform vec2 extent;
      varying vec2 metres,basin;
      varying vec3 sight;
      void main(){
        metres=position.xz;
        basin=(uv-.5)*extent;
        vec4 world=modelMatrix*vec4(position,1.);
        sight=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `
  });
  let last='';
  function setActive(active){
    mesh.material=active ? water : plain;
    if(!active)last='';
  }
  function capture(camera,preset,setting,beforeRender,scale=1){
    if(mesh.material===plain || !mesh.visible || !mesh.parent?.visible)return false;
    uniforms.night.value=Number(setting==='night');
    uniforms.skyTint.value.set(preset.horizon);
    uniforms.zenith.value.set(preset.zenith);
    uniforms.solar.value.fromArray(preset.dir).normalize();
    uniforms.sunTint.value.set(setting==='night'?0:preset.sun);
    uniforms.strength.value=reflectionStrength(camera);
    if(!uniforms.strength.value)return false;
    renderer.getDrawingBufferSize(size).multiplyScalar(scale).ceil();
    // Asynchronous stone maps and the materials toggle also change the reflected scene.
    const key=[setting,size.x,size.y,...camera.matrixWorld.elements,...camera.projectionMatrix.elements,
      ...objects.map(obj=>obj.visible?obj.material?.id+":"+obj.geometry?.id+":"+obj.instanceMatrix?.version:-1)].join('/');
    if(key===last)return false;
    const ratio=Math.min(1,(compact?768:2560)/Math.max(size.x,size.y));
    target.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
    mirroredView(camera,mirror,centre.setFromMatrixPosition(mesh.matrixWorld).y);
    const previous=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
    // A cached material can still sample the previous main-camera cascade
    // when shadow updates are disabled. Keep the mirror independent of it.
    const receivers=objects.filter(obj=>obj.receiveShadow);
    try{
      beforeRender();
      for(const obj of receivers)obj.receiveShadow=false;
      renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      last=key;
    }finally{
      for(const obj of receivers)obj.receiveShadow=true;
      renderer.setRenderTarget(previous);
      renderer.shadowMap.enabled=shadows;
    }
    return true;
  }
  return {setActive,capture};
}
