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
      box(0,3.4,.06,width,6.8,.3,base);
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

  // Plenary chamber, the two open courts and their surrounding office wings.
  wing(-1,0,88,46);
  box(0,27.55,0,45,1.1,45,lead);
  for(const s of [-1,1]){
    wing(-36,s*35.5,18,25);
    wing(35,s*35.5,16,25);
    wing(-1,s*56.5,88,17);
    box(0,.25,s*35.5,54,.5,25,base);
    elevation(0,s*23,s>0?0:Math.PI).facade(53,10);
    elevation(0,s*48,s>0?Math.PI:0).facade(53,10);
    elevation(-27,s*35.5,east).facade(24,5);
    elevation(27,s*35.5,west).facade(24,5);
    elevation(-45,s*34,west).facade(34,7);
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
      for(const [dx,dz,angle] of [[0,9,0],[0,-9,Math.PI],[9,0,east],[-9,0,west]]){
        const wall=elevation(x+dx,z+dz,angle);
        if(dx*side>0 || dz*s>0)wall.facade(17.8,3);
        for(const u of [-5.4,0,5.4])wall.windowBay(u,31.7,3.4,4.9);
        for(const u of [-8,8])wall.box(u,32,.25,1,8.3,1.1,light);
      }
      for(const dx of [-8,8])for(const dz of [-8,8]){
        box(x+dx,39,z+dz,1.8,2.4,1.8,stone);
        box(x+dx,40.35,z+dz,2.1,.4,2.1,light);
      }
      add(new THREE.CylinderGeometry(.08,.13,9,6),x,43,z,frame);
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
  for(let i=-2;i<=2;i++)front.windowBay(i*6,13.7,4.4,12.5,true);
  for(const u of [-15,-9,-3,3,9,15]){
    f(u,7.8,7,2.9,1.4,2.9,light);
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
  for(let i=-2;i<=2;i++){
    const u=i*6;
    for(const y of [8.4,11.6,16.4])f(u,y,.46,4.42,.18,.18,frame);
    for(const s of [-1,1])f(u+s*1.1,13.68,.46,.11,12.35,.18,frame);
    for(let j=1;j<6;j++){
      const a=j*Math.PI/6;
      front.shape(new THREE.BoxGeometry(2.18,.095,.12).rotateZ(a),u+1.1*Math.cos(a),19.95+1.1*Math.sin(a),.48,frame);
    }
  }
  f(0,26.9,4,34,2.8,10,stone);
  for(const y of [25.65,28.3])f(0,y,4,35,.58,10.9,light);
  for(let i=-26;i<=26;i++)f(i*.645,28.03,9.26,.32,.31,.53,light);
  const pediment=new THREE.Shape();
  pediment.moveTo(-17.5,0);pediment.lineTo(17.5,0);pediment.lineTo(0,6.5);pediment.closePath();
  front.shape(new THREE.ExtrudeGeometry(pediment,{depth:9,bevelEnabled:false}),0,28.5,0,base);
  for(const s of [-1,1]){
    front.shape(new THREE.BoxGeometry(18.95,.78,10.1).rotateZ(-s*.356),8.75*s,31.85,4.7,light);
    for(let i=1;i<7;i++) f(s*i*2.1,29.2,9.1,1.55,1.1,.54,stone);
  }
  front.shape(new THREE.CircleGeometry(1.75,20),0,30.95,9.14,light);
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
        const stroke=new THREE.BoxGeometry(.2*Math.hypot(dx,dy)+.1,.16,.09);
        front.shape(stroke.rotateZ(Math.atan2(dy,dx)),(index-9)*1.35+(x+dx/2-2)*.2,
          26.95+(y+dy/2-3)*.2,9.06,'#443d35');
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
  block(0,30,0,42,4,42,base);
  block(0,32,0,43,.7,43,light);
  block(0,36,0,39,7.4,39,glass);
  for(const s of [-1,1])for(let j=-6;j<=6;j++){
    const w=j%3===0?1.3:.38;
    block(s*19.6,36,j*3.15,1,7.4,w,stone);
    block(j*3.15,36,s*19.6,w,7.4,1,stone);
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
