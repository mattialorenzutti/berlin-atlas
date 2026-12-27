import * as THREE from 'three';
// Approximate massing in metres around the dome. Local -X faces Platz der Republik.
const stone='#cec4ae', light='#ede4cf', base='#ab9f8b', reveal='#756e62';
const glass='#3e5560', frame='#b7bfba', roof='#989a94', lead='#687579';

export function reichstagBody(add){
  // One local frame for every elevation. Positive depth points out of the wall.
  function elevation(x,z,angle){
    const sin=Math.sin(angle),cos=Math.cos(angle);
    function shape(g,u,y,out,color){
      add(g.rotateY(angle),x+cos*u+sin*out,y,z-sin*u+cos*out,color);
    }
    function box(u,y,out,w,h,d,c=stone){
      shape(new THREE.BoxGeometry(w,h,d),u,y,out,c);
    }
    function windowBay(u,y,w,h,arched=false){
      box(u,y,.09,w+.55,h+.5,.24,reveal);
      box(u,y,.23,w,h,.12,glass);
      box(u,y,.32,.12,h,.09,frame);
      box(u,y+h*.15,.32,w,.13,.09,frame);
      box(u,y-h/2-.23,.32,w+.94,.32,.85,light);
      if(arched){
        shape(new THREE.CircleGeometry(w/2,12,0,Math.PI),u,y+h/2,.31,glass);
        shape(new THREE.TorusGeometry(w/2+.18,.24,4,12,Math.PI),u,y+h/2,.35,light);
      }else box(u,y+h/2+.26,.31,w+.88,.36,.76,light);
    }
    function facade(width,bays){
      const step=width/bays;
      box(0,3.4,.01,width,6.8,.12,base);
      for(const y of [1,6.8,8,19.9,24.8,26]){
        box(0,y,.25,width+.3,y===26?.9:.38,y===26?1.9:1.15,light);
      }
      for(let i=0;i<bays;i++){
        const u=(i+.5)*step-width/2;
        windowBay(u,4.2,step*.44,2.55);
        windowBay(u,12.95,step*.55,7.35,true);
        windowBay(u,22.3,step*.5,2.7);
        for(const sign of [-1,1]){
          const p=u+sign*(step/2-.32);
          box(p,13.8,.38,.53,11,.8);
          box(p,18.9,.51,.68,.66,1,light);
        }
      }
      box(0,27.25,.16,width,1.36,.55,base);
      box(0,28,.2,width+.4,.3,.86,light);
      for(let i=0;i<=bays;i++) box(i*step-width/2,27.37,.35,1.1,1.67,1,light);
    }
    return {box,shape,facade,windowBay};
  }
  const {box}=elevation(0,0,0);
  const west=-Math.PI/2,east=Math.PI/2;
  function wing(x,z,w,d){
    box(x,13.1,z,w,26.2,d);
    box(x,26.6,z,w-.1,.8,d-.1,roof);
  }

  // West elevation traced proportionally from the supplied frontal photograph.
  function cornice(wall,width,y){
    for(const [dy,h,d,col] of [[-.68,.23,.86,base],[-.31,.36,1.36,stone],[0,.22,1.88,light],[.23,.16,2.15,stone]])
      wall.box(0,y+dy,d/2,width+d*.35,h,d,col);
    const count=Math.floor(width/.86);
    for(let i=0;i<count;i++)wall.box((i-(count-1)/2)*.86,y-.65,.96,.39,.58,.58,stone);
  }
  function shaft(wall,u,out,bottom,top,r){
    const h=top-bottom;
    wall.shape(new THREE.CylinderGeometry(r*.86,r,h,12),u,bottom+h/2,out,stone);
    for(const [y,w,d] of [[bottom,2.7,.38],[bottom+.37,2.22,.32],[top-.43,2,.22],[top,2.55,.43],[top+.32,2.93,.18]])
      wall.box(u,y,out,w*r,d,w*r,light);
  }
  function peak(wall,u,y,width,rise,out){
    const tri=new THREE.Shape();
    tri.moveTo(-width/2,0);tri.lineTo(0,rise);tri.lineTo(width/2,0);tri.closePath();
    wall.shape(new THREE.ExtrudeGeometry(tri,{depth:.4,bevelEnabled:false}),u,y,out,base);
    for(const s of [-1,1]){
      const beam=new THREE.BoxGeometry(Math.hypot(width/2,rise)+.15,.21,.73);
      wall.shape(beam.rotateZ(-s*Math.atan2(rise,width/2)),u+s*width/4,y+rise/2,out+.25,light);
    }
    wall.box(u,y,out+.18,width+.22,.26,.79,light);
  }
  function finial(wall,u,y,out,scale=1){
    for(const [dy,r,top,h] of [[.22,.55,.55,.44],[.62,.36,.19,.4],[1.12,.23,.46,.65],[1.6,.5,.22,.36],[1.9,.19,.04,.32]])
      wall.shape(new THREE.CylinderGeometry(top*scale,r*scale,h*scale,8),u,y+dy*scale,out,reveal);
  }
  function westWing(s){
    const wall=elevation(-45,s*34,west);
    wall.box(0,3.55,.01,34,7.1,.12,base);
    for(let i=-2;i<=2;i++){
      const u=i*6.52;
      wall.windowBay(u,3.8,3.32,1.95,true);
      wall.windowBay(u,11.25,3.45,7.15,true);
      wall.windowBay(u,20.85,3.6,5.34);
      peak(wall,u,23.68,5.08,1.13,.51);
      for(const a of [-1,1]){
        wall.box(u+a*1.95,20.8,.41,.29,5.6,.56,light);
        wall.box(u+a*1.95,11.28,.41,.32,7.4,.63,stone);
      }
      finial(wall,u,27.63,.18,1.2);
    }
    for(let i=0;i<6;i++)shaft(wall,(i-2.5)*6.52,.88,7.45,25.25,.61);
    for(const y of [1,6.64,7.1,17.25,25.95])wall.box(0,y,.45,34,.36,1.76,light);
    cornice(wall,34,27.08);
    wall.box(0,27.55,.08,34,.47,.86,lead);
  }
  function towerFront(wall){
    wall.box(0,3.5,.01,18,7,.12,base);
    wall.windowBay(0,3.56,3.41,2.71,true);
    wall.windowBay(0,14.57,4.9,14.5);
    for(let j=0;j<4;j++)wall.box(0,9+j*3.36,.36,4.9,.15,.1,frame);
    for(const s of [-1,1]){
      shaft(wall,s*3.61,1,7.45,25.15,.82);
      wall.box(s*6.88,16.5,.35,2.85,18.1,.86);
      wall.box(s*6.88,25.65,.6,3.34,.79,1.43,light);
      wall.box(s*6.88,7.26,.57,3.4,.9,1.58,light);
      wall.box(s*6.88,31.96,.26,2.4,7.9,.81);
      for(const u of [4.48,7.9])finial(wall,s*u,27.2,1.18,1.73);
    }
    peak(wall,0,22.62,6.44,1.4,.45);
    cornice(wall,18,26.48);
  }

  // Plenary chamber, the two open courts and their surrounding office wings.
  // Lower roof terrace around the Foster dome. The parapets conceal its edges.
  box(-1,12,0,88,24,46);
  box(-1,24.05,0,88,.2,46,roof);
  for(const s of [-1,1])box(-1,25.53,s*22.48,88,3.06,1.04,stone);
  for(const x of [-44.5,42.5])box(x,25.53,0,1,3.06,46,stone);
  for(const s of [-1,1]){
    wing(-36,s*35.5,18,25);
    wing(35,s*35.5,16,25);
    wing(-1,s*56.5,88,17);
    box(0,.25,s*35.5,54,.5,25,base);
    elevation(0,s*23,s>0?0:Math.PI).facade(53,10);
    elevation(0,s*48,s>0?Math.PI:0).facade(53,10);
    elevation(-27,s*35.5,east).facade(24,5);
    elevation(27,s*35.5,west).facade(24,5);
    westWing(s);
    elevation(43,s*34,east).facade(34,7);
    const end=s>0?0:Math.PI;
    elevation(-1,s*65,end).facade(58,11);
    box(-1,14,s*65.5,22,28,4,stone);
    elevation(-1,s*67.5,end).facade(21,4);
    for(const side of [-1,1]){
      const x=side<0?-39:37,z=s*59.7;
      box(x,18,z,18,36,18);
      for(const [y,w,h,c] of [[1,19,2,base],[7,19,.8,light],[26,19.6,1,light],[28,19,.7,base],[36,19.4,.8,light],[37,18.7,1.1,base],[38,19.5,.8,light],[38.6,17,.5,lead]]){
        box(x,y,z,w,h,w,c);
      }
      box(x,38.51,z,16.9,.63,16.9,reveal);
      box(x,38.91,z,16.25,.22,16.25,lead);
      for(const [dx,dz,angle] of [[0,9,0],[0,-9,Math.PI],[9,0,east],[-9,0,west]]){
        const wall=elevation(x+dx,z+dz,angle);
        if(dx===-9 && side<0)towerFront(wall);
        else if(dx*side>0 || dz*s>0)wall.facade(17.8,3);
        for(const u of [-3.5,0,3.5])wall.windowBay(u,31.38,2.26,3.82,true);
        for(const u of [-6.85,6.85])wall.box(u,32.15,.24,3.5,7.1,.61,stone);
        for(const u of [-5.25,-1.75,1.75,5.25]){
          shaft(wall,u,.72,29.12,35.21,.55);
          wall.shape(new THREE.IcosahedronGeometry(.44,1),u,38.84,-.43,reveal);
        }
        cornice(wall,18,36.46);
      }
      add(new THREE.CylinderGeometry(.088,.13,12.3,8),x,44.85,z,frame);
    }
  }

  // East entrance and glazed central bay.
  box(44,14,0,5,28,34);
  const back=elevation(46.5,0,east);
  back.facade(34,7);
  back.box(0,13,.8,17,22,.6,glass);
  for(let i=-4;i<=4;i++)back.box(2*i,13,1.2,.25,22,.4,frame);
  for(let i=0;i<6;i++)back.box(0,3+4*i,1.2,17,.22,.4,frame);

  // Western portico, including the six columns and a continuous flight of 46 steps.
  const front=elevation(-45,0,west);
  const f=front.box;
  f(0,3.55,5,34,7.1,10,base);
  for(let i=0;i<46;i++){
    const h=7.1*(46-i)/46;
    f(0,h/2,10.15+i*.33,32,h,.34,i%2?stone:'#d9d0be');
  }
  for(const s of [-1,1]){
    f(s*16.6,4.15,10,1.5,8.3,4);
    f(s*16.6,2.1,18,1.5,4.2,12);
    f(s*16.6,2.8,24,2.1,5.6,2.1,light);
  }
  for(let i=-2;i<=2;i++){
    const u=i*6;
    f(u,16.2,.09,5.86,18.4,.18,reveal);
    f(u,16.1,.23,5.14,17.9,.12,glass);
    for(let j=-2;j<=2;j++)f(u+j*1.23,16.1,.34,.082,17.9,.1,frame);
    for(const sign of [-1,1]){
      f(u+sign*2.62,16.2,.53,.21,18.15,.62,base);
      f(u+sign*1.24,8.68,.5,2.24,3.15,.18,glass);
      f(u+sign*.16,8.4,.66,.075,1.25,.16,frame);
    }
    for(const y of [7.19,10.28,21.65])f(u,y,.68,5.03,.15,.46,frame);
    for(let j=0;j<8;j++)f(u,7.4+2.42*j,.36,5.17,.084,.12,lead);
  }
  for(const u of [-15,-9,-3,3,9,15]){
    f(u,7.8,7,2.9,1.4,2.9,light);
    for(const y of [7.19,8.32,25.41])f(u,y,7,3.09,.17,3.09,base);
    front.shape(new THREE.CylinderGeometry(.9,1.12,15.6,18),u,16.2,7,light);
    for(const [y,r,h] of [[8.6,1.3,.45],[23.9,1.1,.45],[24.5,1.35,.9]]){
      front.shape(new THREE.CylinderGeometry(r,r,h,16),u,y,7,stone);
    }
    f(u,25.2,7,2.9,.65,2.9,light);
  }
  for(const u of [-15,-9,-3,3,9,15]){
    for(const y of [9,23.5,24.86]){
      front.shape(new THREE.TorusGeometry(y<10 ? 1.15 : y>24 ? 1.32 : .98,.1,5,20).rotateX(Math.PI/2),u,y,7,light);
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      front.shape(new THREE.CylinderGeometry(.16,.08,.84,6),u+1.25*Math.cos(a),24.41,7+1.25*Math.sin(a),light);
    }
  }
  // High attic and paired sculptural pylons framing the pediment.
  f(0,30.4,1.4,30,5.36,4.4,base);
  f(0,32.33,3.68,29,1.72,.21,lead);
  for(let i=-22;i<=22;i++)f(i*.64,32.33,3.82,.075,1.76,.18,frame);
  for(const s of [-1,1]){
    const u=s*14.5;
    f(u,30.1,5.7,4.5,5.22,5.6,stone);
    for(const [y,w,h] of [[29,5,.46],[31.4,4.71,.5],[32.7,4.29,.54],[33.38,3.46,.85],[34,3.72,.34]])
      f(u,y,5.7,w,h,w,light);
    for(const [y,r,t,h] of [[34.45,1.26,.84,.67],[35.76,.84,1.13,2],[37.24,1.15,1.45,.96],[37.96,1.58,1.38,.51]])
      front.shape(new THREE.CylinderGeometry(t,r,h,10),u,y,5.7,reveal);
    finial(front,u,38.2,5.7,1.42);
  }
  f(0,26.9,4,34,2.8,10,stone);
  for(const y of [25.65,28.3])f(0,y,4,35,.58,10.9,light);
  for(const u of [-12.5,12.5]){
    f(u,26.84,9.08,7.4,2.02,.3,base);
    for(let j=-4;j<=4;j++)f(u+j*.79,26.84,9.29,.41,1.87,.16,stone);
  }
  for(let i=-26;i<=26;i++)f(i*.645,28.03,9.26,.32,.31,.53,light);
  const pediment=new THREE.Shape();
  pediment.moveTo(-17.5,0);pediment.lineTo(17.5,0);pediment.lineTo(0,6.5);pediment.closePath();
  front.shape(new THREE.ExtrudeGeometry(pediment,{depth:9,bevelEnabled:false}),0,28.5,0,base);
  for(const s of [-1,1]){
    front.shape(new THREE.BoxGeometry(18.95,.78,10.1).rotateZ(-s*.356),8.75*s,31.85,4.7,light);
    // Low-relief study of the grouped figures, wreath and shield.
    const relief=(x,y,w,h,tilt=0,c=stone)=>{
      const g=new THREE.IcosahedronGeometry(1,1).scale(w,h,.36).rotateZ(s*tilt);
      front.shape(g,s*x,y,9.23,c);
    };
    for(const [x,y,k] of [[2.43,30.3,1],[4.58,29.57,.79],[6.39,29.31,.62],[8.28,29.03,.47]]){
      relief(x,y,.74*k,1.27*k,.38);
      relief(x-.33*k,y+1.36*k,.4*k,.47*k,0,light);
      relief(x+.88*k,y-.69*k,1.36*k,.52*k,.31);
      relief(x+1.68*k,y-.84*k,1.04*k,.32*k,-.24);
      relief(x-.72*k,y+.31*k,.97*k,.23*k,.82,light);
      for(const offset of [-.23,0,.23]){
        const fold=new THREE.IcosahedronGeometry(1,1).scale(.078*k,.69*k,.095).rotateZ(s*.38);
        front.shape(fold,s*(x+offset*k),y,9.55,light);
      }
      relief(x+.66*k,y+.2*k,.26*k,.88*k,.62,light);
    }
    for(let i=0;i<16;i++){
      const a=Math.PI*(i+.5)/16;
      relief(1.48*Math.sin(a),31.03+1.96*Math.cos(a),.15,.33,Math.PI/2-a+(i%2?.37:-.37),light);
    }
    for(let i=0;i<14;i++)f(s*(.88+i*1.15),34.48-i*.43,9.21,.46,.32,.53,light);
  }
  const shield=new THREE.Shape();
  shield.moveTo(-1.03,1.27);shield.lineTo(1.03,1.27);shield.lineTo(.91,-.57);
  shield.lineTo(0,-1.4);shield.lineTo(-.91,-.57);shield.closePath();
  front.shape(new THREE.ExtrudeGeometry(shield,{depth:.48,bevelThickness:.1,bevelSize:.12,bevelSegments:1}),0,30.94,9.01,stone);
  const inset=new THREE.ExtrudeGeometry(shield,{depth:.07,bevelEnabled:false}).scale(.88,.88,1);
  front.shape(inset,0,30.94,9.6,base);
  f(0,26.95,9.05,16.4,1.69,.2,light);
  // Raised metal strokes in a 4 by 6 grid. Read from the western approach.
  const glyphs={
    D:'00063645413000', E:'46060040 0323', M:'0006234640', U:'060110304146',
    T:'0646 2620', S:'460603434000', C:'46060040', H:'0600 0343 4640',
    N:'00064046', V:'062046', O:'0006464000', L:'060040', K:'0600 0346 0340'
  };
  const text='DEM DEUTSCHEN VOLKE';
  for(const [index,letter] of [...text].entries()){
    if(letter===' ')continue;
    for(const path of glyphs[letter].split(' ')){
      for(let j=2;j<path.length;j+=2){
        const x=Number(path[j-2]),y=Number(path[j-1]);
        const dx=Number(path[j])-x,dy=Number(path[j+1])-y;
        const stroke=new THREE.BoxGeometry(.105*Math.hypot(dx,dy)+.047,.084,.075);
        front.shape(stroke.rotateZ(Math.atan2(dy,dx)),(index-9)*.732+(x+dx/2-2)*.105,
          26.95+(y+dy/2-3)*.105,9.19,'#443d35');
      }
    }
  }
}

// Wallot silhouette for the planning model. The framing and the condition
// of the panes after 1933 are interpretive. Heights in metres above grade.
export function wallotRoof(add){
  const metal='#50605c', trim='#829087', pane='#84969a';
  function block(x,y,z,w,h,d,c){
    add(new THREE.BoxGeometry(w,h,d),x,y,z,c);
  }
  function hip(x,z,w,d){
    const g=new THREE.BoxGeometry(w,5,d);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)if(p.getY(i)>0)
      p.setXYZ(i,p.getX(i)*(1-13/w),2.5,p.getZ(i)*(1-13/d));
    g.computeVertexNormals();
    add(g,x,29.5,z,metal);
  }
  for(const s of [-1,1]){
    hip(-1,s*56.5,58,16);
    hip(s*34,0,16,101);
    for(const x of [-39,37]){
      const z=s*59.7;
      block(x,39.3,z,15,1,15,metal);
      block(x,40,z,14,.5,14,trim);
      for(const dx of [-8,8])for(const dz of [-8,8]){
        block(x+dx,41,z+dz,1.45,1,1.45,base);
        add(new THREE.CylinderGeometry(.34,.85,2.4,8),x+dx,42.6,z+dz,stone);
        add(new THREE.SphereGeometry(.44,8,6),x+dx,44,z+dz,light);
      }
    }
  }
  block(0,26.05,0,45,3.9,45,lead);
  block(0,30,0,42,4,42,base);
  block(0,32,0,43,.7,43,light);
  block(0,36,0,39,7.4,39,glass);
  for(const s of [-1,1])for(let j=-6;j<=6;j++){
    const w=j%3===0?1.3:.38;
    block(s*19.6,36,j*3.15,1,7.4,w,stone);
    block(j*3.15,36,s*19.6,w,7.4,1,stone);
  }
  // The continuous lower clerestory carries two horizontal transoms.
  for(const s of [-1,1])for(const y of [34.2,37.1]){
    block(s*19.72,y,0,.46,.19,38.7,trim);
    block(0,y,s*19.72,38.7,.19,.46,trim);
  }
  block(0,39.8,0,42,1.1,42,light);
  block(0,40.6,0,40.5,.6,40.5,metal);
  // Rounded square springing, curving inward beneath the crown.
  const profile=[[40.8,19.8],[45,19.4],[49,18.6],[53,17.2],[56,15.4],
    [58.5,13.2],[60.4,10.4],[61.6,7.6],[62,5.1]];
  function point(angle,[y,r]){
    const x=Math.sin(angle),z=Math.cos(angle),k=r/(x**6+z**6)**(1/6);
    return new THREE.Vector3(x*k,y,z*k);
  }
  const segments=64;
  const shell=new THREE.CylinderGeometry(1,1,1,segments,profile.length-1,true);
  const pos=shell.attributes.position;
  for(let i=0;i<pos.count;i++){
    const v=point(i%(segments+1)*2*Math.PI/segments,profile.at(-1-Math.floor(i/(segments+1))));
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  shell.computeVertexNormals();
  add(shell,0,0,0,pane);
  function bar(points,r,closed=false){
    const line=new THREE.CatmullRomCurve3(points,closed);
    add(new THREE.TubeGeometry(line,points.length,r,6,closed),0,0,0,metal);
  }
  for(let i=0;i<40;i++)bar(profile.map(row=>point(i*Math.PI/20,row)),i%5===0?.48:.14);
  for(const row of profile.slice(1,-1))
    bar(Array.from({length:segments},(_,i)=>point(i*Math.PI/32,row)),.16,true);
  function round(y,h,b,t,c){
    add(new THREE.CylinderGeometry(t,b,h,24),0,y,0,c);
  }
  round(62.3,1.2,6.5,6.5,metal);
  round(64.6,3.4,4.8,4.8,glass);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    add(new THREE.CylinderGeometry(.24,.3,3.5,6),4.9*Math.sin(a),64.6,4.9*Math.cos(a),trim);
  }
  round(66.6,.8,5.7,5.7,metal);
  round(68.5,3,5.3,1.7,trim);
  round(71,2,1.7,.8,metal);
  add(new THREE.SphereGeometry(1,12,8),0,72.5,0,trim);
  round(74,1.6,.2,.08,metal);
}
