import * as THREE from 'three';
import {palaceFront,palaceBays,palaceWindows} from './palace.js';
import {surface} from './street.js';

// Metres in the hall frame. Both the arcades and the palace use the same
// stone courses. The hash is anchored to the masonry, independent of camera.
const vertexShader=`
#ifdef ARCADE
  attribute float finishId;
#endif
varying vec3 bay;
varying vec3 p, n;
varying float finish;
void elevationPosition(){
  vec4 local=instanceMatrix*vec4(position,1.);
  p=local.xyz;
  n=normalize(mat3(instanceMatrix)*normal);
  #ifdef ARCADE
    bay=position;
    finish=finishId;
  #else
    finish=instanceColor.r;
  #endif
}
`;
const fragmentShader=`
varying vec3 bay;
varying vec3 p, n;
varying float finish;
uniform sampler2D grain;
uniform float modern;
float hash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec3 elevationColor(){
  vec3 axis=abs(n);
  vec2 uv=axis.x>axis.z ? p.zy : p.xy;
  if(axis.y>max(axis.x,axis.z))uv=p.xz;
  vec2 course=uv/vec2(1.8,.82);
  course.x+=.5*mod(floor(course.y),2.);
  vec2 id=floor(course);
  float block=hash(id);
  float grainValue=texture2D(grain,uv*.45).r;
  float streak=texture2D(grain,uv*vec2(1.4,.055)).r;
  vec2 edge=min(fract(course),1.-fract(course))*vec2(1.8,.82);
  float dist=min(edge.x,edge.y);
  float joint=1.-smoothstep(.003,.012+min(.045,fwidth(dist)),dist);
  float replaceBlock=step(.958,block);
  float base=1.-smoothstep(.5,3.4,p.y);
  float age=modern*(1.-replaceBlock);
  float runoff=max(0.,.83-streak)*(.38+base);
  vec3 stone=mix(vec3(.71,.614,.475),vec3(.47,.414,.333),age);
  stone*=.79+.18*grainValue+.15*block;
  stone*=1.-age*(runoff+.16*base);
  stone=mix(stone,vec3(.636,.571,.467),modern*replaceBlock);
  // Contrasting stone and granite plinths on the two southern wings.
  float south=step(402.,p.z)*step(p.z,480.)*step(abs(p.x),361.);
  vec3 dressing=mix(vec3(1.055,.99,.92),vec3(.88,.94,1.045),step(0.,p.x));
  stone*=mix(vec3(1.),dressing*mix(1.,.68,base),south);
  stone*=1.-joint*.39;
  float light=.76+.22*n.y-.14*n.x-.09*n.z;
  #ifdef ARCADE
    float depth=bay.z;
    light*=.61+.39*smoothstep(.25,1.25,depth);
    light*=1.-.28*abs(n.x);
    if(bay.y>10. && abs(bay.x)<1.39){
      float row=mod(bay.y-9.55,5.);
      light*=.72+.28*smoothstep(.64,1.32,abs(row-1.3)+.64);
    }
  #endif
  vec3 color=stone*light;
  if(finish>.5 && finish<1.5){
    // Stylised reflected sky and opposing roofs, with a darker lower pane.
    float h=fract((uv.y-.35)/4.72);
    float sky=smoothstep(.32,.47,h+.055*sin(uv.x*1.7));
    vec3 tint=mix(vec3(.12,.157,.17),vec3(.11,.207,.247),modern);
    color=tint*(.35+.7*sky+.2*grainValue)+vec3(.045)*smoothstep(.85,.98,fract(uv.x*.73+h*.32));
  }
  #ifdef ARCADE
    if(finish>.5 && finish<1.5){
      #ifdef SECONDARY
        float reveal=1.16-abs(bay.x);
        float head=bay.y<9. ? 8.25-bay.y : 4.95-mod(bay.y-9.55,5.);
      #else
        float reveal=bay.y<9. ? 2.-abs(bay.x) : 1.16-abs(bay.x);
        float head=bay.y<9. ? 7.4-bay.y : 4.9-mod(bay.y-9.55,5.);
      #endif
      color*=.46+.54*smoothstep(0.,.6,min(reveal,head));
    }
  #endif
  if(finish>1.5 && finish<2.5){
    float oxide=modern*smoothstep(.43,.72,streak);
    vec3 bronze=mix(vec3(.23,.14,.072),vec3(.068,.064,.05),modern);
    color=mix(bronze,vec3(.045,.153,.129),oxide)*(.65+.55*grainValue)*light;
  }
  if(finish>2.5)color=vec3(.47,.62,.61)*light;
  if(finish>3.5){
    float ring=abs(fract((p.y-9.)/1.75+.5)-.5);
    float shade=.72+.27*dot(n,normalize(vec3(.62,.35,-.7)));
    float soot=modern*(.115+runoff+.18*smoothstep(20.,22.5,p.y));
    color=vec3(.92,.838,.701)*shade*(.87+.17*grainValue-soot);
    color*=.78+.22*smoothstep(0.,.014,ring);
  }
  return color;
}`;

export function elevations(group){
  const uniforms={modern:{value:0},grain:{value:surface('stone')}};
  function finishMaterial(defines){
    const base=new THREE.ShaderMaterial({uniforms,defines,
      vertexShader:vertexShader+`void main(){
        elevationPosition();
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader:fragmentShader+`void main(){
        gl_FragColor=vec4(elevationColor(),1.);
        #include <colorspace_fragment>
      }`
    });
    const lit=new THREE.MeshStandardMaterial();
    lit.defines=defines;
    lit.userData.nightKind=defines.ARCADE?'bays':'palace';
    lit.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=vertexShader+shader.vertexShader.replace('#include <begin_vertex>',
        'elevationPosition();\n#include <begin_vertex>');
      shader.fragmentShader=fragmentShader+'\n'+shader.fragmentShader.replace('#include <color_fragment>',
        'diffuseColor.rgb = elevationColor();')
        .replace('#include <roughnessmap_fragment>',`
          float roughnessFactor = finish==1. ? mix(.17,.24,modern) : finish==2. ? mix(.38,.59,modern) : .83;
        `)
        .replace('#include <metalnessmap_fragment>',`
          float metalnessFactor = finish==2. ? mix(.63,.43,modern) : 0.;
        `);
    };
    base.sunlit=lit;
    return base;
  }
  const material=finishMaterial({}),arcade=finishMaterial({ARCADE:1});
  const secondary=finishMaterial({ARCADE:1,SECONDARY:1});
  const panels=[],repairs=[],shafts=[];
  const stone=0,glass=1,metal=2,cap=3;
  function panel(x,y,z,w,h,d,type=stone){
    panels.push([x,y,z,w,h,d,type]);
  }
  // The painted wall remains behind the colonnade. Keep the plinth blind.
  for(const s of [-1,1]){
    const mid=282+s*66;
    for(const v of palaceBays(s))for(const offset of [-1.65,1.65]){
      shafts.push([palaceFront+6,16,v+offset,1.043,14,1.043,4]);
    }
    panel(palaceFront+8.02,3.6,mid,.04,6,108);
    panel(palaceFront+10.02,7,mid,.04,.79,108);
    panel(palaceFront+10.02,24,mid,.04,1.19,108);
    panel(palaceFront+10.02,37.8,mid,.04,1.29,108);
    panel(palaceFront+10.02,20,282+s*10,.04,40,4);
    // The new entrance recesses sit behind the avenue line at |x| = 44.
    // Only dress the solid corner returns, keeping the niches and steps free.
    for(const sign of [-1,1]){
      panel(s*43.97,20,440+sign*30.5,.04,37.8,12.97);
      panel(s*52.96,8.35,440+sign*15,.04,10.2,6.4,glass);
    }
  }
  const x=palaceFront+8.04;
  panel(x,20,282,.06,10.6,15.9,glass);
  for(let i=-2;i<=2;i++){
    for(const offset of [-.78,.78])panel(x+.12,20,282+3*i+offset,.14,10.6,.075,metal);
  }
  for(let i=-2;i<=2;i++)panel(x+.15,20+i*2,282,.17,.105,16,metal);
  // Removable weather caps over the balcony and repaired plinth courses.
  repairs.push([palaceFront+15.5,16.28,282,1.21,.11,19.15,cap]);
  for(const s of [-1,1])repairs.push([palaceFront+9,7.45,282+s*66,2.25,.1,108,metal]);

  function batch(items,geometry=new THREE.BoxGeometry()){
    const mesh=new THREE.InstancedMesh(geometry,material,items.length);
    const m=new THREE.Matrix4();
    items.forEach(([x,y,z,w,h,d,type],i)=>{
      mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));
      mesh.setColorAt(i,new THREE.Color(type,0,0));
    });
    mesh.visible=false;
    group.add(mesh);
    return mesh;
  }
  const walls=batch(panels),restoration=batch(repairs);
  const windows=[];
  palaceWindows((...panel)=>windows.push(panel),true);
  const palaceSashes=batch(windows);
  palaceSashes.name='Palace garden and court glazing';
  palaceSashes.computeBoundingBox();
  const columns=batch(shafts,new THREE.CylinderGeometry(1,1,1,20,1,true));
  // group is in city coordinates, while the camera passed to update is local.
  walls.computeBoundingBox();
  const district=walls.boundingBox;
  return {
    arcade,secondary,
    setYear(year){uniforms.modern.value=Number(year===2026)},
    update(local,enabled){
      walls.visible=enabled && district.distanceToPoint(local)<320;
      columns.visible=walls.visible;
      palaceSashes.visible=enabled && palaceSashes.boundingBox.distanceToPoint(local)<320;
      restoration.visible=walls.visible && uniforms.modern.value===1;
    }
  };
}

// Babylon uses the same finish IDs and masonry courses as the atlas.
export {fragmentShader as elevationFragment,vertexShader as elevationVertex};
