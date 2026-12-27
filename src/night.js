import {HALL_Z,AXIS_ANGLE,AXIS_ORIGIN,WALLOT} from './alignment.js';
import {places} from './landmarks.js';
import {parliament as extension,rotundaZ} from './square.js';

// Art-directed late evening. Coordinates in metres, linear RGB. The diffuse
// contribution goes through the existing ambient-occlusion and colour passes.
export const night={dir:[.6,.9,-.35],sun:0x91b5fb,power:.22,
  sky:0x829fd6,ground:0x665768,fill:.55,horizon:0x344361,zenith:0x050a20};
const c=Math.cos(AXIS_ANGLE),s=Math.sin(AXIS_ANGLE);
const lighting=`
uniform float atlasNight;
uniform vec2 atlasInterior;
uniform sampler2D lampLight;
uniform vec4 lampBounds;
float nightBeam(float x,float width){
  return exp(-x*x/(width*width));
}
vec3 galleryWash(vec3 world,vec3 n,vec3 pigment,bool links){
  vec2 p=mat2(${c},${s},${-s},${c})*(world.xz-vec2(${AXIS_ORIGIN.x}.0,${AXIS_ORIGIN.z}.0));
  float crossLink=links?nightBeam(p.y-${rotundaZ.toFixed(3)},6.5)*smoothstep(188.,201.,abs(p.x)):0.;
  float run=nightBeam(abs(p.x)-193.,links?5.5:31.);
  float phase=mix(p.y+4.5,abs(p.x),crossLink);
  float rhythm=.77+.23*cos(phase*.6981317);
  rhythm*=.87+.13*cos(phase*.153+1.4);
  float height=nightBeam(world.y-(links?14.:24.),links?9.:16.);
  float facing=.45+.4*(1.-abs(n.y))+.35*max(-n.y,0.);
  float power=atlasNight>1.5?.36:.16;
  float wash=max(run,crossLink)*rhythm*height*facing*power;
  if(!links){
    // Five rows of bronze bosses in the nine-metre ceiling grid. Narrow
    // bounce on each coffer and softer, overlapping pools at the landing.
    float x=abs(p.x)-185.5,z=abs(p.y-(${HALL_Z}.0));
    float edge=(1.-smoothstep(18.,23.,abs(x)))*(1.-smoothstep(85.,91.,z));
    float dx=mod(x+4.5,9.)-4.5,dz=mod(z,9.)-4.5;
    float coffer=nightBeam(world.y-38.7,1.)*nightBeam(dx,1.95)*nightBeam(dz,1.95);
    float floorWash=nightBeam(world.y-6.,5.)*(.6+.4*nightBeam(dx,3.)*nightBeam(dz,3.));
    wash+=edge*(.84*coffer+.34*floorWash)*(atlasNight>1.5?1.:.52);
  }
  return vec3(1.,.62,.32)*pigment*wash;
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
  vec2 p=mat2(${c},${s},${-s},${c})*(world.xz-vec2(${AXIS_ORIGIN.x}.0,${AXIS_ORIGIN.z}.0));
  float x=abs(p.x),z=abs(p.y);
  // The crescent arcades and the 18 piers are in the avenue frame.
  // Limit the wash to their actual frontage, including the stair treads.
  if(h>.25 && h<76. && p.y>1145. && p.y<1590. && x<130.){
    float age=step(1.5,atlasNight);
    float wash=0.;
    if(p.y>1475. && x>87.){
      float dz=p.y-1530.;
      float d=length(vec2(x,dz));
      float bay=cos(atan(dz,x)*159.23077);
      float arcade=nightBeam(d-111.,4.8)*nightBeam(h-4.,6.)*(.62-.22*bay);
      float upper=nightBeam(d-110.,2.4)*nightBeam(h-17.,12.)*(.14-.055*bay);
      wash=(arcade+upper)*(1.-smoothstep(47.,52.,abs(dz)))*(.32+.68*wall);
    }else if(p.x< -60. && p.y>1174. && p.y<1348.){
      float bay=mod(p.y-1178.55+4.85,9.7)-4.85;
      float piers=nightBeam(p.x+81.,4.)*nightBeam(bay,1.7+.06*h)*nightBeam(h-13.,25.);
      float steps=nightBeam(p.x+72.,7.)*nightBeam(h-2.,3.)*(.10+.08*nightBeam(bay,3.));
      wash=(.65*piers*wall+steps)*(1.-smoothstep(82.,87.,abs(p.y-1261.)));
    }
    return pigment*(light+mix(amber,vec3(1.,.78,.57),age)*wash*mix(.43,1.,age));
  }
  // Recessed stone arcades face the two outer pedestrian promenades.
  if(p.y>1750. && p.y<4011. && abs(x-94.)<10. && h>.48 && h<42.){
    float rhythm=.58+.42*cos((p.y-1945.)*.14959965);
    float beam=nightBeam(x-93.,5.)*nightBeam(h-6.,11.)*rhythm;
    float ledge=nightBeam(h-27.,6.)*nightBeam(x-94.,3.);
    light+=mix(amber,vec3(1.,.76,.49),step(1.5,atlasNight))*wall*(.52*beam+.083*ledge)
      *mix(.36,1.,step(1.5,atlasNight));
  }
  if(x>570. || z>485.)return light*pigment;
  float groundMix=1.-smoothstep(.67,.88,h);
  if(atlasNight>1.5 && groundMix>0.){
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
  vec2 hall=p-vec2(0.,${HALL_Z}.0);
  float civic=step(1.5,atlasNight);
  // Local pools on the two portals and the south threshold. Avoid lighting
  // the entire floor of the rotunda or the backs of the wings.
  float entrance=nightBeam(p.x-249.,5.)*nightBeam(p.y-80.,14.);
  float balcony=nightBeam(p.x+232.,7.)*nightBeam(p.y-282.,12.);
  float threshold=nightBeam(x-44.,6.)*nightBeam(p.y-440.,28.);
  float accents=(entrance+balcony+.66*threshold)*nightBeam(h-9.,13.);
  light+=amber*accents*(.42+.58*wall)*mix(.48,.84,civic);
  // The doors sit behind the stairs. Aim along the carved band and the
  // three recesses, leaving the passage and the pylon roof dark.
  if(x>42. && x<71. && abs(p.y-440.)<32. && h>1. && h<42.){
    float dz=abs(p.y-440.);
    float doors=nightBeam(min(dz,abs(dz-15.)),4.4)*nightBeam(x-53.,4.)*nightBeam(h-9.,7.);
    float frieze=nightBeam(x-46.,3.)*nightBeam(h-16.83,2.3);
    float niches=nightBeam(x-50.,6.)*nightBeam(h-27.,9.)*nightBeam(abs(dz-15.),5.);
    float aperture=1.-smoothstep(21.,25.,dz);
    light+=mix(amber,vec3(1.,.78,.53),civic)*aperture*(.2+.8*wall)*
      ((.51*doors+.32*frieze)*mix(.55,1.,civic)+.20*niches*civic);
  }
  if(abs(p.x+232.)<18. && abs(p.y-282.)<23. && h>7. && h<46.){
    float ledge=nightBeam(p.x+226.,4.)*nightBeam(h-15.4,2.6);
    float panels=nightBeam(p.x+232.,3.)*nightBeam(h-32.,6.);
    light+=amber*nightBeam(p.y-282.,10.)*max(0.,.82*n.x-.36*n.y+.28*n.z)
      *(.48*ledge+.32*panels)*mix(.45,1.,civic);
  }
  // Basin loggia extends beyond the main block. Keep both colonnades
  // (-163 and -192 m), the coffered soffit and the outer flight in one wash.
  if(hall.y< -158. && x<65. && h<49.){
    float bay=mod(x+4.4,8.8)-4.4;
    float rhythm=.53+.47*nightBeam(bay,2.6);
    float shafts=(.13+.36*wall)*nightBeam(h-18.,22.)*nightBeam(hall.y+177.5,26.);
    float stair=.29*nightBeam(hall.y+201.,9.)*nightBeam(h,7.);
    float soffit=.21*nightBeam(h-38.7,3.2)*max(-n.y,0.);
    light+=amber*rhythm*(shafts+stair+soffit)*mix(.42,1.,civic);
    return light*pigment;
  }
  if(civic<.5){
    float porch=nightBeam(hall.y-164.,12.)*nightBeam(h-13.,25.);
    float rhythm=nightBeam(mod(p.x+4.5,9.)-4.5,3.);
    light+=amber*porch*(.2+.55*rhythm)*wall;
    light+=amber*.18*nightBeam(hall.y-172.,7.)*nightBeam(h,6.)*nightBeam(x,72.);
    light+=amber*.12*nightBeam(p.y-405.,5.)*nightBeam(h-7.,14.)*wall;
    light+=amber*.17*nightBeam(p.x+236.,6.)*nightBeam(p.y-282.,110.)*nightBeam(h-13.,18.)*wall;
    if(h<116. || h>263.)return light*pigment;
  }
  float r=length(hall);
  z=abs(hall.y);
  if(x<161. && z<180. && h>1.){
    if(h>=116. && h<=263.){
      float rise=h-116.;
      float wave=.5+.5*cos(36.*atan(hall.x,hall.y));
      float ribs=pow(wave,4.)*(1.-smoothstep(22.,127.,rise));
      vec3 copper=vec3(.16,.117,.078)*(.24+.76*exp(-.012*rise));
      vec3 patina=vec3(.47,.73,.79)*(.17+.83*exp(-.014*rise))*(.68+.72*ribs);
      light+=mix(copper,patina,civic)*(.74+.26*abs(n.z));
      light+=amber*nightBeam(h-261.,8.)*mix(.035,.21,civic);
    }else if(h>263.){
      light+=amber*.35*nightBeam(h-275.,13.);
    }else if(h>85. && r<143.){
      float fluting=.5+.5*cos(72.*atan(hall.x,hall.y));
      light+=amber*((.085+.27*wall)*(.65+.48*fluting)*nightBeam(h-92.,18.)+.17*nightBeam(h-111.,2.));
    }else{
      float bay=mod(x+4.5,9.)-4.5;
      float stepLight=nightBeam(z-172.,7.)*(.22+.31*nightBeam(bay,1.85));
      float wash=.09+.16*wall+.17*nightBeam(h-12.,17.);
      if(x<78. && z>160. && h<60.){
        wash=.12+(.24+.72*nightBeam(h-11.,26.))*max(0.,n.z*sign(hall.y)+.28*n.x);
      }else if(x>90. && h<69.){
        float u=mod(x-93.5,11.)-5.5;
        wash*=.46+nightBeam(u,1.7+.095*h);
      }
      wash+=.18*nightBeam(h-57.,5.)*(.25+.75*nightBeam(bay,2.5))+.09*nightBeam(h-81.,4.);
      wash*=.42+.58*wall;
      light+=amber*(h<6.2 && z>166.?stepLight:wash);
    }
  }else if(h>1. && h<85. && p.y>139. && (x>205. || p.y>399. || p.y<159.)){
    float u=mod((p.y>399.?p.x:p.y)+9.,18.)-9.;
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
    if(x>65. && x<235. && p.y>257. && p.y<306.){
      float lampX=x<105.5?82.:x<155.5?129.:x<(p.x<0.?202.:188.5)?182.:p.x<0.?222.:195.;
      float dx=x-lampX;
      float dz=p.y-(p.y<281.?272.:290.);
      vec3 toLamp=normalize(vec3(-dx*sign(p.x),6.13-h,-dz));
      float facing=max(dot(n,toLamp),0.);
      spill+=(.18+.75*facing)*nightBeam(dx,6.)*nightBeam(abs(dz)-2.,6.);
    }
    if(abs(x-191.)<15.){
      float dz=min(abs(p.y-228.),abs(p.y-345.));
      spill+=.34*nightBeam(x-193.,6.)*nightBeam(dz-13.,7.);
    }
    light+=amber*spill*(1.-groundMix);
  }
  return light*pigment;
}
`;

const wallot=`
varying vec4 wallotLighting;
vec3 wallotWash(vec3 p,vec3 n,vec3 pigment,float age){
  float x=p.x,z=abs(p.z),h=p.y;
  float west=max(dot(n,normalize(vec3(-.84,-.48,.24))),0.);
  float east=max(dot(n,normalize(vec3(.84,-.48,.24))),0.);
  float side=max(dot(n,normalize(vec3(-.23,-.38,sign(p.z)*.9))),0.);
  // The main flight and the column bases have separate pools of light.
  float entry=1.-smoothstep(16.,19.,z);
  float columns=.24+.76*nightBeam(mod(p.z+6.,6.)-3.,2.3);
  float porch=entry*nightBeam(x+52.,5.5)*nightBeam(h-15.,17.)*columns*west;
  float steps=entry*nightBeam(x+60.,10.)*nightBeam(h-3.3,5.)*
    max(dot(n,normalize(vec3(-.58,.76,.22))),0.);
  float pediment=entry*nightBeam(x+54.,4.)*nightBeam(h-31.,6.)*west;
  // Place the remaining pools on the outward faces of the towers and wings.
  float tower=nightBeam(z-60.,11.)*nightBeam(h-21.,17.)*(nightBeam(x+48.,4.)*west+
    .55*nightBeam(x-46.,4.)*east+.55*nightBeam(z-69.,3.5)*nightBeam(abs(x+1.)-38.,10.)*side);
  float facade=nightBeam(x+45.,4.)*nightBeam(z-34.,12.)*nightBeam(h-13.,14.)*west;
  float end=nightBeam(z-67.,4.)*nightBeam(x+1.,18.)*nightBeam(h-10.,13.)*side;
  float civic=step(1.5,atlasNight);
  vec3 warmth=mix(vec3(1.,.69,.43),vec3(1.,.77,.52),age);
  return pigment*warmth*mix(.50,1.,civic)*(.92*porch+.40*steps+.76*pediment+.64*tower+.28*facade+.22*end);
}
vec3 wallotInterior(float finish,float age){
  float role=wallotLighting.y;
  if(role>2.5)return vec3(.74,.84,1.)*.05;
  if(finish<.5 || finish>1.5)return vec3(0.);
  float threshold=.11*age;
  float lit=smoothstep(.72-threshold,.83-threshold,wallotLighting.x);
  if(role>1.5)return vec3(.75,.88,1.)*(.25*lit);
  if(role>.5)return vec3(.91,.68,.45)*(.12*lit);
  return mix(vec3(1.,.54,.26),vec3(1.,.68,.39),age)*(.40*lit);
}
`;

// Use the centre of each instanced opening, including at the far LOD.
// Group adjacent bays into suites. Small integer residues stay exact on
// both backends, unlike a large sine hash near an occupancy threshold.
const rooms=`
vec3 roomLight(vec2 centre,float level,float reveal,float pane){
  vec2 suite=floor((floor(centre+.5)+vec2(4.,7.)+level*3.)/15.);
  float seed=mod(dot(suite,vec2(17.,43.))+level*31.,113.);
  float occupied=mod(seed*seed+13.*seed+19.,113.)/113.;
  float lit=smoothstep(.69-.19*atlasInterior.y,.88-.13*atlasInterior.y,occupied);
  float power=level==0.?.14+.31*occupied:.62*lit;
  if(pane>1.5){
    float threshold=pane>2.5 && pane<3.5?.87:.72;
    power=smoothstep(threshold-.14*atlasInterior.y,threshold+.1-.11*atlasInterior.y,occupied);
    power*=pane>3.5?.43:pane>2.5?.22:.52;
  }
  vec3 tint=mix(vec3(1.,.55,.26),vec3(.7,.83,1.),atlasInterior.y*step(.93,occupied));
  return tint*power*reveal;
}
`;

const extensionLight=`
varying vec3 chamberPosition,chamberNormal;
vec3 chamberWash(vec3 pigment,float civic){
  vec3 p=chamberPosition,n=normalize(chamberNormal);
  float facade=nightBeam(p.x-${extension.x-extension.w/2},5.);
  float wall=max(dot(n,vec3(-.89,-.45,0.)),0.);
  float tread=max(dot(n,vec3(-.6,.8,0.)),0.);
  float door=nightBeam(p.z-${extension.z.toFixed(1)},9.);
  float portico=.38*door*nightBeam(p.y-11.,10.)*wall;
  float stair=.25*door*nightBeam(p.y-2.,3.6)*tread;
  float vestibule=.24*nightBeam(p.z-${rotundaZ.toFixed(3)},5.6)*nightBeam(p.y-7.,7.)*wall;
  return pigment*mix(vec3(1.,.62,.31),vec3(1.,.77,.53),civic)*mix(.62,1.,civic)*
    facade*(portico+stair+vestibule);
}
`;

const windows=`
  if(windowBay.w>.5){
    float level=max(0.,floor((windowBay.y-9.55)/5.)+1.);
    float reveal=.65+.35*smoothstep(0.,4.,mod(windowBay.y-9.55,5.));
    float taper=1.-smoothstep(750.,1600.,length(vViewPosition));
    interior=roomLight(windowBay.xz,level,reveal,windowBay.w)*taper;
  }
`;

export function applyNight(shader,uniform,kind,pavement,bounds,interior){
  shader.uniforms.atlasInterior=interior;
  const chamber=kind==='chamberExterior'||kind==='chamberWindow';
  if(chamber){
    shader.vertexShader='varying vec3 chamberPosition,chamberNormal;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        chamberPosition=position;
        chamberNormal=normal;
        #include <begin_vertex>
      `);
  }
  if(kind==='wallotLink'){
    shader.vertexShader='varying vec2 linkUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','linkUV=uv;\n#include <begin_vertex>');
    shader.fragmentShader='varying vec2 linkUV;\n'+shader.fragmentShader;
  }
  if(kind==='palace'){
    shader.vertexShader='varying vec3 panelCentre;\n'+shader.vertexShader.replace('#include <begin_vertex>','panelCentre=instanceMatrix[3].xyz;\n#include <begin_vertex>');
    shader.fragmentShader='varying vec3 panelCentre;\n'+shader.fragmentShader;
  }
  if(kind==='bays'){
    shader.vertexShader='attribute float pane; varying vec4 windowBay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      windowBay=vec4(instanceMatrix[3].x,position.y,instanceMatrix[3].z,pane);
      #include <begin_vertex>
    `);
    shader.fragmentShader='varying vec4 windowBay;\n'+shader.fragmentShader;
  }
  if(kind==='parliament'){
    shader.vertexShader='attribute vec4 wallotLight; varying vec4 wallotLighting;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','wallotLighting=wallotLight;\n#include <begin_vertex>');
  }
  shader.uniforms.lampLight=pavement;
  shader.uniforms.lampBounds={value:bounds};
  shader.uniforms.atlasNight=uniform;
  shader.fragmentShader=lighting+rooms+(kind==='parliament'?wallot:'')+(chamber?extensionLight:'')+shader.fragmentShader.replace('#include <aomap_fragment>',`
    if(atlasNight>0.){
      vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 faceN=nonPerturbedNormal*mat3(viewMatrix);
      ${kind==='parliament'||kind==='wallotLink'||chamber?'':`
        reflectedLight.indirectDiffuse+=evening(pos,faceN,diffuseColor.rgb);
      `}
      ${chamber?'totalEmissiveRadiance+=chamberWash(diffuseColor.rgb,atlasInterior.y);':''}
      ${kind==='parliament'?`
        if(wallotLighting.y<.5 && finishData.a<.5){
          vec3 localN=faceN;
          localN.xz=mat2(${Math.cos(WALLOT.angle)},${Math.sin(WALLOT.angle)},${-Math.sin(WALLOT.angle)},${Math.cos(WALLOT.angle)})*faceN.xz;
          reflectedLight.indirectDiffuse+=wallotWash(localStone,localN,diffuseColor.rgb,wallotAge);
        }
      `:''}
      ${kind==='hallGallery' || kind==='galleryLinks' ? `
        reflectedLight.indirectDiffuse+=galleryWash(pos,faceN,diffuseColor.rgb,${kind==='galleryLinks'});
      `:''}
    }
    if(atlasInterior.x>0.){
      vec3 interior=vec3(0.);
      vec3 pos=cameraPosition-vViewPosition*mat3(viewMatrix);
      ${kind==='hallBronze'?`
        vec2 local=mat2(${c},${s},${-s},${c})*(pos.xz-vec2(${AXIS_ORIGIN.x}.0,${AXIS_ORIGIN.z}.0));
        float x=abs(local.x)-185.5,z=abs(local.y-(${HALL_Z}.0));
        if(abs(x)<19. && z<87. && abs(pos.y-38.75)<.08){
          float rim=max(abs(mod(x+4.5,9.)-4.5),abs(mod(z,9.)-4.5));
          interior=mix(vec3(1.35,.65,.22),vec3(1.65,1.13,.56),atlasInterior.y)*(1.-smoothstep(.44,.6,rim));
        }
      `:kind==='bays'?windows:kind==='wallotLink'?`
        // Three pools in the passage, behind the metal transoms.
        vec2 offset=vec2(fract(linkUV.x*3.)-.5,linkUV.y-.5);
        interior=mix(vec3(.092,.052,.024),vec3(.116,.128,.142),atlasInterior.y)*(.28+.72*exp(-dot(offset,offset)*8.));
      `:kind==='chamberWindow'?`
        interior=mix(vec3(.31,.158,.067),vec3(.25,.22,.19),atlasInterior.y);
      `:kind==='palace'?`
        if(finish==1.){
          interior=roomLight(panelCentre.xz,floor(panelCentre.y/5.),1.,1.);
          if(abs(panelCentre.z-282.)<.1 && panelCentre.x> -235.)interior=vec3(.55,.32,.15);
        }`:kind==='hallGlass' ? `
        float band=pos.y>260.?.94:pos.y>85.?.44:.26;
        interior=vec3(1.,.62,.29)*band*(.78+.22*cos((pos.y-98.)*.32));
      ` : kind==='parliament' ? 'interior=wallotInterior(finishData.a,wallotAge);' : ''}
      totalEmissiveRadiance+=interior*atlasInterior.x;
    }
    #include <aomap_fragment>
  `);
}
