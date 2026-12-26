import {places} from './landmarks.js';
import {skyProbe,interiorLevel} from './plaza-light.js';
import {cloudShade,facadeFinishes,weathered,lawn,leaves,lampHalo,blades} from './webgpu-finishes.js';
import {surface as stoneTexture} from './street.js';
import {parliament,fosterGlass} from './webgpu-reichstag.js';
import {granite} from './webgpu-stone.js';
import {bakeLampLight} from './lamp-shadows.js';
import {effects} from './webgpu-effects.js';
import {waterways,waterReflectionLayer} from './webgpu-waterways.js';
import * as GPU from 'three/webgpu';
import {instancedBufferAttribute, positionGeometry, uniform, sin, fwidth, length, mix, clamp, positionWorldDirection, dot, vec3, vec2, texture, smoothstep, reflector, positionViewDirection, normalView, uv, attribute, step, positionWorld, positionLocal, normalLocal, positionView, materialColor, atan, normalMap, float} from 'three/tsl';
import {cloudNoise} from './atmosphere.js';
import {presets} from './lighting.js';
import {HALL_Z} from './alignment.js';
import {rotundaZ} from './square.js';

export function timer(renderer){
  return renderer.hasFeature('timestamp-query')?new GPU.GPUTimer(renderer):null;
}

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
function atmosphere(horizon,zenith,direction,glow,late,dark,noise,clock){
  const ray=positionWorldDirection;
  const h=clamp(ray.y,0,1);
  const mu=clamp(dot(ray,direction),0,1);
  const top=zenith.mul(mix(vec3(.48,.68,.91),vec3(.22,.32,.62),late));
  const phase=mu.mul(-1.6).add(1.64).pow(-1.25).mul(.028);
  const sky=mix(horizon,top,h.mul(-3.9).exp().oneMinus())
    .add(late.mul(vec3(.23,.053,.028)).mul(h.sub(.17).pow2().mul(-22).exp()))
    .add(glow.mul(phase.add(mu.pow(256).mul(.15))));
  let p=ray.xz.div(h.add(.085)).mul(vec2(2.4,5.9)).add(vec2(31,48)).add(clock.mul(vec2(.012,.003)));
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

function reflectingWater(water,mobile,dark){
  const mirror=reflector({resolutionScale:mobile ? .35 : .55,bounces:false});
  mirror.target.rotation.x=-Math.PI/2;
  water.add(mirror.target);
  const material=new GPU.MeshBasicNodeMaterial();
  const t=uniform(0),x=positionLocal.x,z=positionLocal.z;
  material.waveTime=t;
  // Local metres anchor the ripples as the viewer walks around the rim.
  const footprint=length(fwidth(positionLocal.xz));
  const calm=smoothstep(.04,.22,footprint).oneMinus();
  const a=sin(z.mul(17).add(x.mul(2.7)).sub(t.mul(2.1)).add(sin(x.mul(4).add(z).add(t.mul(.38)))));
  const b=sin(z.mul(31).sub(x.mul(3.6)).add(t.mul(2.8)).add(sin(z.mul(6).add(x))));
  const c=sin(z.mul(8).add(x.mul(1.7)).sub(t.mul(1.4)).add(sin(x.mul(3).sub(t.mul(.31)))));
  const short=vec2(a.mul(.3).add(c.mul(.24)),a.add(b.mul(.52)).add(c.mul(.45))).mul(calm);
  const swell=sin(z.mul(3.8).add(x.mul(.9)).sub(t.mul(.92)).add(sin(x.mul(1.7).sub(z.mul(2.2)).add(t.mul(.42)))));
  const long=vec2(sin(x.sub(z.mul(1.5)).add(t.mul(.73))).mul(.22),swell.mul(.65)).mul(smoothstep(.12,.8,footprint).oneMinus());
  const fresnel=clamp(dot(positionViewDirection,normalView),0,1).oneMinus().pow(4);
  const extent=uniform(water.userData.poolExtent);
  const margin=vec2(.5).sub(uv().sub(.5).abs()).mul(extent);
  const edge=margin.x.min(margin.y);
  mirror.uvNode=mirror.uvNode.add(short.add(long).mul(.0032).mul(smoothstep(.39,2.1,edge)));
  const bed=vec3(.045,.12,.14).mul(smoothstep(.02,.75,edge).mul(.65).add(.35));
  material.colorNode=mix(bed.mul(dark.mul(-.94).add(1)),mirror.rgb.mul(vec3(.85,.945,.98)),fresnel.mul(.56).add(.36));
  material.mirror=mirror.reflector;
  // Surface-only frames sample the last reflection. Camera, lighting and
  // asset changes still go through Three's regular reflection pass.
  const capture=material.mirror.updateBefore.bind(material.mirror);
  material.mirror.updateBefore=frame=>{
    if(material.reuseReflection && material.mirror.hasOutput)return false;
    return capture(frame);
  };
  return material;
}

// Match roomLight in night.js. Add a multiple of 113 before taking the
// residue to keep the same result for negative coordinates in WGSL.
function roomLight(centre,level,modern,pane=float(1)){
  const suite=centre.add(.5).floor().add(vec2(4,7)).add(level.mul(3)).div(15).floor();
  const seed=dot(suite,vec2(17,43)).add(level.mul(31)).add(11300).mod(113);
  const occupied=seed.mul(seed).add(seed.mul(13)).add(19).mod(113).div(113);
  const lit=smoothstep(mix(.69,.5,modern),mix(.88,.75,modern),occupied);
  const legacy=level.equal(0).select(occupied.mul(.31).add(.14),lit.mul(.62));
  const threshold=pane.greaterThan(2.5).and(pane.lessThan(3.5)).select(.87,.72);
  const occupiedPane=smoothstep(threshold.sub(modern.mul(.14)),threshold.add(.1).sub(modern.mul(.11)),occupied);
  const power=pane.greaterThan(1.5).select(
    occupiedPane.mul(pane.greaterThan(3.5).select(.43,pane.greaterThan(2.5).select(.22,.52))),
    legacy);
  return mix(vec3(1,.55,.26),vec3(.7,.83,1),modern.mul(step(.93,occupied))).mul(power);
}

function instanceCentre(mesh){
  return instancedBufferAttribute(new GPU.InstancedInterleavedBuffer(mesh.instanceMatrix.array,16),'vec3',16,12);
}

const beam=(offset,width)=>offset.div(width).pow2().negate().exp();
function windowLight(mesh,interior,modern,dark,albedo){
  const origin=instanceCentre(mesh);
  const y=positionGeometry.y;
  const level=y.sub(9.55).div(5).floor().add(1).max(0);
  const reveal=smoothstep(0,4,y.add(.45).mod(5)).mul(.35).add(.65);
  const pane=attribute('pane','float');
  const rooms=roomLight(origin.xz,level,modern,pane).mul(reveal).mul(pane.greaterThan(.5).select(1,0)).mul(interior);
  const frontage=smoothstep(1,4,origin.z.sub(405).abs()).oneMinus()
    .mul(smoothstep(300,370,origin.x.abs()).oneMinus());
  const uplight=beam(y.sub(7),14).mul(.25).add(.08);
  const relief=normalLocal.y.mul(-.42).add(normalLocal.z.abs().mul(.57)).add(.38).max(.08);
  const wash=vec3(1,.63,.35).mul(frontage).mul(pane.lessThan(.5).select(1,0)).mul(uplight)
    .mul(relief).mul(albedo).mul(dark).mul(mix(.39,1,modern));
  return rooms.add(wash).mul(smoothstep(750,1600,positionView.length()).oneMinus());
}

function portalLight(albedo,dark,modern){
  const p=positionLocal;
  const east=beam(p.x.sub(249),5).mul(beam(p.z.sub(80),14));
  const palace=beam(p.x.add(232),7).mul(beam(p.z.sub(282),12));
  const south=beam(p.x.abs().sub(44),6).mul(beam(p.z.sub(440),28));
  const facing=normalLocal.y.abs().mul(.58).oneMinus();
  const focus=east.add(palace).add(south.mul(.66)).mul(beam(p.y.sub(9),13))
    .mul(facing).mul(mix(.48,.84,modern));
  const bay=p.z.sub(282).abs().add(108-12).mod(108/11).sub(54/11);
  const shaft=beam(bay.abs().sub(1.65),p.y.sub(8).max(0).mul(.055).add(1.1));
  const rake=dot(normalLocal,vec3(.8,-.48,.22)).max(0);
  const west=beam(p.x.add(236),7).mul(beam(p.z.sub(282),116))
    .mul(mix(beam(p.y.sub(13),18).mul(.17).mul(facing),
      shaft.mul(beam(p.y.sub(10),11)).mul(.68).add(beam(p.y.sub(34),5).mul(.24)).mul(rake),modern));
  return vec3(1,.62,.32).mul(albedo).mul(focus.add(west)).mul(dark);
}

// Elevation batches encode material IDs in the red channel of instanceColor.
// Move those IDs to a dedicated attribute before Three multiplies the albedo.
function elevation(mesh,interior,modern,dark){
  if(mesh.instanceColor){
    const ids=Float32Array.from({length:mesh.count},(_,i)=>mesh.instanceColor.getX(i));
    mesh.geometry.setAttribute('finishId',new GPU.InstancedBufferAttribute(ids,1));
    mesh.instanceColor=null;
  }
  const id=attribute('finishId','float');
  const node=new GPU.MeshStandardNodeMaterial();
  const {stone,glass,metal}=facadeFinishes(mesh.material.uniforms.grain?.value??stoneTexture('stone'),modern);
  node.colorNode=id.lessThan(.5).select(stone,id.lessThan(1.5).select(glass,
    id.lessThan(2.5).select(metal,id.lessThan(3.5).select(vec3(.47,.62,.61),stone))));
  if(mesh.userData.bays)node.emissiveNode=windowLight(mesh,interior,modern,dark,node.colorNode);
  else {
    const centre=instanceCentre(mesh);
    const entry=centre.z.sub(282).abs().lessThan(.1).and(centre.x.greaterThan(-235));
    const rooms=roomLight(centre.xz,centre.y.div(5).floor(),modern);
    node.emissiveNode=id.equal(1).select(entry.select(vec3(.55,.32,.15),rooms).mul(interior),
      portalLight(node.colorNode,dark,modern));
  }
  node.roughnessNode=id.equal(1).select(mix(.17,.24,modern),id.equal(2).select(mix(.38,.59,modern),.83));
  node.metalnessNode=id.equal(2).select(mix(.63,.43,modern),0);
  return node;
}

// The historic study lights the entrance. The 2026 installation uses warm
// grazing light on stone and a cooler falloff along the copper dome.
function facadeLight(name,modern){
  const h=positionLocal.y;
  const wall=normalLocal.y.abs().oneMinus();
  const amber=vec3(1,.62,.32);

  if(name==='Seamed dome' || name==='Copper ribs'){
    const flutes=atan(positionLocal.x,positionLocal.z).mul(36).cos().mul(.19).add(.81);
    return mix(vec3(.14,.13,.12),vec3(.39,.64,.74),modern).mul(flutes).mul(h.sub(116).max(0).mul(-.017).exp().mul(.82).add(.17))
      .mul(normalLocal.z.abs().mul(.62).add(.38));
  }
  if(name==='Basin loggia'){
    const bay=positionLocal.x.abs().add(4.4).mod(8.8).sub(4.4);
    const rhythm=beam(bay,2.6).mul(.47).add(.53);
    const shafts=wall.mul(.36).add(.13).mul(beam(h.sub(18),22)).mul(beam(positionLocal.z.add(177.5),26));
    const stair=beam(positionLocal.z.add(201),9).mul(beam(h,7)).mul(.29);
    const soffit=beam(h.sub(38.7),3.2).mul(normalLocal.y.negate().max(0)).mul(.21);
    return amber.mul(rhythm).mul(shafts.add(stair).add(soffit)).mul(mix(.42,1,modern));
  }
  const bay=positionLocal.x.abs().add(4.5).mod(9).sub(4.5);
  if(name==='Portico steps')return amber.mul(beam(positionLocal.z.sub(172),7))
    .mul(beam(bay,1.85).mul(.31).add(.22)).mul(mix(.46,1,modern));
  const wash=beam(h.sub(12),24).mul(.56).add(.16);
  const ledge=beam(h.sub(57),5).mul(.18).add(beam(h.sub(111),3).mul(.21));
  const front=normalLocal.z.mul(positionLocal.z.sign()).mul(.56).add(.58).max(.15);
  const drum=wall.mul(.39).add(.24).add(beam(h.sub(111),2).mul(.21));
  const main=h.greaterThan(85).select(h.greaterThan(263).select(beam(h.sub(275),13).mul(.35),drum),
    wash.mul(wall).add(ledge).add(.04).mul(front));
  const porch=beam(positionLocal.z.sub(164),12).mul(beam(h.sub(13),25))
    .mul(wall).mul(beam(bay,3).mul(.55).add(.2));
  return amber.mul(mix(porch,main,modern));
}

function galleryLight(links,dark,modern){
  const p=positionLocal;
  const z=links?p.z:p.z.add(HALL_Z);
  const x=p.x.abs();
  const across=links ? z.sub(rotundaZ).div(6.5).pow2().negate().exp().mul(smoothstep(188,201,x)) : 0;
  const run=x.sub(193).div(links?5.5:31).pow2().negate().exp();
  const phase=mix(z.add(4.5),x,across);
  const rhythm=phase.mul(.6981317).cos().mul(.23).add(.77)
    .mul(phase.mul(.153).add(1.4).cos().mul(.13).add(.87));
  const height=p.y.sub(links?14:24).div(links?9:16).pow2().negate().exp();
  const facing=normalLocal.y.abs().oneMinus().mul(.4)
    .add(normalLocal.y.negate().max(0).mul(.35)).add(.45);
  let wash=run.max(across).mul(rhythm).mul(height).mul(facing).mul(mix(.16,.36,modern));
  if(!links){
    const u=x.sub(185.5).abs(),v=p.z.abs();
    const edge=smoothstep(18,23,u).oneMinus().mul(smoothstep(85,91,v).oneMinus());
    const dx=u.add(4.5).mod(9).sub(4.5),dz=v.mod(9).sub(4.5);
    const coffer=beam(p.y.sub(38.7),1).mul(beam(dx,1.95)).mul(beam(dz,1.95));
    const floorWash=beam(p.y.sub(6),5).mul(beam(dx,3).mul(beam(dz,3)).mul(.4).add(.6));
    wash=wash.add(edge.mul(coffer.mul(.84).add(floorWash.mul(.34))).mul(mix(.52,1,modern)));
  }
  return vec3(1,.62,.32).mul(materialColor.rgb).mul(wash).mul(dark);
}

function cofferLights(interior,modern){
  const p=positionLocal,u=p.x.abs().sub(185.5).abs(),v=p.z.abs();
  const boss=u.lessThan(19).and(v.lessThan(87)).and(p.y.sub(38.75).abs().lessThan(.08));
  const rim=u.add(4.5).mod(9).sub(4.5).abs().max(v.mod(9).sub(4.5).abs());
  return mix(vec3(1.35,.65,.22),vec3(1.65,1.13,.56),modern)
    .mul(smoothstep(.44,.6,rim).oneMinus()).mul(boss.select(interior,0));
}

// Match the four bands in the baked, repeating nine-metre portico atlas.
function travertine(lit,late,daylight){
  const {kind,maps}=lit.portico;
  const steps=kind==='STEPS',shaft=kind==='SHAFT';
  const node=new GPU.MeshStandardNodeMaterial();
  node.copy(lit);
  const p=positionLocal;
  const bay=p.z.sub(164);
  const x=p.x.add(4.5).mod(9).sub(4.5);
  const tread=normalLocal.y.greaterThan(.5);
  const s=steps?p.x.div(9).add(.5):atan(x.abs().sub(1.85),bay).div(Math.PI*2);
  const band=steps?tread.select(0,1):shaft?2:3;
  const height=steps?tread.select(bay.add(5).div(20),bay.sub(3.12).div(11.88)):
    shaft?p.y.sub(8).div(28):p.y.sub(6).div(2);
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

export function lighting(scene,renderer,water,mobile,precincts,reflectors=[]){
  const sky=new GPU.HemisphereLight();
  const sun=new GPU.DirectionalLight();
  const horizon=uniform(new GPU.Color()),zenith=uniform(new GPU.Color());
  const direction=uniform(new GPU.Vector3()),glow=uniform(new GPU.Color());
  const late=uniform(0),dark=uniform(0),daylight=uniform(new GPU.Color());
  const noise=cloudNoise(),clock=uniform(0),modern=uniform(0),probes=new Map();
  const gradient=atmosphere(horizon,zenith,direction,glow,late,dark,noise,clock);
  const shade=cloudShade(noise,direction,clock,dark);
  function shaded(node){
    node.colorNode=node.colorNode.mul(shade);
    return node;
  }
  const pool=reflectingWater(water,mobile,dark);
  const rivers=waterways(renderer,scene,{horizon,zenith,direction,glow,late,dark},mobile);
  scene.add(sky,sun,sun.target);
  for(const light of [sky,sun])light.layers.enable(waterReflectionLayer);
  // Layer 29 mirrors only the square, as on the WebGL path. Never draw
  // distant city tiles, traffic or the other side of Berlin in the pool.
  const reflected=[sun,sky,precincts,precincts?.getObjectByName('Großer Platz · gallery links'),...reflectors];
  precincts?.getObjectByName('Große Halle · exterior')?.traverse(obj=>{
    if(obj.isMesh)reflected.push(obj);
  });
  for(const obj of reflected)obj?.layers.enable(29);
  const original=scene.background;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=GPU.PCFShadowMap;
  sun.castShadow=true;
  // The pool can trigger the shared shadow pass before the main camera.
  // With only layer 0 Three inherits the triggering camera's mask, which
  // would restrict sunlight blockers to the reflection subset (29).
  sun.shadow.camera.layers.enable(29);
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  sun.shadow.normalBias=.14;
  sun.shadow.bias=-.00015;
  const cache=new WeakMap(),nightCache=new WeakMap();
  const litNight=uniform(0),interior=uniform(0),windowMaterials=new WeakMap();
  let lamps;
  function illuminate(node,mesh){
    const h=positionLocal.y;
    const band=h.greaterThan(260).select(.94,h.greaterThan(85).select(.44,.26));
    const wash=mesh.name==='Glazing'
      ? vec3(1,.62,.29).mul(band).mul(h.sub(98).mul(.32).cos().mul(.22).add(.78)).mul(interior)
      : facadeLight(mesh.name,modern).mul(dark).mul(node.colorNode);
    node.emissiveNode=node.emissiveNode?node.emissiveNode.add(wash):wash;
    if(mesh.name==='Bronze trim')node.emissiveNode=node.emissiveNode.add(cofferLights(interior,modern));
    return node;
  }
  function surface(source,mesh){
    if(mesh.userData.waterKind)return rivers.surface(source,mesh);
    const nightKind=source.sunlit?.userData.nightKind;
    if(dark.value && mesh===precincts && source.sunlit?.isMeshStandardMaterial){
      const lit=source.sunlit;
      if(!cache.has(lit)){
        const node=new GPU.MeshStandardNodeMaterial().copy(lit);
        node.emissiveNode=portalLight(materialColor.rgb.mul(attribute('color','vec3')),dark,modern);
        cache.set(lit,node);
      }
      const node=cache.get(lit);
      node.color.copy(lit.color);
      return node;
    }
    if(nightKind==='galleryRoof')return source.sunlit;
    if(nightKind==='hallGallery' || nightKind==='galleryLinks'){
      const lit=source.sunlit;
      if(!cache.has(lit)){
        const node=new GPU.MeshStandardNodeMaterial().copy(lit);
        node.colorNode=materialColor.rgb;
        node.emissiveNode=galleryLight(nightKind==='galleryLinks',dark,modern);
        cache.set(lit,shaded(node));
      }
      const node=cache.get(lit);
      node.color.copy(lit.color);
      return node;
    }
    if(mesh.userData.turfEye && source.sunlit){
      if(!cache.has(source))cache.set(source,blades(source,mesh.userData.turfEye.value,clock));
      return cache.get(source);
    }
    if(mesh.userData.lampHalo || source.userData.foliage || source.userData.lawn){
      if(!cache.has(source))cache.set(source,mesh.userData.lampHalo?lampHalo():
        source.userData.foliage?leaves(source,clock,direction,daylight):shaded(lawn(source)));
      return cache.get(source);
    }
    if(nightKind==='chamberWindow' || nightKind==='wallotLink'){
      if(!cache.has(source)){
        const glass=new GPU.MeshStandardNodeMaterial().copy(source.sunlit);
        if(nightKind==='wallotLink'){
          const offset=vec2(uv().x.mul(3).fract(),uv().y).sub(.5);
          const pools=dot(offset,offset).mul(-8).exp().mul(.72).add(.28);
          glass.emissiveNode=vec3(.155,.095,.052).mul(pools).mul(interior);
        }else glass.emissiveNode=vec3(.48,.285,.14).mul(interior);
        cache.set(source,glass);
      }
      return cache.get(source);
    }
    if(source.sunlit?.userData.nightKind==='parliament'){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,shaded(parliament(dark,source.sunlit,interior,modern)));
      return cache.get(source.sunlit);
    }
    if(mesh.name==='Foster · glazing'){
      if(!cache.has(source))cache.set(source,fosterGlass(horizon));
      return cache.get(source);
    }
    if(mesh===water && cameraPosition.distanceTo(mesh.getWorldPosition(poolCentre))<220)return pool;
    if(source.isShaderMaterial && source.sunlit){
      if(!cache.has(mesh))cache.set(mesh,shaded(elevation(mesh,interior,modern,dark)));
      return cache.get(mesh);
    }
    if(mesh.userData.bays && interior.value){
      if(!windowMaterials.has(mesh)){
        const node=new GPU.MeshLambertNodeMaterial({vertexColors:true});
        node.emissiveNode=windowLight(mesh,interior,modern,dark,attribute('color','vec3'));
        windowMaterials.set(mesh,node);
      }
      const node=windowMaterials.get(mesh);
      node.color.copy(source.color);
      return node;
    }
    if(source.sunlit?.portico){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,illuminate(shaded(travertine(source.sunlit,late,daylight)),mesh));
      const node=cache.get(source.sunlit);
      node.color.copy(source.sunlit.color);
      return node;
    }
    if(source.sunlit?.userData.granite){
      const materials=litNight.value?nightCache:cache;
      if(!materials.has(source.sunlit)){
        if(litNight.value && precincts)lamps??=bakeLampLight(precincts,mobile,undefined,true);
        materials.set(source.sunlit,shaded(granite(source.sunlit,mobile,litNight.value?lamps:null)));
      }
      return materials.get(source.sunlit);
    }
    if(source.sunlit?.isMeshStandardMaterial && mesh.parent?.name==='Große Halle · exterior'){
      const lit=source.sunlit;
      if(!cache.has(lit))cache.set(lit,illuminate(shaded(weathered(lit,mesh.name,modern)),mesh));
      const node=cache.get(lit);
      node.color.copy(lit.color);
      node.metalness=lit.metalness;
      node.roughness=lit.roughness;
      return node;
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
  let post,lastSetting,lastCivic;
  const shadowCentre=new GPU.Vector3(Infinity,Infinity,Infinity);
  const parliamentCentre=new GPU.Vector3(places.reichstag.x,0,places.reichstag.z);
  const crowd=reflectors.find(obj=>obj?.userData.visitors);
  let lastReach=0,lastCrowd=-1,lastShadowTime=-Infinity,lastReflection=-Infinity,reflectedVersion;
  return (camera,target,setting,occlusion=true,plaza=false,breeze=false,civic=false,rays=true,printing=false,moving=false,motionScale=mobile ? .75 : 1,quality=1,time=0)=>{
    cameraPosition.copy(camera.position);
    clock.value=time;
    modern.value=Number(civic);
    pool.waveTime.value=water.userData.waveTime.value;
    // Refresh moving silhouettes in the water at a lower cadence than the ripples.
    pool.reuseReflection=breeze && (time-lastReflection<.16 ||
      crowd?.geometry.attributes.position.version===reflectedVersion);
    if(!pool.reuseReflection){
      reflectedVersion=crowd?.geometry.attributes.position.version;
      lastReflection=time;
    }
    late.value=Number(setting==='late');
    dark.value=Number(setting==='night');
    interior.value=interiorLevel(setting,civic);
    litNight.value=Number(civic && setting==='night');
    const fast=moving && (mobile || motionScale<1);
    if(civic && presets[setting])pool.mirror.getVirtualCamera(camera).layers.set(29);
    const preset=presets[setting];
    if(preset && !probes.has(setting))probes.set(setting,skyProbe(preset,mobile));
    scene.environment=preset?probes.get(setting):null;
    scene.environmentIntensity=setting==='day' ? .33 : setting==='late' ? .27 : .15;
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
      // At plaza level a 1024-wide map spanning 400 m can miss an
      // 18 cm pole. Match desktop texel density here, retaining depth
      // for tall blockers and easing back to city coverage outside.
      const proximity=cameraPosition.distanceTo(water.getWorldPosition(poolCentre));
      const minimum=mobile && civic
        ? 100+100*GPU.MathUtils.smoothstep(proximity,215,320)
        : 200;
      // Maintain fine shadows near the west facade too, on either date.
      const west=cameraPosition.distanceTo(parliamentCentre);
      const close=100+100*GPU.MathUtils.smoothstep(west,125,215);
      const reach=GPU.MathUtils.clamp(camera.position.distanceTo(target)*.85,Math.min(close,minimum),2200);
      // The orthographic map is in world space. Small camera movements
      // can use the same map until the centre leaves its safe margin.
      const version=crowd?.geometry.attributes.position.version??0;
      const footsteps=civic && version!==lastCrowd && time-lastShadowTime>(mobile ? .10 : .066);
      sun.shadow.autoUpdate=!moving && !breeze;
      if(footsteps || (!moving && !breeze) || lastSetting!==setting || lastCivic!==civic ||
         shadowCentre.distanceToSquared(target)>36 || Math.abs(lastReach-reach)>5){
        sun.shadow.needsUpdate=true;
        shadowCentre.copy(target);
        lastSetting=setting;
        lastCivic=civic;
        lastReach=reach;
        lastCrowd=version;
        lastShadowTime=time;
        sun.target.position.copy(target);
        const depth=Math.max(200,reach);
        sun.position.copy(target).addScaledVector(direction.value,depth*2);
        const c=sun.shadow.camera;
        Object.assign(c,{left:-reach,right:reach,bottom:-reach,top:reach,near:1,far:depth*4});
        c.updateProjectionMatrix();
      }
    }else if(original?.isColor)scene.fog.color.copy(original);
    const saved=[];
    if(preset)rivers.begin(camera);
    try{
      scene.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        const source=obj.material;
        if(source.isShaderMaterial && !source.sunlit && !obj.userData.lampHalo){
          saved.push([obj,source,obj.castShadow,obj.receiveShadow,obj.layers.mask]);
          obj.visible=false;
          return;
        }
        if(!preset && !source.isShaderMaterial)return;
        saved.push([obj,source,obj.castShadow,obj.receiveShadow,obj.layers.mask]);
        obj.material=surface(source,obj);
        if(preset && !obj.userData.waterKind && !obj.userData.poolExtent && source.colorWrite &&
           (source.depthWrite || source.transparent || obj.renderOrder===-2)){
          obj.layers.enable(waterReflectionLayer);
        }
        obj.castShadow=!!preset && !obj.userData.waterKind && !obj.userData.receiveOnly && !obj.userData.noSunCast &&
          obj.material.depthWrite && !obj.material.transparent;
        obj.receiveShadow=!!preset;
      });
      if(renderer.isWebGPURenderer && preset){
        rivers.capture(camera,setting,civic,breeze);
        post??=effects(renderer,scene,camera,sun,mobile);
        post(setting,occlusion,rays,printing,camera.position.distanceTo(target),fast,motionScale,quality,time>0);
      }else renderer.render(scene,camera);
    }finally{
      for(const [obj,source,cast,receive,layers] of saved){
        obj.castShadow=cast;
        obj.receiveShadow=receive;
        obj.layers.mask=layers;
        obj.visible=true;
        obj.material=source;
      }
    }
  };
}
