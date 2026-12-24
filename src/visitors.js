import * as THREE from 'three';

// Local +Z is forward. Heights are relative to the pavement, in metres.
const coats=['#344b58','#ac563d','#bf9554','#597362','#647689','#e1d5be','#7e4049','#385e6c','#4c4853','#a08a70','#384358','#407e78'];
const pants=['#233046','#4e606d','#39373a','#a19278','#36404c','#373e34'];
const complexions=['#dfac86','#a66a4a','#764537','#c78a63','#f0c39e','#965838'];
const haircuts=['#302624','#50362a','#ad7445','#292425','#d3b17c','#797472','#452d23'];

function figure(person,id,close){
  let seed=Math.imul(id+71,2654435761)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const seated=person.pose==='sit',walking=person.pose==='walk',phone=person.pose==='phone';
  const height=seated?1:.89+random()*.21;
  const broad=.86+.28*random(),slim=random()<.44;
  const coat=pick(coats),trousers=pick(pants),skin=pick(complexions),hair=pick(haircuts);
  const shoes=pick(['#282527','#ded6c9','#533b2f']),accent=pick(coats);
  const style=id%7,bag=!seated && id%4===1,scarf=id%5===2;
  const stride=walking?(random()>.5?1:-1)*(.14+random()*.14):.035;
  const hip=seated?.58:.94,lean=seated?.085:walking?.032:0;
  const yaw=seated?(id%2?.34:-.32):(random()-.5)*.51,side=Math.sin(yaw),front=Math.cos(yaw);
  const pos=[],colors=[],indices=[],tint=new THREE.Color();
  const cos=Math.cos(person.angle),sin=Math.sin(person.angle);
  const N=close?8:4;
  // Elliptic sections follow the limb axis. Duplicate neither the seam nor the caps.
  function loft(color,rows,n=N,head=false){
    tint.set(color);
    const start=pos.length/3;
    for(const [x,y,z,w,d,tilt=0] of rows){
      const ct=Math.cos(tilt),st=Math.sin(tilt);
      for(let i=0;i<n;i++){
        const t=i*2*Math.PI/n,r=d*Math.cos(t);
        let u=x+w*Math.sin(t),v=y-r*st,q=z+r*ct;
        if(head){
          const a=u*front+q*side;
          q=lean+.022+q*front-u*side;
          u=a;
          v+=hip+.685;
        }
        u*=broad;
        pos.push(person.x+u*cos+q*sin,person.base+v*height,person.z+q*cos-u*sin);
        const k=.85+.15*Math.cos(t-.65);
        colors.push(Math.round(255*k*tint.r),Math.round(255*k*tint.g),Math.round(255*k*tint.b));
      }
    }
    const last=start+(rows.length-1)*n;
    for(let i=start;i<last;i++){
      const j=(i-start)%n===n-1?i-n+1:i+1;
      indices.push(i,j,i+n,j,j+n,i+n);
    }
    for(let i=1;i<n-1;i++)indices.push(start,start+i+1,start+i,last,last+i,last+i+1);
  }
  function oval(color,x,y,z,w,h,d,head=false,n=6){
    loft(color,[[x,y-h,z,w*.42,d*.42],[x,y,z,w,d],[x,y+h,z,w*.47,d*.47]],n,head);
  }
  for(const sign of [-1,1]){
    const step=sign*stride,x=.092*sign;
    const foot=seated?.55+sign*(id%2?.06:-.045):step;
    const knee=seated?.416:step*.55+.046;
    const leg=[[x,.085,foot,.052,.063],[x,.45,knee,.069,.075,seated?-.59:0],[sign*.078,hip+.025,0,.087,.091,seated?-1.36:0]];
    if(close){
      leg.splice(1,0,[x,.286,foot*.47+knee*.53,.064,.068]);
      leg.splice(3,0,[x,seated?.548:.66,seated?.34:knee*.65,.084,.085,seated?-1.37:0]);
      leg.splice(1,0,[x,.127,foot,.06,.069]);
    }
    loft(trousers,leg);
    if(close)loft('#beb9ae',[[x,.001,foot+.052,.062,.131],[x,.025,foot+.052,.065,.134]]);
    loft(shoes,[[x,close?.025:0,foot+.052,.064,.133],[x,.073,foot+.047,.061,.124],[x,.128,foot,.049,.06]],close?8:4);
  }
  const hem=seated?-.046:id%4===0?-.197:-.083;
  loft(coat,[[0,hip+hem,0,.214,.15],[0,hip+.032,0,.198,.14],[0,hip+.18,lean*.25,slim?.148:.18,.114],
    [0,hip+.415,lean,.197,.133],[0,hip+.49,lean,.185,.104],[0,hip+.527,lean,.076,.083]],close?10:6);
  loft(skin,[[0,hip+.48,lean,.068,.065],[0,hip+.645,lean+.026,.055,.06]],6);
  for(const sign of [-1,1]){
    const bent=phone&&sign===1;
    const gesture=person.pose==='talk'&&sign===-1;
    const rest=seated && id%2===0;
    const elbow=seated?.126:gesture?.042:-sign*stride*.35;
    const hand=seated?.332:bent?.323:gesture?.286:-sign*stride*.82+.066;
    const wrist=hip+(seated?.09:bent?.356:gesture?.24:-.07);
    const hx=sign*(rest?.051:seated?.122:bent?.136:gesture?.189:.222);
    loft(coat,[[hx,wrist,hand,.048,.049,bent?-1.94:gesture?-1.78:seated?-1.08:0],
      [sign*.228,hip+.18,elbow,.062,.067,bent||gesture?-.86:seated?-.5:0],
      [sign*.18,hip+.435,lean,.077,.084],[sign*.168,hip+.474,lean,.052,.058]],close?7:4);
    if(close){
      const raised=bent||seated||gesture;
      const tilt=raised?-1.55:0,dy=raised?0:-.061,dz=raised?.06:0;
      loft(skin,[[hx,wrist+dy*2,hand+dz*2,.029,.019,tilt],
        [hx,wrist+dy,hand+dz,.044,.031,tilt],[hx,wrist,hand,.032,.028,tilt]],6);
      oval(skin,hx-sign*.035,wrist+dy*.74,hand+dz+.012,.014,.025,.021);
    }else oval(skin,hx,wrist-.035,hand,.039,.071,.045,false,4);
    if(close&&bent)loft('#20262b',[[hx,wrist-.02,hand+.066,.049,.016],[hx,wrist+.124,hand+.112,.048,.015]],4);
    if(close&&bag)loft('#393435',[[sign*.145,hip+.15,lean+.075,.022,.018],[sign*.138,hip+.41,lean+.105,.026,.026],[sign*.124,hip+.512,lean,.033,.125]],5);
  }
  if(bag){
    loft('#795039',[[0,hip+.042,-.184,.146,.078],[0,hip+.31,-.179,.16,.096],[0,hip+.45,-.144,.112,.066]],N);
    if(close)loft('#52382a',[[0,hip+.083,-.248,.111,.027],[0,hip+.21,-.25,.119,.037]],6);
  }
  if(scarf)oval(accent,0,hip+.522,lean,.122,.055,.129);
  if(close){
    loft('#373534',[[0,hip+hem,.15,.006,.005],[0,hip+.032,.14,.006,.005],[0,hip+.18,lean*.25+.115,.006,.005],[0,hip+.415,lean+.133,.006,.005],[0,hip+.489,lean+.105,.006,.005]],4);
    if(scarf)loft(accent,[[-.058,hip+.245,lean+.122,.041,.02],[-.052,hip+.49,lean+.118,.05,.025]],5);
  }
  // Chin, cheeks, temples, crown and a separately turned hairline.
  loft(skin,[[0,-.103,.031,.047,.056],[0,-.042,.008,.082,.095],[0,.052,0,.089,.104],[0,.112,0,.055,.07]],N,true);
  loft(hair,[[0,-.063,-.054,.072,.06],[0,.043,-.032,.098,.096],[0,.105,-.006,.093,.112],[0,.141,0,.051,.062]],N,true);
  if(style===1||style===5)oval(hair,0,-.058,-.087,.106,style===1?.202:.094,.075,true);
  if(style===2)oval(hair,0,.119,-.112,.069,.069,.07,true);
  if(style===3||style===6){
    oval(accent,0,.105,0,.109,.076,.127,true,N);
    if(style===3)oval(accent,0,.068,.092,.099,.013,.104,true);
  }
  if(close){
    for(const sign of [-1,1]){
      oval(skin,sign*.085,-.013,-.008,.016,.034,.024,true);
      oval(hair,sign*.036,.028,.089,.024,.005,.009,true);
      oval('#342727',sign*.035,.006,.094,.012,.006,.005,true);
      if(style===4)oval('#262933',sign*.04,.003,.098,.041,.025,.015,true);
    }
    oval(skin,0,-.018,.101,.015,.033,.024,true);
    oval('#794540',0,-.06,.094,.022,.004,.004,true);
    if(style===0)oval(hair,0,-.08,.036,.073,.037,.061,true);
    if(style===4)oval('#262933',0,.007,.105,.024,.005,.005,true);
  }
  return {pos,colors,indices};
}

// A shared draw and a compact index list. Only swap indices when someone
// crosses a detail threshold. Shadow baking always uses the simpler silhouette.
export function visitors(parent,people,compact){
  const positions=[],colors=[],triangles=[],ranges=[],casters=[];
  for(const [id,person] of people.entries()){
    const bounds=new THREE.Box3();
    function append(close){
      const {pos,colors:rgb,indices}=figure(person,id,close);
      const start=triangles.length,base=positions.length/3;
      positions.push(...pos);
      colors.push(...rgb);
      for(const i of indices)triangles.push(base+i);
      if(!close)bounds.setFromArray(pos);
      return {start,end:triangles.length};
    }
    const far=append(false);
    casters.push({...far,bounds});
    ranges.push({person,far,near:append(true),level:-1});
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Uint8BufferAttribute(colors,3,true));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal;
  geometry.setAttribute('normal',new THREE.Int8BufferAttribute(
    Int8Array.from(normals.array,v=>Math.round(127*v)),3,true));
  const all=geometry.index;
  const near=compact?23:38,far=compact?290:500;
  // Any two detailed figures are at most two near radii apart. Bound the
  // upload buffer by the densest neighbourhood, including all far silhouettes.
  let extra=0;
  for(const {person} of ranges){
    let nearby=0;
    for(const r of ranges){
      if((person.x-r.person.x)**2+(person.z-r.person.z)**2<=4*near*near)
        nearby+=r.near.end-r.near.start-(r.far.end-r.far.start);
    }
    extra=Math.max(extra,nearby);
  }
  const capacity=extra+ranges.reduce((sum,r)=>sum+r.far.end-r.far.start,0);
  const active=new THREE.BufferAttribute(new Uint32Array(capacity),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(active);
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Großer Platz · visitors';
  mesh.userData.lampCaster=casters;
  mesh.userData.lampIndex=all;
  parent.add(mesh);
  function update(camera){
    let changed=false;
    for(const item of ranges){
      const {x,z,base}=item.person;
      const d2=(x-camera.x)**2+(z-camera.z)**2+(base+1-camera.y)**2;
      const level=d2>far*far?0:d2<near*near?2:1;
      if(item.level!==level){item.level=level;changed=true}
    }
    if(!changed)return;
    let count=0;
    for(const {level,near,far} of ranges){
      if(!level)continue;
      const {start,end}=level===2?near:far;
      active.array.set(all.array.subarray(start,end),count);
      count+=end-start;
    }
    geometry.setDrawRange(0,count);
    active.clearUpdateRanges();
    if(count)active.addUpdateRange(0,count);
    active.needsUpdate=true;
    mesh.visible=count>0;
  }
  update({x:0,y:1,z:281});
  return update;
}
