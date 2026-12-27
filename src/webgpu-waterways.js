import {DataTexture,Matrix4,MeshBasicNodeMaterial,Sphere,Vector2,Vector3} from 'three/webgpu';
import {attribute,cameraPosition,clamp,dot,length,mix,positionLocal,positionWorld,
  reflector,screenUV,smoothstep,texture,uniform,vec2,vec3} from 'three/tsl';
import {riverBanks} from './water-banks.js';

export const waterReflectionLayer=28;

// Reflected rays travel past the far shore. Leave room for the skyline
// behind it, measuring from the nearest edge of each batch. The silhouettes
// of pedestrians disappear into the ripples much sooner than buildings.
const bounds=new Sphere();
export function inReflection(mesh,eye,range){
  const batch=mesh.boundingSphere!==undefined?mesh:mesh.geometry;
  if(!batch.boundingSphere)batch.computeBoundingSphere();
  bounds.copy(batch.boundingSphere).applyMatrix4(mesh.matrixWorld);
  const margin=mesh.userData.visitors?30:360;
  return bounds.distanceToPoint(eye)<range+margin;
}

const bands=[
  [.96,.28,.9,.40,1.06],
  [-.38,.92,2.25,.75,1.91],
  [.68,-.73,5.7,.55,3.20],
  [-.80,.60,14.3,.30,4.90]
];

// Anchor wind patches to the city, even across independently loaded tiles.
// Reuse the sky's mipmapped noise and scene clock without waking a still map.
export function waterWind({noise,clock,late,dark},grazing){
  const p=positionWorld.xz;
  const broad=texture(noise,p.mul(vec2(.00049,.0012)).add(clock.mul(vec2(.00036,.00021)))).a;
  const gusts=texture(noise,p.mul(vec2(.0014,.0045)).add(clock.mul(vec2(.00061,.00083)))).g;
  const wind=broad.sub(.54).mul(.7).add(gusts.sub(.52).mul(.27));
  const sheen=smoothstep(.49,.78,broad.add(gusts.sub(.54).mul(.32)));
  const daylight=mix(vec3(.031,.144,.222),vec3(.026,.111,.178),late);
  const body=mix(daylight,vec3(.004,.026,.05),dark).mul(wind.add(1));
  const tint=mix(mix(vec3(.057,.11,.148),vec3(.152,.098,.069),late),vec3(.012,.023,.044),dark);
  const sky=tint.mul(sheen.mul(.57).add(grazing.mul(.68)));
  return {colour:body.add(sky),wind};
}

function openWater(geometry,mobile){
  const {map,uv,metresPerTexel}=riverBanks(geometry,mobile);
  const transform=uniform(uv);
  const st=positionLocal.xz.mul(transform.xy).add(transform.zw);
  // Average the wet area in a roughly 10 m neighbourhood. Leave some
  // current even in very narrow channels with a bank on both sides.
  const wet=texture(map,st).level(Math.max(0,Math.log2(10/metresPerTexel))).r;
  return mix(.32,1,smoothstep(.35,.95,wet));
}

function waterMaterial(source,mesh,reflection,lighting,mobile){
  const material=new MeshBasicNodeMaterial().copy(source);
  material.vertexColors=false;
  const time=uniform(0),range=uniform(0);
  const basin=mesh.userData.waterKind==='basin';
  const {horizon,zenith,direction,glow,late,dark}=lighting;
  const p=positionWorld.xz;
  const flow=attribute('waterFlow','vec2');
  const edge=basin?clamp(attribute('waterEdge','float'),0,1):openWater(mesh.geometry,mobile);
  const sight=cameraPosition.sub(positionWorld).toVar();
  const distance=length(sight);
  const view=sight.normalize();
  const {wind,colour}=waterWind(lighting,view.y.oneMinus());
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
  // A second, shorter cross-current breaks up the regular wave fronts.
  // Implicit derivatives filter the texture along foreshortened sightlines.
  const chop=texture(lighting.noise,p.mul(vec2(.034,.072)).add(time.mul(vec2(.012,.017)))).gr;
  slope=slope.add(chop.sub(vec2(.54,.52)).mul(1.55))
    .mul(wind.mul(1.8).add(1).clamp(.5,1.45)).mul(edge.mul(basin ? .026 : .042)).toVar();
  const normal=vec3(slope.x.negate(),1,slope.y.negate()).normalize();
  const grazing=clamp(dot(normal,view),0,1).oneMinus();
  const fresnel=grazing.pow(3.5).mul(.84).add(.12);
  const skyRay=view.negate().reflect(normal);
  const sky=mix(horizon,zenith,smoothstep(0,.6,skyRay.y)).mul(mix(.81,1,dark));
  const bed=colour.mul(basin?vec3(.86,.74,.7):vec3(.78,.68,.57));

  // Keep reflected silhouettes sharp at a still shoreline and let the
  // normal field spread lights into moving streaks over open water.
  const offset=slope.mul(vec2(-.19,.24)).mul(grazing.mul(.75).add(.25));
  const uv=screenUV.flipX().add(offset).clamp(.001,.999);
  const coverage=smoothstep(range.mul(.67),range.max(.001),distance).oneMinus();
  // A strip beyond the mirror at eye level still picks up the far bank.
  // Dampen the bright horizon there to avoid a white line along the quay.
  const backdrop=mix(colour,sky,mix(.12,1,smoothstep(.02,.28,view.y)));
  const reflected=mix(backdrop,reflection.sample(uv).rgb.mul(vec3(.82,.93,.98)),coverage.mul(.97));
  const halfVector=direction.add(view).normalize();
  const facing=clamp(dot(normal,halfVector),0,1);
  const glint=facing.pow(basin?125:75).mul(mix(.12,.24,late))
    .add(facing.pow(basin?760:370).mul(mix(.47,.75,late)));
  // Keep the reflected skyline at eye height. From above, let the larger
  // colour variations take over as the city reflection runs out of range.
  const aerial=smoothstep(150,740,distance).mul(smoothstep(.035,.26,view.y));
  const water=mix(mix(bed,reflected,fresnel),colour,aerial.mul(.9));
  material.colorNode=water.mul(mix(.59,1,edge)).add(glow.mul(glint));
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
  let source,height,eyeHeight,reach,lastHeight,lastReach,lastSetting,lastCivic;
  return {
    begin(camera){
      source=null;
      reach=0;
      height=-Infinity;
      eyeHeight=camera.getWorldPosition(point).y;
    },
    surface(material,mesh){
      let entry=materials.get(mesh);
      if(!entry){
        entry=waterMaterial(material,mesh,image,lighting,mobile);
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
        reach=Math.max(reach,entry.range.value);
      }
      return entry.material;
    },
    capture(camera,setting,civic,reuse,objects){
      if(!source)return;
      if(camera.coordinateSystem!==renderer.coordinateSystem){
        camera.coordinateSystem=renderer.coordinateSystem;
        camera.updateProjectionMatrix();
      }
      camera.updateWorldMatrix(true,false);
      renderer.getDrawingBufferSize(size);
      if(reuse && mirror.reflector.hasOutput && height===lastHeight && reach===lastReach && setting===lastSetting &&
        civic===lastCivic && view.equals(camera.matrixWorld) &&
        projection.equals(camera.projectionMatrix) && size.equals(lastSize))return;
      // Only build the reflection layer when a new capture is due. The
      // caller restores each mesh's original layers after the main pass.
      point.setFromMatrixPosition(camera.matrixWorld);
      if(scene.matrixWorldAutoUpdate)scene.updateMatrixWorld();
      for(const [mesh,material] of objects){
        if(mesh.visible && !mesh.userData.waterKind && !mesh.userData.poolExtent && material.colorWrite &&
          (material.depthWrite || material.transparent || mesh.renderOrder===-2) &&
          inReflection(mesh,point,reach))mesh.layers.enable(waterReflectionLayer);
      }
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
      lastReach=reach;
    }
  };
}
