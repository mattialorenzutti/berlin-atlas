import {DataTexture,Matrix4,MeshBasicNodeMaterial,Vector2,Vector3} from 'three/webgpu';
import {attribute,cameraPosition,clamp,dot,length,mix,positionWorld,
  reflector,screenUV,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';

export const waterReflectionLayer=28;

const bands=[
  [.96,.28,.9,.40,1.06],
  [-.38,.92,2.25,.75,1.91],
  [.68,-.73,5.7,.55,3.20],
  [-.80,.60,14.3,.30,4.90]
];

function waterMaterial(source,kind,reflection,lighting){
  const material=new MeshBasicNodeMaterial().copy(source);
  material.vertexColors=false;
  const time=uniform(0),range=uniform(0);
  const basin=kind==='basin';
  const {horizon,zenith,direction,glow,late,dark}=lighting;
  const p=positionWorld.xz;
  const flow=attribute('waterFlow','vec2');
  const edge=clamp(attribute('waterEdge','float'),0,1);
  const advectA=time.mod(12),advectB=time.add(6).mod(12);
  const phaseBlend=advectA.sub(6).abs().div(6);
  let slope=vec2(0);
  for(const [x,z,k,amplitude,speed] of bands){
    const axis=vec2(x,z);
    const spatial=dot(p,axis).mul(k);
    const resolved=smoothstep(.45,2.45,spatial.fwidth()).oneMinus();
    const across=dot(p,vec2(-z,x)).mul(.26*k);
    const phase=spatial.add(across.add(time.mul(.23)).sin().mul(1.3)).sub(time.mul(speed));
    // Stagger the phase resets so changing current across adjacent
    // triangles never accumulates a discontinuity as time advances.
    const drift=dot(flow,axis).mul(basin ? .10 : .5).mul(k);
    const wave=mix(phase.sub(advectA.mul(drift)).sin(),phase.sub(advectB.mul(drift)).sin(),phaseBlend);
    slope=slope.add(axis.mul(wave.mul(resolved).mul(amplitude)));
  }
  slope=slope.mul(edge.mul(basin ? .027 : .05)).toVar();
  const normal=vec3(slope.x.negate(),1,slope.y.negate()).normalize();
  const sight=cameraPosition.sub(positionWorld).toVar();
  const view=sight.normalize();
  const grazing=clamp(dot(normal,view),0,1).oneMinus();
  const fresnel=grazing.pow(3.5).mul(.84).add(.12);
  const skyRay=view.negate().reflect(normal);
  const sky=mix(horizon,zenith,smoothstep(0,.6,skyRay.y)).mul(mix(.81,1,dark));
  const ink=basin?vec3(.071,.163,.174):vec3(.056,.133,.132);
  // Broad patches of wind remain legible when fine waves are subpixel.
  const wind=p.x.mul(.024).add(p.y.mul(.013)).sin()
    .mul(p.y.mul(.031).sub(p.x.mul(.009)).sin()).mul(.09).add(1);
  const bed=horizon.mul(ink).mul(mix(1,.57,dark)).mul(edge.mul(.22).add(.78)).mul(wind);

  // Keep reflected silhouettes sharp at a still shoreline and let the
  // normal field spread lights into moving streaks over open water.
  const offset=slope.mul(vec2(-.19,.24)).mul(grazing.mul(.75).add(.25));
  const uv=screenUV.flipX().add(offset).clamp(.001,.999);
  const distance=length(sight);
  const coverage=smoothstep(range.mul(.67),range.max(.001),distance).oneMinus();
  const reflected=mix(sky,reflection.sample(uv).rgb,coverage.mul(.94));
  const halfVector=direction.add(view).normalize();
  const facing=clamp(dot(normal,halfVector),0,1);
  const glint=facing.pow(basin?125:75).mul(mix(.12,.24,late))
    .add(facing.pow(basin?760:370).mul(mix(.47,.75,late)));
  material.colorNode=mix(bed,reflected,fresnel).add(glow.mul(glint));
  return {material,time,range};
}

export function waterways(renderer,scene,lighting,mobile){
  // All surfaces are within 43 cm vertically. Share one render target and
  // prioritize the highest visible plane so its quays receive correct clips.
  const mirror=reflector({resolutionScale:mobile ? .3 : .46,bounces:false});
  mirror.target.rotation.x=-Math.PI/2;
  const blank=new DataTexture(new Uint8Array(4),1,1);
  blank.needsUpdate=true;
  const image=texture(blank);
  const materials=new WeakMap();
  const view=new Matrix4(),projection=new Matrix4(),size=new Vector2(),lastSize=new Vector2();
  const point=new Vector3();
  let source,height,eyeHeight,lastHeight,lastSetting,lastCivic;
  return {
    begin(camera){
      source=null;
      height=-Infinity;
      eyeHeight=camera.getWorldPosition(point).y;
    },
    surface(material,mesh){
      let entry=materials.get(mesh);
      if(!entry){
        entry=waterMaterial(material,mesh.userData.waterKind,image,lighting);
        materials.set(mesh,entry);
        mesh.geometry.addEventListener('dispose',()=>entry.material.dispose());
      }
      entry.time.value=mesh.userData.waterTime??0;
      entry.range.value=mesh.userData.waterNear?mesh.userData.waterRange:0;
      if(entry.range.value>0){
        const position=mesh.geometry.attributes.position;
        mesh.updateWorldMatrix(true,false);
        point.fromBufferAttribute(position,0).applyMatrix4(mesh.matrixWorld);
        if(point.y>height && point.y+.04<eyeHeight){
          source=entry.material;
          height=point.y;
        }
        if(point.y+.04>=eyeHeight)entry.range.value=0;
      }
      return entry.material;
    },
    capture(camera,setting,civic,reuse){
      if(!source)return;
      if(camera.coordinateSystem!==renderer.coordinateSystem){
        camera.coordinateSystem=renderer.coordinateSystem;
        camera.updateProjectionMatrix();
      }
      camera.updateWorldMatrix(true,false);
      renderer.getDrawingBufferSize(size);
      if(reuse && mirror.reflector.hasOutput && height===lastHeight && setting===lastSetting &&
        civic===lastCivic && view.equals(camera.matrixWorld) &&
        projection.equals(camera.projectionMatrix) && size.equals(lastSize))return;
      mirror.target.position.y=height;
      mirror.target.updateMatrixWorld();
      mirror.reflector.getVirtualCamera(camera).layers.set(waterReflectionLayer);
      mirror.reflector.updateBefore({renderer,scene,camera,material:source});
      image.value=mirror.value;
      view.copy(camera.matrixWorld);
      projection.copy(camera.projectionMatrix);
      lastSize.copy(size);
      lastSetting=setting;
      lastCivic=civic;
      lastHeight=height;
    }
  };
}
