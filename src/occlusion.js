import * as THREE from 'three';

// Sample a depth-only view of the opaque precincts. Lambert already supplies
// view-space normals and positions, including those of instanced window bays.
const sampling=`
uniform sampler2D plazaDepth;
uniform vec2 plazaSize;
uniform mat4 plazaInverse;
uniform float plazaStrength;

float plazaVisibility(vec3 viewPos, vec3 faceNormal){
  float distanceM=-viewPos.z;
  float gain=plazaStrength*(1.-smoothstep(190.,420.,distanceM));
  if(gain<=0.)return 1.;
  vec2 uv=gl_FragCoord.xy/plazaSize;
  float pixelM=2.*distanceM*plazaInverse[1][1]/plazaSize.y;
  float radius=clamp(4.5/pixelM,3.,85.);
  float blocked=0.;
  // A spiral concentrates samples near the joint without a temporal jitter.
  vec2 ray=vec2(.879,.477);
  const mat2 rotateRay=mat2(-.73737,.67549,-.67549,-.73737);
  for(int i=0;i<32;i++){
    float t=(float(i)+.5)/32.;
    vec2 tap=uv+ray*(1.25+radius*t*t)/plazaSize;
    ray=rotateRay*ray;
    if(any(lessThan(tap,vec2(0.)))||any(greaterThanEqual(tap,vec2(1.))))continue;
    // Reconstruct the centre of the actual texel to keep flat walls flat.
    tap=(floor(tap*plazaSize)+.5)/plazaSize;
    float depth=texture2D(plazaDepth,tap).x;
    vec4 samplePos=plazaInverse*vec4(tap*2.-1.,depth*2.-1.,1.);
    vec3 offset=samplePos.xyz/samplePos.w-viewPos;
    float len=max(length(offset),.001);
    float cosine=(dot(faceNormal,offset)-.012)/len;
    blocked+=max(cosine-.045,0.)*(1.-smoothstep(.45,5.,len));
  }
  return 1.-gain*min(.64,blocked*(3.55/32.));
}
`;

export function ambientOcclusion(){
  const depth=new THREE.DepthTexture(1,1);
  const buffer=new THREE.WebGLRenderTarget(1,1,{depthTexture:depth});
  const override=new THREE.MeshDepthMaterial({colorWrite:false});
  const uniforms={
    plazaDepth:{value:depth},plazaInverse:{value:new THREE.Matrix4()},
    plazaSize:{value:new THREE.Vector2()},plazaStrength:{value:0}
  };
  const prepared=new WeakSet();
  function prepare(material){
    if(prepared.has(material))return;
    prepared.add(material);
    const build=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-plaza-ao';
    material.onBeforeCompile=function(shader,renderer){
      build.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.fragmentShader=sampling+shader.fragmentShader.replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse *= plazaVisibility(-vViewPosition,normal);
      `);
    };
  }

  function capture(renderer,scene,camera,objects,strength){
    uniforms.plazaStrength.value=strength;
    if(!strength)return;
    const size=renderer.getDrawingBufferSize(uniforms.plazaSize.value);
    buffer.setSize(size.x,size.y);
    uniforms.plazaInverse.value.copy(camera.projectionMatrixInverse);
    const prior=renderer.getRenderTarget();
    const mask=camera.layers.mask, previous=scene.overrideMaterial;
    const shadows=renderer.shadowMap.enabled;
    const layerMasks=objects.map(([mesh])=>mesh.layers.mask);
    try{
      // Restrict this pass to the same meshes as the direct-light pass.
      camera.layers.set(30);
      for(const [mesh] of objects)mesh.layers.enable(30);
      scene.overrideMaterial=override;
      renderer.shadowMap.enabled=false;
      renderer.setRenderTarget(buffer);
      renderer.render(scene,camera);
    }finally{
      objects.forEach(([mesh],i)=>mesh.layers.mask=layerMasks[i]);
      camera.layers.mask=mask;
      scene.overrideMaterial=previous;
      renderer.shadowMap.enabled=shadows;
      renderer.setRenderTarget(prior);
    }
  }
  return {prepare,capture};
}
