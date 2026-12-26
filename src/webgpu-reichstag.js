import {MeshStandardNodeMaterial,MeshBasicNodeMaterial} from 'three/webgpu';
import {attribute,positionLocal,vec2,vec3,min,mix,smoothstep,texture,fwidth,
  normalLocal,normalMap,dot,clamp,normalView,positionViewDirection} from 'three/tsl';
import {surface} from './street.js';

// Match the local uplights in night.js. Use the geometric normal so the
// sandstone normal map doesn't move the beams as its detail loads.
const beam=(offset,width)=>offset.div(width).pow2().negate().exp();
function wallotWash(pigment,night,modern){
  const p=positionLocal,x=p.x,h=p.y,z=p.z.abs();
  const n=normalLocal.normalize();
  const facing=direction=>dot(n,direction.normalize()).max(0);
  const west=facing(vec3(-.84,-.48,.24));
  const east=facing(vec3(.84,-.48,.24));
  const side=facing(vec3(-.23,-.38,p.z.sign().mul(.9)));
  const edge=smoothstep(16,19,z).oneMinus();
  // Positive dividend keeps WGSL remainder aligned with GLSL mod.
  const rhythm=beam(p.z.add(120).mod(6).sub(3),2.3).mul(.76).add(.24);
  const porch=edge.mul(beam(x.add(52),5.5)).mul(beam(h.sub(15),17)).mul(rhythm).mul(west);
  const steps=edge.mul(beam(x.add(60),10)).mul(beam(h.sub(3.3),5)).mul(facing(vec3(-.58,.76,.22)));
  const pediment=edge.mul(beam(x.add(54),4)).mul(beam(h.sub(31),6)).mul(west);
  const tower=beam(z.sub(60),11).mul(beam(h.sub(21),17)).mul(
    beam(x.add(48),4).mul(west).add(beam(x.sub(46),4).mul(east).mul(.55))
      .add(beam(z.sub(69),3.5).mul(beam(x.add(1).abs().sub(38),10)).mul(side).mul(.55)));
  const facade=beam(x.add(45),4).mul(beam(z.sub(34),12)).mul(beam(h.sub(13),14)).mul(west);
  const end=beam(z.sub(67),4).mul(beam(x.add(1),18)).mul(beam(h.sub(10),13)).mul(side);
  const light=porch.mul(.92).add(steps.mul(.40)).add(pediment.mul(.76))
    .add(tower.mul(.64)).add(facade.mul(.28)).add(end.mul(.22));
  return pigment.mul(mix(vec3(1,.69,.43),vec3(1,.77,.52),modern))
    .mul(light).mul(mix(.5,1,modern)).mul(night);
}

// Each merged triangle carries an unshaded linear RGB and a finish ID.
// The local frame keeps courses aligned across both roofs and the west front.
export function parliament(night,maps,interior=night,modern=0){
  const mat=new MeshStandardNodeMaterial();
  const finish=attribute('parliamentSurface','vec4');
  const p=positionLocal;
  const stone=finish.a.lessThan(.5),glass=finish.a.greaterThan(.5).and(finish.a.lessThan(1.5));
  let textureColor,roughness;
  if(maps?.map){
    const ratio=texture(maps.map).rgb.div(vec3(.377,.289,.176));
    const properties=texture(maps.roughnessMap).rg;
    textureColor=clamp(ratio.sub(1).mul(1.55).add(.90),.48,1.25).mul(properties.r);
    roughness=clamp(properties.g.mul(1.5),.44,.95);
    const slope=texture(maps.normalMap).rg.sub(vec2(.472,.469)).mul(1.8).add(.5);
    mat.normalNode=normalMap(vec3(stone.select(slope,vec2(.5)),1));
  }else{
    const uv=vec2(p.x.add(p.z).div(1.56),p.y.div(.735));
    const course=uv.add(vec2(uv.y.floor().mod(2).mul(.5),0));
    const seed=dot(course.floor(),vec2(12.9898,78.233)).sin().mul(437.5).fract();
    const edge=min(course.fract(),course.fract().oneMinus());
    const joint=smoothstep(0,.06,min(edge.x,edge.y));
    const detail=smoothstep(.22,.66,fwidth(uv).length()).oneMinus();
    const grain=texture(surface('stone'),uv.mul(vec2(1.23,.83))).r;
    const block=seed.mul(.27).add(.72).add(joint.mul(.11)).mul(grain.mul(.55).add(.59));
    textureColor=mix(.92,block,detail);
    roughness=.82;
  }
  const ledge=min(p.y.sub(25.9).abs(),p.y.sub(35.5).abs());
  const age=ledge.mul(-2).exp().mul(.26).add(smoothstep(36.6,38.2,p.y).mul(.33)).oneMinus();
  const masonry=textureColor.mul(age).mul(smoothstep(.3,1.8,p.y).mul(.24).add(.76));
  const pane=smoothstep(6,26,p.y).mul(.68).add(.65);
  mat.colorNode=finish.rgb.mul(stone.select(masonry,glass.select(pane,1)));
  mat.roughnessNode=stone.select(roughness,glass.select(.16,.44));
  mat.metalnessNode=finish.a.greaterThan(1.5).select(.62,0);
  // Body and both roof geometries can share this material. The role travels
  // with each triangle, including the modern reflector's metal surfaces.
  const light=attribute('wallotLight','vec4'),role=light.y;
  const body=role.lessThan(.5);
  const occupied=smoothstep(mix(.72,.56,modern),mix(.83,.67,modern),light.x);
  const tint=body.select(vec3(1,.58,.30).mul(.47),
    role.lessThan(1.5).select(vec3(.91,.68,.45).mul(.12),vec3(.75,.88,1).mul(.25)));
  const panes=role.greaterThan(2.5).select(vec3(.74,.84,1).mul(.05),
    glass.select(tint.mul(occupied),vec3(0))).mul(interior);
  mat.emissiveNode=stone.and(body).select(wallotWash(mat.colorNode,night,modern),panes);
  return mat;
}

export function fosterGlass(horizon){
  const mat=new MeshBasicNodeMaterial({transparent:true,depthWrite:false});
  const rim=clamp(dot(normalView,positionViewDirection).abs(),0,1).oneMinus();
  mat.colorNode=mix(vec3(.038,.071,.10),horizon,rim.mul(.68).add(.23));
  mat.opacityNode=rim.mul(.29).add(.43);
  return mat;
}
