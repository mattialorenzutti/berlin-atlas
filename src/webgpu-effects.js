import {fxaa} from 'three/addons/tsl/display/FXAANode.js';
import {RenderPipeline,Color} from 'three/webgpu';
import {renderOutput,pass,vec3,vec4,mix,clamp,uniform,luminance,screenUV,screenCoordinate,interleavedGradientNoise} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {godrays} from 'three/addons/tsl/display/GodraysNode.js';

// Keep separate targets so starting and stopping a gesture never resizes the world pass.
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
  // FXAA measures contrast after output conversion. Keep single-sample depth
  // for the ray and occlusion passes, including on mobile WebGPU.
  function antialias(target,rgb){
    target.outputColorTransform=false;
    target.outputNode=fxaa(renderOutput(vec4(mix(rgb,printColor(rgb),print),1)));
  }
  antialias(pipeline,lit);
  // Retain the print look without evaluating bloom, AO and rays while walking.
  let motion,walking;
  return (setting,occlusion,rays,printing,distance,fast,scale)=>{
    print.value=Number(printing);
    if(fast){
      if(!motion){
        motion=new RenderPipeline(renderer);
        walking=pass(scene,camera);
        antialias(motion,walking.getTextureNode('output').rgb);
      }
      walking.setResolutionScale(scale);
      motion.render();
      return;
    }
    const night=setting==='night',late=setting==='late';
    halo.threshold.value=night ? .21 : late ? .5 : .72;
    halo.strength.value=night ? .23 : .095;
    tint.value.copy(sun.color).multiplyScalar(rays?(night ? .009 : late ? .085 : .036):0);
    shade.value=occlusion?Math.min(1,Math.max(0,(4800-distance)/1600))*.42:0;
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
