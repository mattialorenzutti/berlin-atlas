import {MeshStandardNodeMaterial,MeshBasicNodeMaterial} from 'three/webgpu';
import {attribute,positionLocal,vec2,vec3,min,mix,smoothstep,texture,fwidth,
  normalMap, dot,clamp,normalView,positionViewDirection} from 'three/tsl';
import {surface} from './street.js';

// Each merged triangle carries an unshaded linear RGB and a finish ID.
// The local frame keeps courses aligned across both roofs and the west front.
export function parliament(night,maps){
  const mat=new MeshStandardNodeMaterial();
  const finish=attribute('parliamentSurface','vec4');
  const p=positionLocal;
  const stone=finish.a.lessThan(.5),glass=finish.a.lessThan(1.5);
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
  const glow=p.y.greaterThan(29).select(vec3(1,.86,.63),vec3(.36,.22,.1));
  mat.emissiveNode=stone.select(vec3(.12,.075,.035),glass.select(glow,vec3(0))).mul(night);
  return mat;
}

export function fosterGlass(horizon){
  const mat=new MeshBasicNodeMaterial({transparent:true,depthWrite:false});
  const rim=clamp(dot(normalView,positionViewDirection).abs(),0,1).oneMinus();
  mat.colorNode=mix(vec3(.038,.071,.10),horizon,rim.mul(.68).add(.23));
  mat.opacityNode=rim.mul(.29).add(.43);
  return mat;
}
