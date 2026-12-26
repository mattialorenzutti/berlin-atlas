import * as THREE from 'three';

// Local figure frame: Y up and +Z towards the street. Geometry in metres.
// The sources name lions and figures, but do not establish their poses.
const bronze=0x6f5841,shade=0x41352a,edge=0x876d50;
const up=new THREE.Vector3(0,1,0);

export function workshop(){
  const pieces=[];
  function put(g,tint=bronze){
    pieces.push({g,tint});
  }
  function oval(x,y,z,w,h,d,tilt=0,tint=bronze){
    put(new THREE.SphereGeometry(1,9,6).scale(w,h,d).rotateZ(tilt).translate(x,y,z),tint);
  }
  function stroke(knots,r,tint=bronze){
    const curve=new THREE.CatmullRomCurve3(knots.map(p=>new THREE.Vector3(...p)));
    put(new THREE.TubeGeometry(curve,knots.length*2,r,5),tint);
  }
  function limb(a,b,r0,r1,tint=bronze){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const dir=end.clone().sub(start);
    const g=new THREE.CylinderGeometry(r1,r0,dir.length(),9);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()));
    const p=start.lerp(end,.5);
    put(g.translate(p.x,p.y,p.z),tint);
  }
  // Vary the centre, section and folds at each height. This keeps the hips,
  // chest, jaw and the drapery in a single surface per piece.
  function loft(rows,count=16,carve=()=>1,tint=bronze){
    const vertices=[],uv=[],indices=[];
    rows.forEach(([y,x,z,w,d],j)=>{
      for(let i=0;i<count;i++){
        const angle=i*2*Math.PI/count,k=carve(angle,j);
        vertices.push(x+w*k*Math.sin(angle),y,z+d*k*Math.cos(angle));
        uv.push(i/count,j/(rows.length-1));
        const l=i+j*count,r=(i+1)%count+j*count;
        if(j>0)indices.push(l-count,r-count,r,l-count,r,l);
      }
    });
    const last=(rows.length-1)*count;
    for(let i=1;i<count-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    put(g,tint);
  }
  return {pieces,oval,stroke,limb,loft};
}

function figure(s){
  const {pieces,oval,stroke,limb,loft}=workshop();
  // Weight over the inner leg, opposite knee bent. Both soles bear
  // on a common bronze plate rather than touching the stone at one point.
  oval(0,.105,0,1.8,.12,1.25,0,shade);
  for(const k of [-1,1]){
    const loose=k===s;
    const x=k*(loose?1.05:.53),z=loose?-.39:.24;
    const knee=k*(loose?.91:.43),front=loose?.52:.23;
    oval(x,.25,z+.28,.29,.17,.62,0,shade);
    oval(x,.39,z+.22,.26,.21,.51);
    loft([[.36,x,z,.18,.2],[.65,x,z,.17,.18],
      [1.14,x*.65+knee*.35,z*.55+front*.45-.14,.27,.29],
      [1.54,x*.36+knee*.64,z*.29+front*.71-.1,.32,.34],
      [1.96,knee,front,.25,.25],[2.16,knee,front,.29,.31],
      [2.48,knee*.8,front*.78,.36,.4],[3.63,k*.39,.04,.46,.55]],12);
    oval(knee,2.05,front+.15,.21,.26,.18);
    for(const y of [.54,.76])oval(x,y,z,.2,.068,.23,0,edge);
  }
  // Heavy cloak falls behind the raised shoulder with uneven pleats.
  loft([[.4,-s*.59,-.58,.88,.37],[1.42,-s*.55,-.76,.85,.33],
    [3.35,-s*.32,-.56,1,.45],[4.8,0,-.51,1.05,.4],
    [5.8,0,-.24,1.14,.48],[6.18,-s*.48,0,.68,.36]],36,
    (a,j)=>1+.096*Math.cos(9*a+j*.26)+.04*Math.sin(5*a-j*.4),shade);
  loft([[2.52,.08*s,.17,1.22,.89],[2.68,.08*s,.14,1.19,.88],
    [3.43,0,.05,.9,.69],[4.12,-s*.13,.04,.72,.53],[4.44,-s*.11,0,.63,.48],
    [5.13,0,0,.83,.58],[5.66,0,.02,1.04,.64],[5.89,0,0,1.04,.51],
    [6.16,0,0,.44,.38]],40,(a,j)=>1+(j<4?.082:.022)*Math.cos(a*10+.41*j));
  oval(-s*.13,4.26,0,.76,.14,.56,0,shade);
  oval(0,4.26,.56,.18,.16,.07,0,edge);
  for(let i=0;i<3;i++){
    stroke([[-s*(.98-.16*i),5.92+.075*i,.28],[-s*.56,5.57+.12*i,.58],
      [s*.12,5.03+.14*i,.62],[s*.66,4.73+.16*i,.26]],.09,i===2?edge:bronze);
  }
  // One hand holds the mantle over the breast. The other rests on the hip.
  for(const k of [-1,1]){
    const shoulder=[k*.96,5.69,0],elbow=[k*1.39,k===s?4.72:4.42,.32];
    const wrist=k===s?[s*.33,5.12,.84]:[-s*.85,3.98,.56];
    oval(...shoulder,.4,.39,.42);
    limb(shoulder,elbow,.35,.24);
    oval(...elbow,.24,.25,.24);
    limb(elbow,wrist,.22,.14);
    oval(...wrist,.23,.27,.17,k*.45);
    for(let j=0;j<3;j++)oval(wrist[0]-k*.1,wrist[1]+j*.085-.07,wrist[2]+.12,.19,.049,.064,.25*k,edge);
  }
  head(s,{limb,loft,oval});
  return pieces;
}

// Neck, face and hair of the niche figures. The original figure's neck
// starts at 6 m. The public helper moves this joint to the local origin.
function head(s,{limb,loft,oval}){
  limb([0,6,0],[s*.05,6.63,.12],.34,.28);
  loft([[6.3,.08*s,.32,.17,.19],[6.42,.07*s,.21,.32,.34],
    [6.76,0,.12,.42,.48],[7.09,0,.05,.45,.48],[7.33,0,0,.34,.33],
    [7.41,0,0,.12,.15]]);
  oval(0,7.12,-.046,.49,.39,.54,0,shade);
  for(const k of [-1,1]){
    oval(k*.416,6.76,.065,.083,.15,.102);
    oval(k*.19,6.92,.546,.21,.059,.062,.09*k,edge);
    oval(k*.18,6.832,.536,.122,.043,.042,0,shade);
    for(let j=0;j<3;j++)oval(k*(.23+.093*j),7.2-.099*j,.38-.1*j,.13,.18,.127,-k*.46,shade);
  }
  limb([0,6.65,.624],[0,6.94,.542],.089,.041,edge);
  oval(0,6.52,.544,.13,.032,.047,0,shade);
}

export function bronzeHead(hand,emit){
  const model=workshop();
  head(hand,model);
  shadeBronze(model.pieces,(geometry,color)=>emit(geometry.translate(0,-6,0),color));
}

function lion(s){
  const {pieces,oval,stroke,limb,loft}=workshop();
  // A seated lion faces across the avenue. The tail runs along the flank
  // and returns over the front of the plinth beside the forepaw.
  oval(0,.16,0,2.07,.19,2.77,0,shade);
  loft([[.17,0,-.79,1.04,1.1],[.76,0,-.73,1.31,1.63],
    [1.67,0,-.53,1.27,1.56],[2.79,0,.12,1.08,1.27],
    [3.54,0,.24,.98,.87],[4.23,0,.4,.78,.76]],20);
  stroke([[0,.85,-2.02],[s*1.55,.47,-2.03],[s*1.99,.41,-.86],
    [s*1.84,.38,.62],[s*1.51,.44,1.42]],.15,shade);
  oval(s*1.49,.43,1.42,.25,.2,.41,0,shade);
  for(const k of [-1,1]){
    oval(k*1.05,1.3,-.77,.78,1.17,1.22,k*.15);
    oval(k*1.31,.56,-.57,.46,.39,1.19);
    oval(k*.79,2.67,.72,.65,1.04,.8,k*.09);
    loft([[.45,k*.84,1.69,.36,.46],[.96,k*.85,1.38,.33,.39],
      [1.76,k*.86,1.13,.34,.45],[2.61,k*.8,.9,.46,.57],
      [3.03,k*.76,.81,.5,.55]],12);
    oval(k*.84,.53,1.8,.54,.33,.68);
    for(let i=-1;i<=1;i++)oval(k*.84+i*.29,.436,2.24,.18,.22,.29,0,edge);
  }
  loft([[2.05,0,1.22,.26,.23],[2.97,0,.74,1.07,1.16],
    [3.8,0,.39,1.42,1.47],[4.61,0,.35,1.47,1.41],
    [5.24,0,.33,1.22,1.1],[5.69,0,.4,.73,.59],[5.8,0,.4,.21,.18]],
    48,(a,j)=>1+.071*Math.cos(a*12+j*.8)+.05*Math.sin(a*6-.45*j),shade);
  for(const k of [-1,1]){
    for(let i=0;i<4;i++){
      const p=.36+.22*i;
      stroke([[k*p,5.24-.2*i,1.37-.13*i],[k*(p+.2),4.3,1.56-.119*i],
        [k*(p+.04),3.76,1.72-.136*i],[k*(p-.28),2.66+.23*i,1.68-.19*i]],.154);
    }
    oval(k*.97,5.3,.51,.35,.39,.26,k*.22);
    oval(k*.962,5.34,.674,.213,.235,.14,0,shade);
  }
  loft([[3.58,0,1.46,.45,.38],[4.12,0,1.34,.81,.67],[4.61,0,1.18,1.04,.72],
    [5.11,0,1,.97,.86],[5.54,0,.77,.56,.55],[5.66,0,.71,.27,.3]],20);
  oval(0,3.86,1.91,.57,.36,.55);
  oval(0,4.04,2.14,.62,.097,.41,0,shade);
  for(const k of [-1,1]){
    oval(k*.28,4.27,2.068,.43,.325,.51,0,edge);
    for(let i=0;i<3;i++){
      oval(k*(.25+i*.14),4.27-.052*i,2.58-.055*i,.043,.043,.031,0,shade);
    }
    oval(k*.45,4.89,1.82,.48,.17,.22,k*.2);
    oval(k*.49,4.737,1.816,.213,.085,.135,k*.14,shade);
    oval(k*.45,4.75,1.932,.089,.056,.035,0,edge);
  }
  oval(0,4.61,1.99,.333,.45,.334);
  oval(0,4.44,2.45,.357,.186,.2,0,shade);
  stroke([[0,4.42,2.636],[0,4.26,2.612],[0,4.13,2.543]],.036,shade);
  return pieces;
}

// The atlas can show bronze without lights. Preserve the sculpted folds in
// that mode by sorting triangles into a small number of tonal groups. They
// are merged again by the existing panel exporter, without extra draw calls.
export function pylonStatue(kind,hand,emit){
  shadeBronze(kind==='lion'?lion(hand):figure(hand),emit);
}

export function shadeBronze(pieces,emit){
  const groups=new Map();
  for(const {g,tint} of pieces){
    const {position,normal,uv}=g.attributes;
    const count=g.index?.count??position.count;
    const indices=[0,0,0],base=new THREE.Color(tint),value=new THREE.Color();
    for(let i=0;i<count;i+=3){
      let light=0;
      for(let k=0;k<3;k++){
        const j=indices[k]=g.index?g.index.getX(i+k):i+k;
        light+=(.64*normal.getY(j)+.36*normal.getZ(j)-.3*normal.getX(j))/3;
      }
      const tone=Math.round((.88+light*.56)*6)/6;
      const color=value.copy(base).multiplyScalar(tone).getHex();
      if(!groups.has(color))groups.set(color,{p:[],n:[],t:[]});
      const {p,n,t}=groups.get(color);
      for(const j of indices){
        p.push(position.getX(j),position.getY(j),position.getZ(j));
        n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
        t.push(uv.getX(j),uv.getY(j));
      }
    }
  }
  for(const [color,{p,n,t}] of groups){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));
    emit(g,color);
  }
}
