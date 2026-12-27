import * as THREE from 'three';

// Sample a depth-only view of the visible 3D layers. Lambert already supplies
// view-space normals and positions, including those of instanced window bays.
const sampling=`
uniform sampler2D atlasDepth;
uniform vec2 atlasSize;
uniform mat4 atlasInverse;
uniform float atlasStrength;
uniform bool atlasMoving;

float atlasVisibility(vec3 viewPos, vec3 faceNormal){
  float distanceM=-viewPos.z;
  float gain=atlasStrength*(1.-smoothstep(3200.,4900.,distanceM));
  if(gain<=0.)return 1.;
  vec2 uv=gl_FragCoord.xy/atlasSize;
  float pixelM=2.*distanceM*atlasInverse[1][1]/atlasSize.y;
  // At district scale a single pixel spans several metres. Widen the
  // footprint for whole buildings, and avoid resampling the same pixels.
  float reach=clamp(7.*pixelM,3.4+1.6*smoothstep(.08,.55,pixelM),22.);
  float radius=clamp(.9*reach/pixelM,3.,85.);
  float broad=smoothstep(8.,26.,radius);
  int taps=int(mix(atlasMoving?12.:16.,atlasMoving?24.:48.,broad)+.5);
  float bias=max(.012,.035*pixelM);
  float blocked=0.,contact=0.;
  // A spiral concentrates samples near the joint without a temporal jitter.
  vec2 ray=vec2(.879,.477);
  const mat2 rotateRay=mat2(-.73737,.67549,-.67549,-.73737);
  for(int i=0;i<taps;i++){
    float t=(float(i)+.5)/float(taps);
    vec2 tap=uv+ray*(1.25+radius*t*t)/atlasSize;
    ray=rotateRay*ray;
    if(any(lessThan(tap,vec2(0.)))||any(greaterThanEqual(tap,vec2(1.))))continue;
    // Reconstruct the centre of the actual texel to keep flat walls flat.
    tap=(floor(tap*atlasSize)+.5)/atlasSize;
    float depth=texture2D(atlasDepth,tap).x;
    vec4 samplePos=atlasInverse*vec4(tap*2.-1.,depth*2.-1.,1.);
    vec3 offset=samplePos.xyz/samplePos.w-viewPos;
    float len=max(length(offset),.001);
    float cosine=(dot(faceNormal,offset)-bias)/len;
    float facing=max(cosine-.045,0.);
    blocked+=facing*(1.-smoothstep(.45,reach,len));
    contact+=facing*(1.-smoothstep(.045,.84,len));
  }
  float cap=mix(.72,.52,smoothstep(.1,1.5,pixelM));
  return 1.-gain*min(cap,(blocked*3.45+contact*2.15)/float(taps));
}
`;

export function ambientOcclusion(){
  const depth=new THREE.DepthTexture(1,1);
  const buffer=new THREE.WebGLRenderTarget(1,1,{depthTexture:depth});
  const override=new THREE.MeshDepthMaterial({colorWrite:false,side:THREE.DoubleSide});
  const uniforms={
    atlasDepth:{value:depth},atlasInverse:{value:new THREE.Matrix4()},
    atlasSize:{value:new THREE.Vector2()},atlasStrength:{value:0},atlasMoving:{value:false}
  };
  const prepared=new WeakSet();
  function prepare(material){
    // The depth override omits cutouts, so a leaf cannot safely sample it.
    if(material.alphaTest>0 || prepared.has(material))return;
    prepared.add(material);
    const build=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-atlas-ao';
    material.onBeforeCompile=function(shader,renderer){
      build.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      // Granite already fetched AO together with roughness and height at
      // the displaced UV. Keep Three's indirect lighting and specular terms.
      const ao=material.userData.granite
        ? THREE.ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','properties.r')
        : '#include <aomap_fragment>';
      shader.fragmentShader=sampling+shader.fragmentShader.replace('#include <aomap_fragment>',`
        ${ao}
        float visibility=atlasVisibility(-vViewPosition,nonPerturbedNormal);
        reflectedLight.indirectDiffuse *= visibility;
        #ifdef STANDARD
          reflectedLight.indirectSpecular *= mix(1.,visibility,.72);
        #endif
      `);
    };
  }

  function capture(renderer,scene,camera,objects,strength,moving=false){
    uniforms.atlasStrength.value=strength;
    uniforms.atlasMoving.value=moving;
    if(!strength)return;
    const size=renderer.getDrawingBufferSize(uniforms.atlasSize.value);
    buffer.setSize(size.x,size.y);
    uniforms.atlasInverse.value.copy(camera.projectionMatrixInverse);
    const prior=renderer.getRenderTarget();
    const mask=camera.layers.mask, previous=scene.overrideMaterial;
    const shadows=renderer.shadowMap.enabled;
    const layerMasks=objects.map(([mesh])=>mesh.layers.mask);
    try{
      // Restrict this pass to the same meshes as the direct-light pass.
      camera.layers.set(30);
      // Opaque depth override cannot represent cutout leaves.
      for(const [mesh] of objects)if(!mesh.material.alphaTest && !mesh.userData.receiveOnly)mesh.layers.enable(30);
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
