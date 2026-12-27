import {places} from './landmarks.js';
import {skyProbe,interiorLevel,plazaWeight} from './plaza-light.js';
import {cloudShade,facadeFinishes,weathered,lawn,leaves,lampHalo,blades} from './webgpu-finishes.js';
import {surface as stoneTexture} from './street.js';
import {parliament,fosterGlass,extensionFinish} from './webgpu-reichstag.js';
import {granite} from './webgpu-stone.js';
import {bakeLampLight} from './lamp-shadows.js';
import {effects} from './webgpu-effects.js';
import {archWarmup} from './arch-warmup.js';
import {waterways,waterWind,waterReflectionLayer} from './webgpu-waterways.js';
import * as GPU from 'three/webgpu';
import {instancedBufferAttribute, positionGeometry, uniform, sin, fwidth, length, mix, clamp, positionWorldDirection, dot, vec3, vec2, texture, smoothstep, reflector, cameraPosition as eyePosition, uv, attribute, step, positionWorld, positionLocal, normalLocal, positionView, materialColor, atan, normalMap, float} from 'three/tsl';
import {mirrorNear,mirrorFar,poolReflection} from './reflecting-pool.js';
import {cloudBase,cloudSpan,cloudNoise,cloudDrift} from './cloud-field.js';
import {volumetricClouds} from './webgpu-clouds.js';
import {moonlight,nightSky,nightCity} from './webgpu-night.js';
import {shadow} from 'three/tsl';
import {cityDaylight,presets} from './lighting.js';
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

// Both decks retain the high cirrus, solar disc and haze at full resolution.
function atmosphere(horizon,zenith,direction,glow,late,dark,noise,drift,volume){
  const ray=positionWorldDirection;
  const h=clamp(ray.y,0,1),mu=clamp(dot(ray,direction),0,1);
  const air=smoothstep(0,.13,h);
  const top=zenith.mul(mix(vec3(.32,.57,.92),vec3(.21,.31,.61),late));
  const phase=mu.mul(-1.54).add(1.57).pow(-1.24).mul(.021);
  const sky=mix(horizon,top,h.mul(-4.5).exp().oneMinus()).add(air.mul(
    glow.mul(phase.add(mu.pow(240).mul(.17)))
      .add(late.mul(vec3(.235,.049,.042)).mul(h.sub(.155).pow2().mul(-27).exp()))
      .add(dark.mul(vec3(.014,.005,.002)).mul(h.mul(-11).exp()))));

  const slope=ray.xz.div(h.max(.052));
  const ice=texture(noise,drift.mul(1.35).add(vec2(.53,.24)).add(slope.mul(.31))).b;
  const light=mix(vec3(1.04,1.03,1),vec3(1.19,.59,.32),late);
  const wisps=smoothstep(.535,.8,ice).mul(smoothstep(.05,.5,h));
  const backdrop=mix(sky,light,wisps.mul(.24).mul(dark.oneMinus()));
  const disc=smoothstep(.999935,.999989,mu);
  if(volume)return volume.composite(ray,backdrop,glow,late,phase,mu,disc);

  const layer=eyePosition.y.negate().add(cloudBase).max(900);
  const p=drift.add(eyePosition.xz.add(slope.mul(layer)).div(cloudSpan));
  const base=texture(noise,p);
  const crest=texture(noise,p.add(slope.mul(.007)));
  const edge=texture(noise,p.mul(4.1)).g.sub(.54);
  const upstream=texture(noise,p.add(direction.xz.mul(float(.012).div(direction.y.max(.32))))).a;
  const detail=smoothstep(.085,.42,h);
  const density=mix(base.a,base.r.max(crest.r.sub(.054)).add(edge.mul(.17)),detail);
  const opacity=smoothstep(.543,.7,density).mul(smoothstep(.034,.295,h))
    .mul(smoothstep(950,cloudBase,eyePosition.y).oneMinus());
  const ridge=density.sub(upstream);
  const body=smoothstep(.54,.78,base.a.mul(.58).add(upstream.mul(.42)).sub(ridge.mul(.35)).add(edge.mul(.08)));
  const shade=mix(vec3(.31,.413,.56),vec3(.31,.218,.339),late);
  const silver=smoothstep(.026,.19,ridge);
  const cloud=mix(light,shade,body).add(glow.mul(phase.mul(.34).add(silver.mul(mu.pow(6).mul(.59).add(.19)))));
  return mix(backdrop,mix(cloud,vec3(.046,.061,.098),dark),opacity.mul(mix(.92,.45,dark)))
    .add(glow.mul(disc).mul(dark.oneMinus()).mul(opacity.oneMinus()).mul(1.45));
}

function reflectingWater(water,mobile,lighting){
  const {dark,horizon,zenith,direction,glow,noise}=lighting;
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
  const extent=uniform(water.userData.poolExtent);
  const margin=vec2(.5).sub(uv().sub(.5).abs()).mul(extent);
  const edge=margin.x.min(margin.y);
  const sight=eyePosition.sub(positionWorld);
  const eye=sight.normalize();
  const {colour,wind}=waterWind(lighting,eye.y.oneMinus());
  // Small sheltered waves. Break up the long straight reflections of the
  // colonnade, keeping the water nearly still against the stone coping.
  const chop=texture(noise,positionLocal.xz.mul(vec2(.071,.19)).add(t.mul(vec2(.009,.026)))).gr;
  const slope=short.add(long).add(chop.sub(vec2(.54,.52)).mul(vec2(1.25,2.25)))
    .mul(wind.mul(1.4).add(1).clamp(.68,1.27)).mul(smoothstep(.08,1.6,edge)).toVar();
  mirror.uvNode=mirror.uvNode.add(slope.mul(.0038));
  const n=vec3(slope.x.mul(-.025),1,slope.y.mul(-.025)).normalize();
  const fresnel=clamp(dot(eye,n),0,1).oneMinus().pow(3.8).mul(.9).add(.065);
  const ray=eye.negate().reflect(n);
  const sheen=dot(n,eye.add(direction).normalize()).max(0);
  const sun=glow.mul(sheen.pow(96).mul(.14).add(sheen.pow(640).mul(.46).mul(calm)));
  const clear=smoothstep(.12,3.6,edge);
  const bed=mix(colour.mul(.53),vec3(.007,.024,.034),dark);
  const ripple=sin(z.mul(.51).add(x.mul(.16)).sub(t.mul(.59)).add(sin(x.mul(.37).sub(z.mul(.24)))))
    .mul(smoothstep(1.2,3.8,footprint).oneMinus());
  const across=x.abs().sub(54).abs().min(x.abs().sub(159).abs());
  const along=z.add(108).mod(24).sub(12);
  const glint=across.pow2().mul(-.0042).sub(along.pow2().mul(.033)).exp();
  const strip=z.abs().sub(10).abs().mul(-.55).exp();
  const spill=vec3(1,.66,.32).mul(dark).mul(glint.mul(.12).add(strip.mul(.065))).mul(ripple.mul(.12).add(.88));
  const distant=mix(horizon,zenith,smoothstep(0,.82,ray.y)).mul(.78);
  // Fade to a sky approximation without scheduling a distant mirror pass.
  const blend=uniform(1);
  material.reflectionStrength=blend;
  const distance=sight.length();
  const aerial=smoothstep(mirrorNear,mirrorFar,distance).mul(smoothstep(.04,.32,eye.y));
  const surface=sky=>mix(mix(bed,sky,fresnel),colour,aerial.mul(.78))
    .mul(ripple.mul(.055).add(.97)).mul(mix(.64,1,clear)).add(spill).add(sun);
  const localBlend=smoothstep(mirrorNear,mirrorFar,distance).oneMinus();
  material.colorNode=surface(mix(distant,mirror.rgb.mul(vec3(.84,.95,.99)),blend.min(localBlend)));
  material.distant=new GPU.MeshBasicNodeMaterial();
  material.distant.colorNode=surface(distant);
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

// Let every batch of plain bays use the same window shader. Bind each
// batch's fixed translations as an attribute instead of baking a separate
// buffer node into each material. Share all vertex data across batches.
export function windowGeometries(){
  const batches=new WeakMap();
  return mesh=>{
    const {geometry,instanceMatrix}=mesh;
    let batch=batches.get(instanceMatrix);
    if(!batch){
      const matrices=new GPU.InstancedInterleavedBuffer(instanceMatrix.array,16);
      batch={origin:new GPU.InterleavedBufferAttribute(matrices,3,12),levels:new WeakMap()};
      batches.set(instanceMatrix,batch);
    }
    let view=batch.levels.get(geometry);
    if(!view){
      view=new GPU.BufferGeometry();
      view.index=geometry.index;
      view.attributes={...geometry.attributes,bayOrigin:batch.origin};
      view.boundingSphere=geometry.boundingSphere;
      view.boundingBox=geometry.boundingBox;
      view.drawRange=geometry.drawRange;
      batch.levels.set(geometry,view);
    }
    return view;
  };
}

const beam=(offset,width)=>offset.div(width).pow2().negate().exp();
function windowLight(origin,interior,modern,dark,albedo){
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

function boulevardLight(albedo,dark,modern){
  const p=positionLocal,h=p.y,dz=p.z.sub(1530),x=p.x.abs();
  const d=length(vec2(x,dz));
  const wave=atan(dz,x).mul(159.23077).cos();
  const wall=normalLocal.y.abs().oneMinus();
  const arcade=beam(d.sub(111),4.8).mul(beam(h.sub(4),6)).mul(wave.mul(-.22).add(.62));
  const upper=beam(d.sub(110),2.4).mul(beam(h.sub(17),12)).mul(wave.mul(-.055).add(.14));
  const front=arcade.add(upper).mul(smoothstep(47,52,dz.abs()).oneMinus()).mul(wall.mul(.68).add(.32));
  const bay=p.z.sub(1178.55).add(4.85).mod(9.7).sub(4.85);
  const piers=beam(p.x.add(81),4).mul(beam(bay,h.mul(.06).add(1.7))).mul(beam(h.sub(13),25));
  const steps=beam(p.x.add(72),7).mul(beam(h.sub(2),3)).mul(beam(bay,3).mul(.08).add(.10));
  const memorial=piers.mul(.65).mul(wall).add(steps).mul(smoothstep(82,87,p.z.sub(1261).abs()).oneMinus());
  const rhythm=p.z.sub(1945).mul(.14959965).cos().mul(.42).add(.58);
  const arcades=beam(x.sub(93),5).mul(beam(h.sub(6),11)).mul(rhythm).mul(.52);
  const top=beam(h.sub(27),6).mul(beam(x.sub(94),3)).mul(.083);
  const along=smoothstep(1748,1755,p.z).mul(smoothstep(4005,4011,p.z).oneMinus());
  const avenue=arcades.add(top).mul(wall).mul(along);
  return mix(vec3(1,.62,.32),vec3(1,.78,.57),modern).mul(front.add(memorial).add(avenue))
    .mul(mix(.43,1,modern)).mul(albedo).mul(dark);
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
  // As in evening() the door leaves, carved band and niches occupy
  // different planes. Keep these accents off the paving between the piers.
  const x=p.x.abs(),dz=p.z.sub(440).abs();
  const doors=beam(dz.min(dz.sub(15).abs()),4.4).mul(beam(x.sub(53),4)).mul(beam(p.y.sub(9),7));
  const frieze=beam(x.sub(46),3).mul(beam(p.y.sub(16.83),2.3));
  const niches=beam(x.sub(50),6).mul(beam(p.y.sub(27),9)).mul(beam(dz.sub(15),5));
  const gateway=doors.mul(.51).add(frieze.mul(.32)).mul(mix(.55,1,modern))
    .add(niches.mul(.20).mul(modern)).mul(smoothstep(21,25,dz).oneMinus())
    .mul(smoothstep(42,44,x)).mul(smoothstep(1,2,p.y)).mul(normalLocal.y.abs().mul(.8).oneMinus());
  const ledge=beam(p.x.add(226),4).mul(beam(p.y.sub(15.4),2.6));
  const panels=beam(p.x.add(232),3).mul(beam(p.y.sub(32),6));
  const carving=ledge.mul(.48).add(panels.mul(.32)).mul(beam(p.z.sub(282),10))
    .mul(dot(normalLocal,vec3(.82,-.36,.28)).max(0)).mul(mix(.45,1,modern));
  const amber=vec3(1,.62,.32);
  return amber.mul(focus.add(west).add(carving))
    .add(mix(amber,vec3(1,.78,.53),modern).mul(gateway)).mul(albedo).mul(dark);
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
  if(mesh.userData.bays)node.emissiveNode=windowLight(instanceCentre(mesh),interior,modern,dark,node.colorNode);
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
    // Match the 36 meridians. Individual grazing beams overlap and soften
    // towards the crown, leaving the lantern as a separate warm source.
    const rise=h.sub(116).max(0);
    const wave=atan(positionLocal.x,positionLocal.z).mul(36).cos().mul(.5).add(.5);
    const ribs=wave.pow(4).mul(smoothstep(22,127,rise).oneMinus());
    const copper=vec3(.16,.117,.078).mul(rise.mul(-.012).exp().mul(.76).add(.24));
    const civic=vec3(.47,.73,.79).mul(rise.mul(-.014).exp().mul(.83).add(.17))
      .mul(ribs.mul(.72).add(.68));
    const crown=beam(h.sub(261),8).mul(mix(.035,.21,modern));
    return mix(copper,civic,modern).mul(normalLocal.z.abs().mul(.26).add(.74))
      .add(amber.mul(crown));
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
  const fluting=atan(positionLocal.x,positionLocal.z).mul(72).cos().mul(.5).add(.5);
  const drum=wall.mul(.27).add(.085).mul(fluting.mul(.48).add(.65))
    .mul(beam(h.sub(92),18)).add(beam(h.sub(111),2).mul(.17));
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

// Match the street-level falloff in lighting.js. positionLocal includes
// the overview instance transform. Vary the roof palette at vertex cost.
function cityShell(options){
  const material=new GPU.MeshLambertNodeMaterial(options);
  const wall=mix(.44,.8,clamp(positionLocal.y.div(20),0,1));
  const slate=mix(vec3(.59,.68,.79),vec3(1.15,.91,.78),positionLocal.y.mul(.73).fract());
  const shade=mix(vec3(1.05,1,.93).mul(wall),slate,smoothstep(.12,.85,normalLocal.y.abs())).toVarying();
  material.colorNode=materialColor.rgb.mul(shade);
  return material;
}

function cityPark(options,map){
  const node=new GPU.MeshLambertNodeMaterial(options);
  const st=positionLocal.xz.mul(vec2(map.repeat.x,-map.repeat.y)).toVarying();
  node.colorNode=materialColor.rgb.mul(texture(map,st).rgb);
  return node;
}

export function lighting(scene,renderer,water,mobile,precincts,reflectors=[]){
  const sky=new GPU.HemisphereLight();
  const sun=new GPU.DirectionalLight();
  const horizon=uniform(new GPU.Color()),zenith=uniform(new GPU.Color());
  const direction=uniform(new GPU.Vector3()),glow=uniform(new GPU.Color());
  const late=uniform(0),dark=uniform(0),daylight=uniform(new GPU.Color());
  const noise=cloudNoise(),clock=uniform(0),modern=uniform(0),probes=new Map();
  const drift=uniform(new GPU.Vector2());
  const gradient=atmosphere(horizon,zenith,direction,glow,late,dark,noise,drift);
  const volume=renderer.isWebGPURenderer && new URLSearchParams(globalThis.location?.search).get('clouds')!=='layered'
    ?volumetricClouds(renderer,mobile,noise,direction,drift,dark):null;
  const daySky=volume?atmosphere(horizon,zenith,direction,glow,late,dark,noise,drift,volume):gradient;
  let moonSky,cityLights;
  // Attenuate only direct light. Preserve the sky fill and existing PCF shadows.
  if(volume)sun.shadow.shadowNode=shadow(sun).mul(volume.transmission);
  const shade=volume?null:cloudShade(noise,direction,drift,dark);
  const city=cityDaylight(options=>shaded(cityShell(options)),(options,map)=>shaded(cityPark(options,map)));
  function shaded(node){
    if(shade)node.colorNode=node.colorNode.mul(shade);
    return node;
  }
  const glint=volume?glow.mul(volume.glint):glow;
  const waterLight={horizon,zenith,direction,glow:glint,late,dark,noise,clock};
  const pool=reflectingWater(water,mobile,waterLight);
  const reflectionStrength=poolReflection(water);
  const rivers=waterways(renderer,scene,waterLight,mobile);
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
  const arrival=renderer.isWebGPURenderer && !mobile?archWarmup():null;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=GPU.PCFShadowMap;
  sun.castShadow=true;
  // The pool can trigger the shared shadow pass before the main camera.
  // With only layer 0 Three inherits the triggering camera's mask, which
  // would restrict sunlight blockers to the reflection subset (29).
  sun.shadow.camera.layers.enable(29);
  sun.shadow.mapSize.setScalar(mobile?1024:2048);
  sun.shadow.normalBias=mobile?.12:.075;
  sun.shadow.bias=-.00015;
  const cache=new WeakMap(),nightCache=new WeakMap();
  const litNight=uniform(0),interior=uniform(0),windowMaterials=new WeakMap();
  const windows=windowGeometries();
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
  function surface(source,mesh,camera){
    if(mesh.userData.waterKind)return rivers.surface(source,mesh);
    const nightKind=source.sunlit?.userData.nightKind;
    if(dark.value && (mesh===precincts || mesh.userData.includesBoulevard) && source.sunlit?.isMeshStandardMaterial){
      const lit=source.sunlit;
      // Direct links share one stone mesh. Streaming builds the boulevard
      // separately, so the lighting cache must follow the mesh, not the stone.
      if(!nightCache.has(mesh)){
        const node=new GPU.MeshStandardNodeMaterial().copy(lit);
        const albedo=materialColor.rgb.mul(attribute('color','vec3'));
        let wash=mesh===precincts?portalLight(albedo,dark,modern):vec3(0);
        if(mesh.userData.includesBoulevard)wash=wash.add(boulevardLight(albedo,dark,modern));
        node.emissiveNode=wash;
        nightCache.set(mesh,node);
      }
      const node=nightCache.get(mesh);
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
    if(['chamberExterior','chamberWindow','wallotLink'].includes(nightKind)){
      const lit=source.sunlit;
      if(!cache.has(lit))cache.set(lit,extensionFinish(lit,dark,interior,modern));
      const node=cache.get(lit);
      node.color.copy(lit.color);
      node.map=lit.map;
      node.metalness=lit.metalness;
      node.roughness=lit.roughness;
      return node;
    }
    if(source.sunlit?.userData.nightKind==='parliament'){
      if(!cache.has(source.sunlit))cache.set(source.sunlit,shaded(parliament(dark,source.sunlit,interior,modern)));
      return cache.get(source.sunlit);
    }
    if(mesh.name==='Foster · glazing'){
      if(!cache.has(source))cache.set(source,fosterGlass(horizon));
      return cache.get(source);
    }
    if(mesh===water){
      pool.reflectionStrength.value=reflectionStrength(camera);
      return pool.reflectionStrength.value>0?pool:pool.distant;
    }
    if(source.isShaderMaterial && source.sunlit){
      if(!cache.has(mesh))cache.set(mesh,shaded(elevation(mesh,interior,modern,dark)));
      return cache.get(mesh);
    }
    if(mesh.userData.bays && interior.value){
      mesh.geometry=windows(mesh);
      if(!windowMaterials.has(source)){
        const node=new GPU.MeshLambertNodeMaterial({vertexColors:true});
        node.emissiveNode=windowLight(attribute('bayOrigin','vec3'),interior,modern,dark,attribute('color','vec3'));
        windowMaterials.set(source,node);
      }
      const node=windowMaterials.get(source);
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
  const shadowRight=new GPU.Vector3(),shadowUp=new GPU.Vector3();
  const parliamentCentre=new GPU.Vector3(places.reichstag.x,0,places.reichstag.z);
  const crowd=reflectors.find(obj=>obj?.userData.visitors);
  let lastReach=0,lastCrowd=-1,lastShadowTime=-Infinity,lastReflection=-Infinity,reflectedVersion;
  return (camera,target,setting,occlusion=true,plaza=false,breeze=false,civic=false,rays=true,printing=false,moving=false,motionScale=mobile ? .75 : 1,quality=1,time=0,walking=false)=>{
    cameraPosition.copy(camera.position);
    const district=plaza?plazaWeight(target,camera.position.distanceTo(target)):0;
    clock.value=time;
    cloudDrift(drift.value,time);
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
    if(civic && presets[setting])pool.mirror.getVirtualCamera(camera).layers.set(29);
    const moon=volume && setting==='night';
    const preset=moon?moonlight:presets[setting];
    if(moon){
      moonSky??=nightSky(volume,noise,direction,horizon,zenith);
      cityLights??=nightCity();
    }
    if(preset && !probes.has(setting))probes.set(setting,skyProbe(preset,mobile));
    scene.environment=preset?probes.get(setting):null;
    scene.environmentIntensity=setting==='day' ? .33 : setting==='late' ? .27 : .15;
    sun.visible=sky.visible=!!preset;
    scene.backgroundNode=preset?(moon?moonSky:daySky):null;
    scene.background=preset?null:original;
    if(preset){
      horizon.value.set(preset.horizon);
      zenith.value.set(preset.zenith);
      daylight.value.set(preset.sun).multiply(new GPU.Color(1,.82,.64))
        .multiplyScalar(setting==='night' ? .035 : setting==='late' ? .72 : .6);
      glow.value.set(preset.sun);
      if(dark.value)glow.value.multiplyScalar(moon ? .36 : 0);
      direction.value.fromArray(preset.dir).normalize();
      scene.fog.color.copy(horizon.value);
      sky.color.set(preset.sky);
      sky.groundColor.set(preset.ground);
      sky.intensity=preset.fill*(.85-.105*district*(1-dark.value));
      sun.color.set(preset.sun);
      sun.intensity=preset.power*(.88+.05*district*(1-dark.value));
      // At plaza level a 1024-wide map spanning 400 m can miss an
      // 18 cm pole. Match desktop texel density here, retaining depth
      // for tall blockers and easing back to city coverage outside.
      const proximity=cameraPosition.distanceTo(water.getWorldPosition(poolCentre));
      const minimum=mobile && plaza
        ? 100+100*GPU.MathUtils.smoothstep(proximity,215,320)
        : 200;
      // Maintain fine shadows near the west facade too, on either date.
      const west=cameraPosition.distanceTo(parliamentCentre);
      const close=100+100*GPU.MathUtils.smoothstep(west,125,215);
      const reach=GPU.MathUtils.clamp(camera.position.distanceTo(target)*.85,Math.min(close,minimum),2200);
      // A fixed centimetre offset leaves stripes on roofs when each
      // shadow pixel covers metres. Keep the close offset at street level.
      const texel=2*reach/sun.shadow.mapSize.x;
      sun.shadow.normalBias=GPU.MathUtils.lerp(mobile?.065:.036,1.15*texel,GPU.MathUtils.smoothstep(reach,200,660));
      // The orthographic map is in world space. Small camera movements
      // can use the same map until the centre leaves its safe margin.
      const version=crowd?.geometry.attributes.position.version??0;
      const footsteps=civic && version!==lastCrowd && time-lastShadowTime>(mobile ? .10 : .066);
      // The Walk target swings on a 30 m arc even when the observer
      // stands still. Keep the world-space shadow map under their feet.
      const anchor=walking?camera.position:target;
      sun.shadow.autoUpdate=!moving && !breeze;
      if(footsteps || (!moving && !breeze) || lastSetting!==setting || lastCivic!==civic ||
         shadowCentre.distanceToSquared(anchor)>36 || Math.abs(lastReach-reach)>5){
        sun.shadow.needsUpdate=true;
        shadowCentre.copy(anchor);
        lastSetting=setting;
        lastCivic=civic;
        lastReach=reach;
        lastCrowd=version;
        lastShadowTime=time;
        const c=sun.shadow.camera;
        // Snap only in the light's image plane. Keep the raw target for cache invalidation.
        shadowRight.crossVectors(c.up,direction.value).normalize();
        shadowUp.crossVectors(direction.value,shadowRight);
        const x=anchor.dot(shadowRight),y=anchor.dot(shadowUp);
        sun.target.position.copy(anchor)
          .addScaledVector(shadowRight,Math.round(x/texel)*texel-x)
          .addScaledVector(shadowUp,Math.round(y/texel)*texel-y);
        const depth=Math.max(200,reach);
        sun.position.copy(sun.target.position).addScaledVector(direction.value,depth*2);
        c.left=c.bottom=-reach;
        c.right=c.top=reach;
        c.near=1;
        c.far=depth*4;
        c.updateProjectionMatrix();
      }
    }else if(original?.isColor)scene.fog.color.copy(original);
    const saved=[];
    if(preset)rivers.begin(camera);
    try{
      if(walking && plaza && preset && !moving)arrival?.prepare(scene,camera,civic);
      scene.traverseVisible(obj=>{
        if(!obj.isMesh)return;
        const source=obj.material;
        if(source.isShaderMaterial && !source.sunlit && !obj.userData.lampHalo){
          saved.push([obj,source,obj.castShadow,obj.receiveShadow,obj.layers.mask]);
          obj.visible=false;
          return;
        }
        if(!preset && !source.isShaderMaterial)return;
        saved.push([obj,source,obj.castShadow,obj.receiveShadow,obj.layers.mask,obj.geometry]);
        obj.material=(moon && cityLights(obj)) || (preset && !dark.value && city(obj)) || surface(source,obj,camera);
        obj.castShadow=!!preset && !obj.userData.waterKind && !obj.userData.receiveOnly && !obj.userData.noSunCast &&
          obj.material.depthWrite && !obj.material.transparent;
        obj.receiveShadow=!!preset;
      });
      if(renderer.isWebGPURenderer && preset){
        volume?.update(camera,setting,moving,time);
        rivers.capture(camera,setting,civic,breeze,saved);
        post??=effects(renderer,scene,camera,sun,mobile);
        post(setting,occlusion,rays,printing,camera.position.distanceTo(target),moving,motionScale,quality,time>0);
      }else renderer.render(scene,camera);
    }finally{
      for(const [obj,source,cast,receive,layers,geometry] of saved){
        if(geometry && obj.geometry!==geometry)obj.geometry=geometry;
        obj.castShadow=cast;
        obj.receiveShadow=receive;
        obj.layers.mask=layers;
        obj.visible=true;
        obj.material=source;
      }
      arrival?.restore();
    }
  };
}
