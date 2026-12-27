import {MeshStandardNodeMaterial,MeshLambertNodeMaterial,MeshBasicNodeMaterial,AdditiveBlending,DoubleSide} from 'three/webgpu';
import {attribute,uniform,vec2,vec3,vec4,normalWorld,positionLocal,positionGeometry,positionWorld,
  cameraWorldMatrix,texture,uv,sin,atan,mix,smoothstep,materialColor,diffuseColor,dot,min,fwidth} from 'three/tsl';
import {AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {cloudBase,cloudSpan} from './cloud-field.js';

// Sample the same cloud field as the sky, displaced along the solar ray.
export function cloudShade(noise,sun,drift,dark){
  const sheet=positionWorld.xz.add(sun.xz.mul(positionWorld.y.negate().add(cloudBase).div(sun.y.max(.2))));
  const st=sheet.div(cloudSpan).add(drift);
  return smoothstep(.51,.72,texture(noise,st).level(4).a).mul(.24).mul(dark.oneMinus()).oneMinus();
}

export function facadeFinishes(grain,modern){
  const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
  const p=positionWorld.sub(vec3(AXIS_ORIGIN.x,0,AXIS_ORIGIN.z));
  const u=p.x.mul(c).sub(p.z.mul(s)),v=p.z.mul(c).add(p.x.mul(s));
  const st=normalWorld.y.abs().greaterThan(.7).select(vec2(u,v),
    vec2(normalWorld.x.abs().greaterThan(.65).select(v,u),p.y));
  const row=st.y.div(.82);
  const course=vec2(st.x.div(1.8).add(row.floor().mod(2).mul(.5)),row);
  const edge=min(course.fract(),course.fract().oneMinus()).mul(vec2(1.8,.82));
  const dist=min(edge.x,edge.y);
  const joint=smoothstep(.003,fwidth(dist).min(.045).add(.012),dist).oneMinus();
  const id=sin(dot(course.floor(),vec2(12.9898,78.233))).mul(437.5).fract();
  const detail=texture(grain,st.mul(.45)).r;
  const streak=texture(grain,st.mul(vec2(1.4,.055))).r;
  const dirt=smoothstep(.5,3.4,p.y).oneMinus().mul(.17).add(streak.oneMinus().mul(.16));
  const wear=modern.mul(id.lessThan(.958).select(1,0)).mul(dirt.add(.08));
  const south=v.greaterThanEqual(402).and(v.lessThanEqual(480)).and(u.abs().lessThanEqual(361));
  const dressing=u.lessThan(0).select(vec3(1.055,.99,.92),vec3(.88,.94,1.045));
  const plinth=mix(.68,1,smoothstep(.5,3.4,p.y));
  const stone=vec3(.73,.64,.5).mul(detail.mul(.22).add(id.mul(.11)).add(.82))
    .mul(south.select(dressing.mul(plinth),vec3(1)))
    .mul(joint.mul(.32).oneMinus()).mul(wear.oneMinus());
  const h=st.y.sub(.35).div(4.72).fract();
  const sky=smoothstep(.32,.47,h.add(st.x.mul(1.7).sin().mul(.055)));
  const glass=mix(vec3(.12,.157,.17),vec3(.11,.207,.247),modern)
    .mul(sky.mul(.7).add(.35).add(detail.mul(.2)));
  const bronze=mix(vec3(.23,.14,.072),vec3(.068,.064,.05),modern);
  const metal=mix(bronze,vec3(.045,.153,.129),modern.mul(smoothstep(.43,.72,streak)))
    .mul(detail.mul(.55).add(.65));
  return {stone,glass,metal};
}

export function weathered(lit,name,modern){
  const node=new MeshStandardNodeMaterial().copy(lit);
  const p=positionLocal;
  const base=materialColor.rgb;
  if(name==='Seamed dome' || name==='Copper ribs'){
    const angle=atan(p.z,p.x);
    const streak=sin(angle.mul(198).add(sin(p.y.mul(.18)).mul(.7)));
    const oxide=sin(angle.mul(24).add(p.y.mul(.09).cos().mul(.6))).mul(sin(p.y.mul(.2).add(angle.mul(9))));
    const tint=mix(vec3(.71,.84,.88),vec3(1.14,1.09,1.01),oxide.mul(.5).add(.5));
    node.colorNode=base.mul(mix(vec3(1),tint.mul(streak.mul(.055).add(1)),modern));
  }else if(name==='Ashlar walls' || name==='Travertine shafts'){
    const u=p.x.add(p.z);
    const runs=sin(u.mul(3.2).add(sin(u.mul(2.1))).add(sin(p.y.mul(.63)).mul(.31)));
    const age=runs.mul(.045).add(.055).add(smoothstep(1,7,p.y).oneMinus().mul(.18));
    node.colorNode=base.mul(age.mul(modern).oneMinus());
  }else node.colorNode=base;
  return node;
}

export function lawn(source){
  const node=new MeshStandardNodeMaterial().copy(source.sunlit);
  const st=uv().mul(vec2(source.map.repeat.x,source.map.repeat.y));
  const warp=sin(st.yx.mul(1.4)).mul(.2).add(sin(st.mul(2.1).add(st.yx)).mul(.095));
  const sod=texture(source.map,st.add(warp)).rgb;
  const field=texture(source.map,vec2(st.x.mul(.31).add(st.y.mul(.19)),st.y.mul(.31).sub(st.x.mul(.19)))).rgb;
  const mowing=smoothstep(-.13,.13,sin(st.x.mul(5.7).add(sin(st.y.mul(4)).mul(.06))));
  node.colorNode=mix(mix(sod,field,.49),texture(source.map,st.mul(5.3)).rgb,.29).mul(mowing.mul(.042).add(1));
  return node;
}

export function leaves(source,clock,sun,daylight){
  const node=new MeshLambertNodeMaterial().copy(source.sunlit);
  const p=positionGeometry;
  const phase=positionLocal.x.add(p.y.mul(.63)).add(positionLocal.z);
  const sway=sin(clock.mul(1.3).add(phase)).mul(.045).mul(smoothstep(3,10,p.y));
  node.positionNode=positionLocal.add(vec3(sway,0,0));
  // Reuse the shaded leaf colour, including vertex and instance tints.
  // Backlighting should keep the green in the leaf, even in deep shade.
  node.emissiveNode=diffuseColor.rgb.mul(dot(normalWorld,sun).negate().max(0)).mul(daylight).mul(.84);
  return node;
}

export function lampHalo(){
  const node=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending});
  const d=uv().sub(.5).length().mul(2);
  const billboard=cameraWorldMatrix.mul(vec4(positionGeometry.xy.mul(2.4),.22,0)).xyz;
  node.positionNode=positionLocal.sub(positionGeometry).add(billboard);
  node.colorNode=vec3(1,.7,.36);
  node.opacityNode=d.mul(-17).exp().mul(.64).add(d.mul(-4).exp().mul(.19)).mul(smoothstep(.6,1,d).oneMinus());
  return node;
}

export function blades(source,eye,clock){
  const node=new MeshLambertNodeMaterial().copy(source.sunlit);
  const range=attribute('bladeRange','float');
  const d=positionLocal.sub(uniform(eye)).length();
  const fade=smoothstep(range.mul(.42),range,d).oneMinus();
  const height=positionLocal.y.sub(.549).mul(fade);
  const sway=sin(positionLocal.x.mul(2).add(positionLocal.z).add(clock.mul(1.6)));
  node.positionNode=vec3(positionLocal.x.add(sway.mul(height).mul(.16)),height.add(.549),positionLocal.z);
  return node;
}
