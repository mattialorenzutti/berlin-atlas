import {Fn,If,Loop,Break,float,vec2,vec3,max,texture,positionView,positionWorld,cameraPosition,dFdx,dFdy,smoothstep,normalMap,uv,clamp,mix} from 'three/tsl';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {lampBounds} from './lamp-shadows.js';
import {pavingSpan,pavingVariation} from './plaza-paving.js';

const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
const local=v=>vec2(v.x.mul(c).sub(v.z.mul(s)),v.x.mul(s).add(v.z.mul(c)));

// The horizontal paving uses metre coordinates along the hall axes. An
// explicit LOD keeps derivatives out of the divergent search on mobile GPUs.
function trace(base,surface,mobile){
  const count=mobile?10:18;
  return Fn(()=>{
    const distance=positionView.length();
    const result=base.toVar();
    const lod=max(dFdx(base).length(),dFdy(base).length()).mul(1024).log2().sub(.7).max(0);
    const mip=lod.toConst();
    If(distance.lessThan(12),()=>{
      const ray=cameraPosition.sub(positionWorld).normalize();
      const fade=smoothstep(6,12,distance).oneMinus();
      const delta=local(ray).mul(vec2(-.005,.005)).mul(fade).div(ray.y.max(.16));
      const previous=float(.8).sub(texture(surface,base).level(mip).a).toVar();
      If(previous.greaterThan(0),()=>{
        Loop(count,({i})=>{
          const t=float(i).add(1).div(count);
          const gap=float(.8).sub(texture(surface,base.add(delta.mul(t))).level(mip).a).sub(t);
          If(gap.lessThanEqual(0),()=>{
            const hit=float(i).add(previous.div(previous.sub(gap).max(.00001))).div(count);
            result.addAssign(delta.mul(hit));
            Break();
          });
          previous.assign(gap);
        });
      });
    });
    return result;
  })();
}

export function granite(lit,mobile,lamps){
  const node=new MeshStandardNodeMaterial();
  node.copy(lit);
  const base=uv().mul(vec2(.2,-.2)).add(vec2(.095,.8));
  const coords=lit.userData.granite==='parallax'?trace(base,lit.roughnessMap,mobile):base;
  const grad=[dFdx(base),dFdy(base)];
  const albedo=texture(lit.map,coords).grad(...grad).rgb;
  const packed=texture(lit.roughnessMap,coords).grad(...grad);
  const footprint=grad[0].abs().add(grad[1].abs()).mul(5);
  const span=max(footprint.x,footprint.y);
  const fade=smoothstep(.12,.65,span).oneMinus();
  const metres=coords.sub(vec2(.095,0)).mul(5);
  const flag=mix(metres,metres.floor().add(.5),fade).div(pavingSpan);
  const variation=texture(pavingVariation(),flag).grad(...grad.map(v=>v.mul(5/pavingSpan))).sub(.5);
  const slab=variation.r.mul(fade),warmth=variation.g.mul(fade);
  const aggregate=variation.b.mul(.34).add(1);
  const stone=mix(albedo.sqrt(),vec3(.40,.34,.28),smoothstep(.035,.18,span).mul(.72));
  const joint=smoothstep(.3,.7,packed.a).oneMinus();
  node.colorNode=stone.mul(vec3(1.15,1.19,1.22)).mul(lit.color).mul(aggregate)
    .mul(vec3(.1,.017,-.09).mul(warmth).add(slab.mul(.31)).add(1)).mul(joint.mul(.42).oneMinus());
  node.roughnessNode=clamp(packed.g.sub(.16).add(slab.mul(.16)).add(joint.mul(.15)).add(variation.a.mul(.13)),.39,.95);
  // TSL builds the tangent frame from the geometry UVs. Reflect its V
  // slope to match the negative vertical repeat in the scan coordinates.
  node.normalNode=normalMap(texture(lit.normalMap,coords).grad(...grad),vec2(1.65,-1.65).mul(fade));
  node.aoNode=packed.r;
  if(lamps){
    const point=local(positionWorld.sub(vec3(AXIS_ORIGIN.x,0,AXIS_ORIGIN.z)));
    const st=point.sub(vec2(lampBounds.x,lampBounds.y)).div(vec2(lampBounds.z,lampBounds.w));
    node.emissiveNode=texture(lamps,st).r.mul(node.colorNode).mul(vec3(1.275,.70,.33));
  }
  return node;
}
