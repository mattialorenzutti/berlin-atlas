import {AXIS_ANGLE,HALL} from './alignment.js';
import {places} from './landmarks.js';

// Art-directed late evening. Coordinates in metres, linear RGB. The diffuse
// contribution goes through the existing ambient-occlusion and colour passes.
export const night={plaza:[.6,.9,-.35],dir:[.6,.9,-.35],sun:0x91b5fb,power:.22,
  sky:0x829fd6,ground:0x665768,fill:.55,horizon:0x344361,zenith:0x050a20};
const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
const lighting=`
uniform float atlasNight;
uniform sampler2D lampLight;
uniform vec4 lampBounds;
float nightBeam(float x,float width){
  return exp(-x*x/(width*width));
}
vec3 evening(vec3 world,vec3 n,vec3 pigment){
  vec3 light=vec3(0.);
  vec3 amber=vec3(1.,.62,.32);
  float h=world.y;
  float wall=1.-abs(n.y);
  vec2 gate=world.xz-vec2(${places.gate.x},${places.gate.z});
  if(h<1. && length(gate)<60.){
    float paving=nightBeam(gate.x,18.)*nightBeam(gate.y,23.);
    light+=amber*.42*paving;
    pigment+=vec3(.16)*paving;
  }
  if(abs(gate.x)<10. && abs(gate.y)<36. && h<30.){
    float shaft=.24+.90*abs(n.x);
    light+=amber*shaft*(.38+.53*nightBeam(h-14.,3.)+.38*nightBeam(h-2.,5.))*smoothstep(.2,2.,h);
  }
  vec2 reich=world.xz-vec2(${places.reichstag.x}.0,${places.reichstag.z}.0);
  if(abs(reich.x)<65. && abs(reich.y)<77. && h<54.){
    light+=amber*(.19+.41*wall)*(.58+.42*abs(n.x))*smoothstep(.6,3.,h);
    if(length(reich)<22. && h>29.)light+=vec3(.23,.34,.45);
  }
  if(atlasNight<1.5)return light*pigment;
  vec2 p=mat2(${c},${s},${-s},${c})*(world.xz-vec2(${HALL.x}.0,${HALL.z}.0));
  float x=abs(p.x),z=abs(p.y);
  if(x>570. || z>485.)return light*pigment;
  float groundMix=1.-smoothstep(.67,.88,h);
  if(groundMix>0.){
    vec2 st=(p-lampBounds.xy)/lampBounds.zw;
    light+=amber*(1.275*texture2D(lampLight,st).r*groundMix);
  }
  // Nearest original lantern on each of the three perimeter runs.
  if(h<10. && p.y>276. && p.x<0.){
    float south=length(p-vec2(-34.,414.+24.*clamp(floor((p.y-402.)/24.),0.,2.)));
    float west=length(p-vec2(-225.,302.+24.*clamp(floor((p.y-290.)/24.),0.,3.)));
    float across=length(p-vec2(-50.-24.*clamp(floor((-p.x-38.)/24.),0.,7.),392.));
    float d=min(across,min(south,west));
    if(d<.43 && abs(h-7.32)<.44)return vec3(1.65,1.08,.52);
    light+=amber*(1.-groundMix)*.62*nightBeam(d,7.5)*nightBeam(h,4.2);
  }
  float r=length(p);
  if(x<161. && z<180. && h>1.){
    if(h>116. && h<263.){
      // Cool grazing light across the lower ribs, falling off up the copper.
      float flutes=.81+.19*cos(36.*atan(p.x,p.y));
      light+=vec3(.39,.64,.74)*flutes*(.17+.82*exp((116.-h)*.017))*(.38+.62*abs(n.z));
    }else if(h>85. && r<143.){
      light+=amber*(.24+.39*wall+.21*nightBeam(h-111.,2.));
    }else{
      float bay=mod(x+4.,8.)-4.;
      float stepLight=nightBeam(z-172.,7.)*(.22+.31*nightBeam(bay,1.85));
      float wash=.09+.16*wall+.17*nightBeam(h-12.,17.);
      if(x<78. && z>160. && h<60.){
        wash=.12+(.24+.72*nightBeam(h-11.,26.))*max(0.,n.z*sign(p.y)+.28*n.x);
      }else if(x>90. && h<69.){
        float u=mod(x-93.5,11.)-5.5;
        wash*=.46+nightBeam(u,1.7+.095*h);
      }
      wash+=.18*nightBeam(h-57.,5.)*(.25+.75*nightBeam(bay,2.5))+.09*nightBeam(h-81.,4.);
      wash*=.42+.58*wall;
      light+=amber*(h<6.2 && z>166.?stepLight:wash);
    }
  }else if(h>1. && h<85. && p.y>139. && (x>205. || p.y>399. || p.y<159.)){
    float u=mod((x>205.?p.y:p.x)+9.,18.)-9.;
    // The palace has paired shafts in eleven bays either side of the entrance.
    if(p.x< -228. && p.x> -244. && abs(p.y-282.)>12. && h<43.){
      float bay=mod(abs(p.y-282.)-12.,108./11.)-54./11.;
      float focus=nightBeam(abs(bay)-1.65,1.1+.055*max(0.,h-8.));
      float rake=max(0.,.8*n.x-.48*n.y+.22*n.z);
      light+=amber*rake*(.68*focus*nightBeam(h-10.,11.)+.24*nightBeam(h-34.,5.));
    }
    float perimeter=(1.-smoothstep(265.,430.,x))*(1.-smoothstep(422.,490.,p.y));
    light+=amber*(.035+.49*wall)*(.34+nightBeam(u,3.+.18*h))*exp(-h*.015)*perimeter;
  }
  // Spill from the terrace, the side walks and the market canopies.
  if(h<6. && p.y>158.){
    float spill=.17*nightBeam(p.y-178.,9.)*nightBeam(x,80.);
    if(p.y>392.)spill+=.14*nightBeam(x-37.,14.)*nightBeam(p.y-438.,53.);
    light+=amber*spill;
    if(groundMix>=1.)return light*pigment;
    spill=0.;
    if(x>50. && x<191. && p.y>257. && p.y<306.){
      float dx=mod(x-51.,28.)-14.;
      float dz=p.y-272.;
      if((p.x<0. || x>96.) && p.y>281.)dz=p.y-290.;
      vec3 toLamp=normalize(vec3(-dx*sign(p.x),6.13-h,-dz));
      float facing=max(dot(n,toLamp),0.);
      spill+=(.18+.75*facing)*nightBeam(dx,6.)*nightBeam(abs(dz)-2.,6.);
    }
    if(abs(x-191.)<15.){
      float dz=min(abs(p.y-228.),abs(p.y-345.));
      spill+=.34*nightBeam(x-193.,6.)*nightBeam(dz-13.,7.);
    }
    if(p.x>33. && p.x<99. && abs(p.y-298.)<10.){
      float u=mod(p.x-34.5,9.)-4.5;
      spill+=.75*nightBeam(u,3.6)*nightBeam(abs(p.y-298.)-4.,4.);
    }
    light+=amber*spill*(1.-groundMix);
  }
  return light*pigment;
}
`;

// Each six-metre bay has the same origin and storeys at both detail levels.
// No screen-space noise or time dependence when the camera moves.
const windows=`
  if(atlasNight>1.5 && windowBay.w>.5){
    float floorId=max(0.,floor((windowBay.y-9.55)/5.)+1.);
    vec2 cell=floor(windowBay.xz+.5);
    vec3 key=fract(vec3(cell.x,cell.y,floorId)*vec3(.1031,.11369,.13787));
    key+=dot(key,key.yzx+19.19);
    float occupied=fract((key.x+key.y)*key.z);
    float taper=1.-smoothstep(750.,1600.,length(vViewPosition));
    float brightness=floorId==0.?(.18+.32*occupied):smoothstep(.59,.83,occupied)*.64;
    float reveal=.65+.35*smoothstep(0.,4.,mod(windowBay.y-9.55,5.));
    vec3 tint=mix(vec3(1.,.55,.26),vec3(.7,.83,1.),step(.93,occupied));
    reflectedLight.indirectDiffuse+=tint*brightness*reveal*taper;
  }
`;

export function applyNight(shader,uniform,kind,pavement,bounds){
  if(kind==='bays'){
    shader.vertexShader='attribute float pane; varying vec4 windowBay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      windowBay=vec4(instanceMatrix[3].x,position.y,instanceMatrix[3].z,pane);
      #include <begin_vertex>
    `);
    shader.fragmentShader='varying vec4 windowBay;\n'+shader.fragmentShader;
  }
  shader.uniforms.lampLight=pavement;
  shader.uniforms.lampBounds={value:bounds};
  shader.uniforms.atlasNight=uniform;
  shader.fragmentShader=lighting+shader.fragmentShader.replace('#include <aomap_fragment>',`
    if(atlasNight>0.){
      vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 faceN=nonPerturbedNormal*mat3(viewMatrix);
      reflectedLight.indirectDiffuse+=evening(pos,faceN,diffuseColor.rgb);
      ${kind==='bays'?windows:kind==='palace'?`
        if(atlasNight>1.5 && finish==1.){
          float level=floor((p.y-10.3)/4.9);
          float intensity=hash(vec2(floor(p.z/8.),level));
          reflectedLight.indirectDiffuse+=vec3(.83,.55,.31)*(.07+.54*smoothstep(.48,.78,intensity));
        }`:kind==='hallGlass' ? `
        if(atlasNight>1.5){
          float band=pos.y>260.?1.1:pos.y>85.?.5:.34;
          reflectedLight.indirectDiffuse+=vec3(1.,.62,.29)*band*(.55+diffuseColor.g);
        }` : kind==='parliament' ? `
        if(finishData.a>.5 && finishData.a<1.5){
          reflectedLight.indirectDiffuse+=pos.y>29.?vec3(1.,.86,.63):vec3(.36,.22,.1);
        }` : ''}
    }
    #include <aomap_fragment>
  `);
}
