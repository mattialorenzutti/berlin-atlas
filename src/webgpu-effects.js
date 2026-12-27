import {traa} from 'three/addons/tsl/display/TRAANode.js';
import {fxaa} from 'three/addons/tsl/display/FXAANode.js';
import {RenderPipeline,Color,Vector2,Vector3} from 'three/webgpu';
import {colorGrade,contactRange} from './post-processing.js';
import {denseDisplay} from './motion-resolution.js';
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

// Match the linear-light WebGL composite. The curve vanishes at black
// and white, and the saturation boost tapers off for vivid colours.
function gradeColor(rgb,grade){
  const l=luminance(rgb);
  const chroma=max(rgb.r,max(rgb.g,rgb.b)).sub(min(rgb.r,min(rgb.g,rgb.b)));
  const warmth=mix(vec3(-.078,.002,.095),vec3(.052,.009,-.042),smoothstep(.025,.52,l));
  const curve=l.sub(.32).mul(grade.x).add(warmth.mul(grade.z));
  const sat=grade.y.mul(smoothstep(.05,.48,chroma).oneMinus());
  return clamp(rgb.add(rgb.mul(rgb.oneMinus()).mul(curve)).add(rgb.sub(l).mul(sat)),0,1);
}

// Extract at quarter width and height. The main composite shares its
// depth/colour neighbourhood between contact shading and sharpening.
function movingLight(color,depth,quality,sharp,shade,threshold,gain){
  const bright=rtt(vec4(color.rgb.sub(threshold).max(0),1),null,null,{resolutionScale:.25,depthBuffer:false});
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
      // Limit ringing on silhouettes when upscaling a moving view.
      const delta=base.sub(blur.mul(.25));
      const preserve=smoothstep(.045,.23,luminance(delta.abs())).oneMinus();
      const detail=clamp(delta,-.065,.065).mul(sharp).mul(preserve);
      const halo=glow.mul(gain.mul(.25)).mul(clamp(base,0,1).oneMinus());
      const occluded=base.mul(contact.mul(.11)).mul(shade).mul(depth.r.lessThan(1).select(1,0));
      result.addAssign(detail.add(halo).sub(occluded).mul(quality));
    });
    return result.max(0);
  })();
}

// Cap only the low-frequency light buffers on dense desktop displays. GTAO
// compiles its sample count into the shader, so vary only the ray uniform
// during gestures. Neither effect reallocates its target when motion stops.
export function lightSampling(contact,volume,width,height,mobile,moving){
  const pixels=Math.max(1,width*height);
  contact.resolutionScale=mobile ? .5 : Math.min(.75,Math.sqrt(1920*1080/pixels));
  volume.resolutionScale=mobile ? .25 : Math.min(.4,Math.sqrt(800*800/pixels));
  volume.raymarchSteps.value=mobile || moving?18:32;
}

// Keep separate targets so starting and stopping a gesture never resizes the world pass.
export function effects(renderer,scene,camera,sun,mobile){
  const temporal=new URLSearchParams(location.search).get('aa')==='taa';
  const pipeline=new RenderPipeline(renderer);
  const world=pass(scene,camera);
  const color=world.getTextureNode('output'),depth=world.getTextureNode('depth');
  const halo=bloom(color,.1,.32,.68);
  const contact=ao(depth,null,camera);
  contact.samples.value=mobile?8:16;
  contact.useTemporalFiltering=temporal;

  const size=new Vector2();
  const volume=godrays(depth,camera,sun);
  volume.density.value=.12;
  volume.maxDensity.value=.65;
  const tint=uniform(new Color()),shade=uniform(0),print=uniform(0);
  const grade=uniform(new Vector3()),retention=uniform(0);
  // The smaller AO texture can straddle a roof and the sky. Suppress
  // leakage there and preserve sunlit stone and emissive windows.
  const discontinuity=depth.r.fwidth().div(depth.r.oneMinus().max(.00001));
  const edge=smoothstep(.035,.35,discontinuity);
  const receiver=depth.r.lessThan(1).select(edge.mul(-.78).add(1),0);
  const light=smoothstep(.38,.96,luminance(color.rgb)).mul(-.65).add(1);
  const stone=color.rgb.mul(mix(1,contact.getTextureNode().r,shade.mul(receiver).mul(light)));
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
    const compressed=shoulder(rgb);
    const display=renderOutput(vec4(mix(gradeColor(compressed,grade),printColor(compressed),print),1));
    if(temporal){
      target.outputNode=display;
      return;
    }
    // Reuse FXAA's input target. Restore a fraction of fine detail only
    // where the filter made a small correction. Keep hard diagonals smooth.
    const frame=rtt(display,null,null,{depthBuffer:false});
    const filtered=fxaa(frame);
    // The reduced-scale pipeline already sharpens its colour neighbourhood.
    // Skip the extra full-size lookup on that path.
    if(scenePass!==world){
      target.outputNode=filtered;
      return;
    }
    const change=luminance(filtered.rgb.sub(frame.rgb).abs());
    target.outputNode=mix(filtered,frame,retention.mul(smoothstep(.045,.16,change).oneMinus()));
  }
  antialias(pipeline,lit,world);
  const budget=uniform(1),sharp=uniform(0);
  let motion,walking,lastFast=-Infinity;
  return (setting,occlusion,rays,printing,distance,moving,scale,quality,animate)=>{
    const fast=moving && (mobile || scale<1 || denseDisplay(renderer.domElement));
    print.value=Number(printing);
    colorGrade(grade.value,setting);
    retention.value=printing?0:.23;
    const night=setting==='night',late=setting==='late';
    // Fade the full-resolution effects back in as the camera settles.
    const now=performance.now();
    if(fast)lastFast=now;
    const settle=fast || !animate?1:Math.min(1,(now-lastFast)/240);
    halo.threshold.value=night ? .21 : late ? .5 : .72;
    halo.strength.value=(night ? .23 : .095)*(.65+.35*settle);
    tint.value.copy(sun.color).multiplyScalar(settle).multiplyScalar(rays?(night ? .009 : late ? .085 : .036):0);
    // Resolve small joints at street level and larger recesses from the square.
    contactRange(contact,distance);
    shade.value=occlusion?Math.min(1,Math.max(0,(4800-distance)/1600))*(night ? .38 : .58)*(.35+.65*settle):0;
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
    renderer.getDrawingBufferSize(size);
    lightSampling(contact,volume,size.x,size.y,mobile,moving);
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
