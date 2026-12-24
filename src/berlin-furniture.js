import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Shared with the benches and contact shadows in street.js.
export const stations=[
  [-34.7,459,false,5],[-34.7,425],
  ...[-72,-120,-168,-207].map(x=>[x,392.95,true]),
  ...[379,354,330,308].map(z=>[-225.7,z])
];
export const bins=stations.map(([x,z,turn])=>turn
  ? [x-1.85,z,0] : [x,z-1.85,-Math.PI/2]);
export const plates=[[-34.5,398,0],[-225.5,390,Math.PI/2],[-225.5,285,Math.PI/2]];
export const frame={width:.89,height:.23,diameter:.076,clearance:2.35};
const steel='#92999d',orange='#ff5a0b';

// Centre lines drawn for this name from the letterforms in AV Benennung, Anlage 3.
function lettering(c){
  c.fillStyle='#fbfbf6';c.fillRect(0,0,810,170);
  c.strokeStyle='#101215';c.lineWidth=15;
  c.translate(38,34);
  const letters=[
    [98,'M82 18 C52 -6 9 8 9 51 S52 111 82 90 V55 H54'],
    [54,'M10 101 V37 M10 56 Q22 31 43 42'],
    [75,'M34 41 A27 29 0 1 1 33.99 41'],
    [68,'M9 128 V34 Q9 4 32 6 C58 6 59 36 39 46 C71 54 61 102 26 94'],
    [70,'M57 89 C35 106 8 96 8 68 C8 31 57 31 57 68 H8'],
    [86,'M10 101 V37 M10 56 Q22 31 43 42'],
    [78,'M11 101 V9 H37 C76 9 76 61 36 61 H11'],
    [34,'M10 101 V0'],
    [76,'M58 101 V38 M58 51 C43 31 8 39 8 69 S43 106 58 88'],
    [47,'M19 14 V101 M0 43 H39'],
    [64,'M3 44 H48 L9 94 H55']
  ];
  c.scale(734/letters.reduce((s,[w])=>s+w,0),1);
  for(const [advance,path] of letters){
    c.stroke(new Path2D(path));
    c.translate(advance,0);
  }
}

function wrap(c,label){
  c.fillStyle=orange;c.fillRect(0,0,1536,600);
  c.fillStyle=c.strokeStyle='white';
  c.textAlign='center';c.font='bold 69px Arial, sans-serif';
  c.fillText(label,768,260,414);
  c.lineWidth=2;c.strokeRect(878,484,60,58);
  c.font='25px Georgia, serif';
  for(const [i,ch] of [...'BSR'].entries())c.fillText(ch,892+i*16,514+i*5);
  c.fillStyle='#342116';c.beginPath();c.arc(768,560,11,0,Math.PI*2);c.fill();
  c.fillStyle=steel;c.fillRect(766,554,4,12);
}

export function streetDetails({solid,print,face,graphics}){
  const title=print(810,170,lettering);
  const {width:w,height:h,diameter,clearance}=frame;
  const ground=.65,mid=ground+clearance+h/2;
  for(const [x,z,a] of plates){
    const put=(g,u,y,v,color)=>solid(g.translate(u,y,v),x,0,z,color,a);
    const poleHeight=clearance+h+.045;
    put(new THREE.CylinderGeometry(diameter/2,diameter/2,poleHeight,16),0,ground+poleHeight/2,0,steel);
    put(new THREE.SphereGeometry(.04,16,8),0,ground+poleHeight,0,steel);
    const offset=.09+w/2;
    for(const side of [-1,1]){
      const y=mid+side*.075;
      put(new THREE.CylinderGeometry(.045,.045,.043,16),0,y,0,'#72797e');
      put(new THREE.BoxGeometry(.08,.034,.036),.066,y,0,steel);
      put(new THREE.CylinderGeometry(.009,.009,.044,8).rotateX(Math.PI/2),.068,y,0,'#545c63');
    }
    put(mergeVertices(new RoundedBoxGeometry(w,h,.03,3,.015)),offset,mid,0,'#464b4d');
    for(const angle of [a,a+Math.PI])
      face(title,x+offset*Math.cos(a),mid,z-offset*Math.sin(a),.81,.17,angle,.016);
  }

  const labels=['Benutz mich!','Ich steh auf Input','DiversCity Berlin'].map(s=>print(1536,600,c=>wrap(c,s)));
  const radius=.195,bodyHeight=.46,base=ground+.43,top=base+bodyHeight;
  const tilt=.76,cut=.57,rim=radius*Math.sin(cut),depth=radius*Math.cos(cut);
  const sleeve=new THREE.CylinderGeometry(radius+.001,radius+.001,bodyHeight,48,1,true,-Math.PI);
  for(const [i,[x,z,a]] of bins.entries()){
    const put=(g,y,color)=>solid(g,x,y,z,color,a);
    put(new THREE.CylinderGeometry(.029,.029,.47,12).translate(0,0,-.058),ground+.235,'#525c61');
    put(new THREE.CylinderGeometry(radius,radius,bodyHeight,48),base+bodyHeight/2,orange);
    put(new THREE.TorusGeometry(radius,.009,8,48).rotateX(Math.PI/2),base,orange);
    // Tilt the polar opening toward the pavement. The lower half sits inside the barrel.
    put(new THREE.SphereGeometry(radius,48,24,0,2*Math.PI,cut,Math.PI-cut).rotateX(tilt),top,orange);
    const mouth=(g,d,color)=>put(g.translate(0,0,d).rotateX(tilt-Math.PI/2),top,color);
    mouth(new THREE.TorusGeometry(rim,.006,8,48),depth,orange);
    mouth(new THREE.CircleGeometry(rim,48),depth-.009,'#160f10');
    mouth(new THREE.RingGeometry(rim-.008,rim,48),depth-.001,'#943005');
    mouth(new THREE.CircleGeometry(rim-.005,48,Math.PI,Math.PI).scale(1,.47,1).translate(0,-.026,0),depth,orange);
    mouth(new THREE.CircleGeometry(.071,32,Math.PI,Math.PI).scale(1,.35,1).translate(0,-.036,0),depth+.001,'#514441');
    const material=labels[i%labels.length];
    if(material){
      const skin=new THREE.Mesh(sleeve,material);
      skin.position.set(x,base+bodyHeight/2,z);skin.rotation.y=a;
      graphics.add(skin);
    }
  }
}
