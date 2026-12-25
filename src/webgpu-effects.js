import {RenderPipeline,Color} from 'three/webgpu';
import {pass,vec3,vec4,mix,clamp,uniform,luminance,screenUV,screenCoordinate,interleavedGradientNoise} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {godrays} from 'three/addons/tsl/display/GodraysNode.js';

// Reuse one colour/depth pass. Mobile motion bypasses the expensive nodes.
export function effects(renderer,scene,camera,sun,mobile){
  const pipeline=new RenderPipeline(renderer);
  const world=pass(scene,camera);
  const color=world.getTextureNode('output'),depth=world.getTextureNode('depth');
  const halo=bloom(color,.1,.32,.68);
  const contact=ao(depth,null,camera);
  contact.resolutionScale=mobile ? .5 : .75;
  contact.samples.value=mobile?8:16;
  contact.radius.value=3.8;
  const volume=godrays(depth,camera,sun);
  volume.resolutionScale=mobile ? .25 : .4;
  volume.raymarchSteps.value=mobile?18:32;
  volume.density.value=.12;
  volume.maxDensity.value=.65;
  const tint=uniform(new Color()),shade=uniform(0),print=uniform(0);
  const stone=color.rgb.mul(mix(1,contact.getTextureNode().r,shade));
  const haze=volume.getTextureNode().r.mul(tint);
  const lit=stone.add(halo.rgb.add(haze).mul(clamp(stone,0,1).oneMinus()));
  pipeline.outputNode=vec4(mix(lit,printColor(lit),print),1);
  // Retain the print look without evaluating bloom, AO and rays while walking.
  let motionPrint;
  return (setting,occlusion,rays,printing,distance,fast)=>{
    if(fast){
      if(!motionPrint){
        motionPrint=new RenderPipeline(renderer);
        motionPrint.outputNode=vec4(printColor(color.rgb),1);
      }
      motionPrint.render();
      return;
    }
    const night=setting==='night',late=setting==='late';
    halo.threshold.value=night ? .21 : late ? .5 : .72;
    halo.strength.value=night ? .23 : .095;
    tint.value.copy(sun.color).multiplyScalar(rays?(night ? .009 : late ? .085 : .036):0);
    shade.value=occlusion?Math.min(1,Math.max(0,(4800-distance)/1600))*.42:0;
    print.value=Number(printing);
    pipeline.render();
  };
}

function printColor(lit){
  const grey=luminance(lit);
  const radius=screenUV.sub(.5);
  const paper=grey.mul(.84).add(.08).pow(1.13).add(.008);
  return mix(vec3(1.065,.978,.815).mul(paper),lit,.12)
    .mul(radius.dot(radius).mul(-.34).add(1))
    .add(interleavedGradientNoise(screenCoordinate).sub(.5).mul(.056).mul(paper.sqrt()));
}
