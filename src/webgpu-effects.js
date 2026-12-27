import {traa} from 'three/addons/tsl/display/TRAANode.js';
import {fxaa} from 'three/addons/tsl/display/FXAANode.js';
import {RenderPipeline,Color} from 'three/webgpu';
import {Fn,If,rtt,float,vec2,mrt,output,velocity,screenSize,max,min,smoothstep,renderOutput,pass,vec3,vec4,mix,clamp,uniform,luminance,screenUV,screenCoordinate,interleavedGradientNoise} from 'three/tsl';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {godrays} from 'three/addons/tsl/display/GodraysNode.js';

// Compress only the bright shoulder, preserving hue in sunlit limestone.
function shoulder(rgb){
  const peak=max(rgb.r,max(rgb.g,rgb.b));
  const excess=peak.sub(.72).max(0);
  return rgb.mul(min(1,excess.mul(.28).div(excess.add(.28)).add(.72).div(peak.max(.001))));
}

// Extract at quarter width and height. The main composite shares its
// depth/colour neighbourhood between contact shading and sharpening.
function movingLight(color,depth,quality,sharp,shade,threshold,gain){
  const bright=rtt(vec4(color.rgb.sub(threshold).max(0),1),null,null,{resolutionScale:.25});
  return Fn(()=>{
    const base=color.rgb.toVar(),result=base.toVar();
    If(quality.greaterThan(.01),()=>{
      const glow=vec3(0).toVar(),blur=vec3(0).toVar(),contact=float(0).toVar();
      const centre=depth.r.oneMinus().max(.00001);
      for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]]){
        const offset=vec2(x,y).div(screenSize);
        const neighbour=color.sample(screenUV.add(offset.mul(1.6))).level(0).rgb;
        blur.addAssign(neighbour);
        glow.addAssign(bright.sample(screenUV.add(offset.mul(4))).level(0).rgb);
        const sample=depth.sample(screenUV.add(offset.mul(4))).level(0).r;
        const gap=depth.r.sub(sample).div(centre);
        contact.addAssign(smoothstep(.015,.065,gap).mul(smoothstep(.10,.35,gap).oneMinus()));
      }
      const detail=clamp(base.sub(blur.mul(.25)),-.085,.085).mul(sharp);
      const halo=glow.mul(gain.mul(.25)).mul(clamp(base,0,1).oneMinus());
      const occluded=base.mul(contact.mul(.11)).mul(shade);
      result.addAssign(detail.add(halo).sub(occluded).mul(quality));
    });
    return result.max(0);
  })();
}

// Keep separate targets so starting and stopping a gesture never resizes the world pass.
export function effects(renderer,scene,camera,sun,mobile){
  const temporal=new URLSearchParams(location.search).get('aa')==='taa';
  const pipeline=new RenderPipeline(renderer);
  const world=pass(scene,camera);
  const color=world.getTextureNode('output'),depth=world.getTextureNode('depth');
  const halo=bloom(color,.1,.32,.68);
  const contact=ao(depth,null,camera);
  contact.resolutionScale=mobile ? .5 : .75;
  contact.samples.value=mobile?8:16;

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
  function antialias(target,rgb,scenePass){
    target.outputColorTransform=false;
    if(temporal){
      scenePass.setMRT(mrt({output,velocity}));
      rgb=traa(vec4(rgb,1),scenePass.getTextureNode('depth'),scenePass.getTextureNode('velocity'),camera).rgb;
    }
    const graded=shoulder(rgb);
    const display=renderOutput(vec4(mix(graded,printColor(graded),print),1));
    target.outputNode=temporal?display:fxaa(display);
  }
  antialias(pipeline,lit,world);
  const budget=uniform(1),sharp=uniform(0);
  let motion,walking,lastFast=-Infinity;
  return (setting,occlusion,rays,printing,distance,fast,scale,quality,animate)=>{
    print.value=Number(printing);
    const night=setting==='night',late=setting==='late';
    // Fade the full-resolution effects back in as the camera settles.
    const now=performance.now();
    if(fast)lastFast=now;
    const settle=fast || !animate?1:Math.min(1,(now-lastFast)/240);
    halo.threshold.value=night ? .21 : late ? .5 : .72;
    halo.strength.value=(night ? .23 : .095)*(.65+.35*settle);
    tint.value.copy(sun.color).multiplyScalar(settle).multiplyScalar(rays?(night ? .009 : late ? .085 : .036):0);
    // Resolve small joints at street level and larger recesses from the square.
    contact.radius.value=2.8+2.7*Math.min(1,Math.max(0,(distance-60)/800));
    shade.value=occlusion?Math.min(1,Math.max(0,(4800-distance)/1600))*(night ? .36 : .47)*(.35+.65*settle):0;
    if(fast){
      if(!motion){
        motion=new RenderPipeline(renderer);
        walking=pass(scene,camera);
        const compact=movingLight(walking.getTextureNode('output'),walking.getTextureNode('depth'),
          budget,sharp,shade,halo.threshold,halo.strength);
        antialias(motion,compact,walking);
      }
      budget.value=quality;
      sharp.value=.08+(1-scale)*.78;
      walking.setResolutionScale(scale);
      motion.render();
      return;
    }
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
