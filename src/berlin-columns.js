import * as THREE from 'three';
import {lamps} from './promenade.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Selux Lif at Bebelplatz, adapted to the 2026 walks. Local metres.
// Keep the fixtures in the gaps between groups of market bays.
export const columns=[];
for(const side of [-1,1]){
  for(const x of [82,129,182,side<0?222:195]){
    columns.push([side*x,272,0],[side*x,290,Math.PI]);
  }
  for(const z of [215,241,332,358])columns.push([side*191,z,side*Math.PI/2]);
}

export function berlinColumns(parent){
  const group=new THREE.Group();
  group.name='Lif · Bebelplatz 2025';
  parent.add(group);
  const metal=[],leds=[],glass=[];
  const radius=.09,finish='#848789',joint='#24282b';
  function add(list,g,color){
    const rgb=new THREE.Color(color);
    const data=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<data.length;i+=3)rgb.toArray(data,i);
    g.setAttribute('color',new THREE.BufferAttribute(data,3));
    g.deleteAttribute('uv');
    list.push(g);
  }
  function drum(start,end,r,color,list=metal){
    add(list,new THREE.CylinderGeometry(r,r,end-start,24).translate(0,(start+end)/2,0),color);
  }
  // Flush rounded recesses, a double optic and a separate single optic.
  function slot(y,w,h,z,color){
    const path=new THREE.Shape(),r=w/2,t=h/2-r;
    path.absarc(0,t,r,0,Math.PI);
    path.absarc(0,-t,r,Math.PI,2*Math.PI);
    path.closePath();
    // Seat the bezel in the round body, including its visible side walls.
    const bezel=mergeVertices(new THREE.ExtrudeGeometry(path,{depth:.03,bevelEnabled:false,curveSegments:6}));
    add(metal,bezel.translate(0,y,z-.03),color);
  }
  drum(0,5.412,radius,finish);
  drum(0,.045,.105,'#505457');
  for(const y of [.87,3.41,4.055,5.18,5.412])drum(y-.004,y+.004,.091,joint);
  slot(.5,.098,.56,.091,'#4a4e51');
  slot(.5,.091,.552,.092,finish);
  slot(3.735,.119,.54,.091,joint);
  slot(4.615,.119,1.03,.091,joint);
  for(const y of [3.735,4.365,4.865]){
    slot(y,.071,.46,.093,'#71777b');
    for(let i=-4;i<=4;i++){
      const v=y+i*.049;
      add(metal,new THREE.CircleGeometry(.023,12).translate(0,v,.094),'#30363c');
      add(leds,new THREE.CircleGeometry(.017,12).translate(0,v,.095),'#d0d8db');
    }
  }
  // 588 mm head with a transparent sleeve, stacked reflectors and cap.
  drum(5.412,5.81,.089,'#d7e9fa',glass);
  drum(5.412,5.81,.032,'#54595f');
  for(let i=0;i<4;i++){
    const y=5.43+i*.094;
    drum(y,y+.043,.061,'#e1e8e7',leds);
    add(metal,new THREE.CylinderGeometry(.08,.046,.044,24).translate(0,y+.065,0),'#bcc0c1');
  }
  drum(5.81,5.994,radius,finish);
  drum(5.994,6,.086,joint);
  drum(6,6.024,.037,'#4a4b4d');

  function repeat(geometry,material,sites=columns){
    const mesh=new THREE.InstancedMesh(geometry,material,sites.length);
    const matrix=new THREE.Matrix4();
    sites.forEach(([x,z,a],i)=>mesh.setMatrixAt(i,matrix.makeRotationY(a).setPosition(x,.52,z)));
    group.add(mesh);
    return mesh;
  }
  const casing=new THREE.MeshBasicMaterial({vertexColors:true});
  casing.sunlit=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.43});
  repeat(mergeGeometries(metal),casing);
  const optics=new THREE.MeshBasicMaterial({vertexColors:true});
  optics.sunlit=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.26,emissive:0xffcb88,emissiveIntensity:0});
  repeat(mergeGeometries(leds),optics).userData.receiveOnly=true;
  repeat(mergeGeometries(glass),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.23,depthWrite:false}));

  // Soft, illustrative reflection on the stone walk, without a shadow map per lamp.
  const pixels=new Uint8Array(64*64*4);
  for(let i=0;i<4096;i++){
    const d=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    pixels.set([255,255,255,Math.round(255*Math.max(0,1-d*d)**3)],4*i);
  }
  const map=new THREE.DataTexture(pixels,64,64);
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const pool=repeat(new THREE.PlaneGeometry(14,9).rotateX(-Math.PI/2).translate(0,.045,4.4),
    new THREE.MeshBasicMaterial({map,color:'#ffcb87',transparent:true,opacity:.22,depthWrite:false,
      blending:THREE.AdditiveBlending}),columns.filter(([,z])=>z===272 || z===290));
  pool.name='Promenade · reflected light';
  pool.visible=false;
  // Small, depth-tested halos. Keep the actual light sources on the meshes.
  const centres=[...columns.map(([x,z])=>[x,6.13,z]),...lamps.map(([x,z])=>[x,7.32,z])];
  const halos=lampHalos(centres);
  group.add(halos);
  return setting=>{
    halos.visible=setting==='night';
    pool.visible=setting==='late';
    optics.sunlit.emissiveIntensity=pool.visible || halos.visible?2.4:0;
  };
}
export function lampHalos(centres){
  const halos=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 disc;
      void main(){
        disc=uv*2.-1.;
        vec4 eye=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        eye.xy+=position.xy*clamp(-eye.z*.06,1.65,4.7);
        eye.z+=.48;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 disc;
      void main(){
        float d=length(disc);
        float a=.64*exp(-d*17.)+.19*exp(-d*4.)*(1.-smoothstep(.6,1.,d));
        gl_FragColor=vec4(1.,.78,.46,a);
      }`
  }),centres.length);
  centres.forEach(([x,y,z],i)=>halos.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,y,z)));
  halos.userData.lampHalo=true;
  return halos;
}
