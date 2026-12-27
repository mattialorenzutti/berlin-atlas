import {plazaFlow} from './plaza-flow.js';
import {walkingPose,gaitVertices,moveFigure} from './pedestrian-motion.js';
import * as THREE from 'three';

// Local +Z is forward. Heights are relative to the pavement, in metres.
const coats=['#344b58','#ac563d','#bf9554','#597362','#647689','#e1d5be','#7e4049','#385e6c','#4c4853','#a08a70','#384358','#407e78'];
const pants=['#233046','#4e606d','#39373a','#a19278','#36404c','#373e34'];
const complexions=['#dfac86','#a66a4a','#764537','#c78a63','#f0c39e','#965838'];
const haircuts=['#302624','#50362a','#ad7445','#292425','#d3b17c','#797472','#452d23'];

// All face details use the head's local axes so they follow its turn.
function portrait(loft,oval,shade,skin,hair,accent,style,id){
  const feature=(color,x,y,z,w,h,d,n=8)=>oval(color,x,y,z,w,h,d,true,n);
  const jaw=.94+.13*Math.cos(id*5.2),eye=.032+.002*Math.sin(id*4);
  const brow=shade(hair,.46),lip=new THREE.Color(skin).lerp(new THREE.Color('#853e38'),.52);
  loft(skin,[
    [0,-.114,.054,.024*jaw,.027,0,.73],[0,-.104,.039,.044*jaw,.057],
    [0,-.083,.02,.062*jaw,.074],[0,-.055,.008,.073*jaw,.089],
    [0,-.024,.001,.082,.099],[0,-.009,0,.084,.099],
    [0,.008,0,.082,.096,0,.91],[0,.023,0,.084,.102],
    [0,.061,0,.085,.101],[0,.094,0,.077,.09],[0,.12,0,.052,.064]
  ],20,true);
  for(const side of [-1,1]){
    feature(skin,side*.082,-.012,-.003,.014,.032,.02);
    feature(shade(skin,.61),side*.092,-.009,0,.006,.018,.01);
    // Follow the curved cheek from the inner eye to the temple.
    const x=side*eye;
    feature(shade(skin,.72),x,.006,.086,.019,.009,.006);
    feature('#e2d1bc',x,.004,.089,.014,.005,.005);
    feature(id%3?'#52392c':'#53645a',x,.004,.093,.005,.005,.0025);
    feature('#241e1c',x,.004,.095,.003,.0035,.0014,5);
    feature('#fff5db',x-.0015,.006,.096,.0012,.0012,.001,4);
    feature(brow,x,.009,.09,.015,.0016,.005);
    loft(brow,[[side*.016,.017,.099,.003,.002],
      [side*.031,.021,.094,.017,.007],[side*.044,.025,.086,.011,.006],
      [side*.051,.021,.079,.004,.002]],7,true);
    if(style===4)feature('#262933',side*.04,.003,.098,.039,.024,.013);
  }
  loft(skin,[[0,-.037,.1,.012,.01,0,.66],[0,-.03,.109,.012,.014],
    [0,-.019,.107,.012,.015],[0,.022,.093,.008,.01]],10,true);
  for(const side of [-1,1]){
    feature(skin,side*.011,-.031,.105,.008,.006,.009);
    feature(shade(skin,.36),side*.009,-.035,.111,.004,.002,.003,5);
    feature(lip,side*.009,-.062,.096,.013,.0038,.005);
  }
  feature(lip,0,-.068,.095,.018,.004,.006);
  feature(shade(lip,.47),0,-.064,.1,.021,.0018,.002);
  if(style===4)feature('#262933',0,.007,.105,.024,.005,.005);
  if(style===0)loft(hair,[[0,-.121,.047,.035,.043],[0,-.104,.039,.052,.063],
    [0,-.079,.013,.071,.087],[0,-.043,-.012,.079,.083]],14,true);
  // The hairline recedes above the temples and wraps behind the ears.
  loft(hair,[[0,-.071,-.061,.054,.046],[0,-.018,-.045,.081,.069],
    [0,.031,-.024,.092,.093],[0,.073,-.004,.095,.109],
    [-.006,.115,0,.078,.091],[-.011,.137,0,.048,.062],[-.01,.145,0,.018,.02]],16,true);
  if(style===1||style===5){
    const drop=style===1?.226:.122;
    loft(hair,[[0,-drop,-.071,.082,.057],[0,-drop*.78,-.065,.103,.068],
      [0,-.025,-.054,.101,.081],[0,.066,-.036,.094,.082]],14,true);
  }
  if(style<3 || style===5){
    // Overlapping swept locks break up the silhouette of the crown.
    for(let i=-2;i<=2;i++){
      const x=i*.031,z=.099-.007*i*i;
      loft(shade(hair,1.06+.13*Math.sin(i*4)),[
        [x-.012,.061+.004*i*i+.005*Math.sin(i+id),z-.004,.004,.004],
        [x,.083,z-.002,.023,.016],
        [x*.79+.014,.119-.004*i*i,z-.023,.025,.02],
        [x*.54+.019,.14-.004*i*i,z-.062,.012,.013]],7,true);
    }
  }
  if(style===2)feature(hair,0,.103,-.102,.067,.063,.069,12);
  if(style===3||style===6){
    feature(accent,0,.094,0,.105,.082,.122,16);
    loft(shade(accent,.76),[[0,.042,0,.106,.12],[0,.07,0,.108,.123]],16,true);
    if(style===3)feature(accent,0,.052,.105,.098,.009,.095,16);
  }else if(style===1||style===5){
    for(const side of [-1,1])
      loft(hair,[[side*.081,-.118,0,.013,.018],[side*.086,-.026,.012,.017,.038],
        [side*.076,.056,.038,.022,.042],[side*.048,.106,.047,.029,.039]],8,true);
  }else if(style!==0 && style!==7){
    loft(hair,[[-.032,.057,.081,.037,.023],[-.015,.082,.074,.076,.038],
      [0,.108,.06,.074,.044],[.014,.136,.036,.049,.035]],12,true);
  }
}

function figure(person,id,close,route){
  const limbs=route?[]:null;
  let limb=0;
  let seed=Math.imul(id+71,2654435761)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const seated=person.pose==='sit',walking=person.pose==='walk',phone=person.pose==='phone';
  const height=seated?1:.89+random()*.21;
  const broad=.86+.28*random(),slim=random()<.44;
  const military=person.uniform;
  let coat=pick(coats),trousers=pick(pants),skin=pick(complexions),hair=pick(haircuts);
  let shoes=pick(['#282527','#ded6c9','#533b2f']),accent=pick(coats);
  if(military){
    coat=['#596156','#626954','#646c62'][id%3];
    trousers=new THREE.Color(coat).multiplyScalar(.82);
    shoes='#282523';
    accent=coat;
  }
  const style=military?7:id%7,bag=!military&&!seated && id%4===1,scarf=!military&&id%5===2;
  const stride=walking?(random()>.5?1:-1)*(.14+random()*.14):.035;
  const hip=seated?.58:.94,lean=seated?(id%2?.138:.07):walking?.046:phone?.058:.019;
  const shift=walking||seated?0:(id%2?-.043:.047);
  const nod=phone?.42:seated?(id%2?.18:.06):walking?.085:.028;
  const pitchCos=Math.cos(nod),pitchSin=Math.sin(nod);
  const yaw=seated?(id%2?.34:-.32):(random()-.5)*.51,side=Math.sin(yaw),front=Math.cos(yaw);
  const pos=[],colors=[],indices=[],tint=new THREE.Color();
  const cos=Math.cos(person.angle),sin=Math.sin(person.angle);
  const N=close?12:4;
  const shade=(color,k)=>new THREE.Color(color).multiplyScalar(k);
  const trim=shade(coat,.56),seam=shade(coat,.32);
  const waist=slim?.155:.179;
  // Elliptic sections follow the limb axis. Duplicate neither the seam nor the caps.
  function loft(color,rows,n=N,head=false){
    tint.set(color);
    const start=pos.length/3;
    for(const [x,y,z,w,d,tilt=0,light=1] of rows){
      const ct=Math.cos(tilt),st=Math.sin(tilt);
      for(let i=0;i<n;i++){
        const t=i*2*Math.PI/n,r=d*Math.cos(t);
        let u=x+w*Math.sin(t),v=y-r*st,q=z+r*ct;
        if(head){
          const forward=q*pitchCos+(v+.09)*pitchSin;
          v=(v+.09)*pitchCos-q*pitchSin-.09;
          q=forward;
          const a=u*front+q*side;
          q=lean+.022+q*front-u*side;
          u=a;
          v+=hip+.685;
        }
        // Settle the hip over the supporting foot, then counterbalance the shoulders.
        u+=shift*Math.min(1,Math.max(0,(v-.14)/.75),1-(v-hip)*.7);
        u*=broad;
        if(limbs)limbs.push(limb);
        pos.push(person.x+u*cos+q*sin,person.base+v*height,person.z+q*cos-u*sin);
        const k=light*(.89+.11*Math.cos(t-.65));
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
    if(close){
      const rows=[-1,-.74,0,.74,1].map(f=>{
        const r=Math.sqrt(1-.96*f*f);
        return [x,y+h*f,z,w*r,d*r];
      });
      return loft(color,rows,n,head);
    }
    loft(color,[[x,y-h,z,w*.42,d*.42],[x,y,z,w,d],[x,y+h,z,w*.47,d*.47]],n,head);
  }
  for(const sign of [-1,1]){
    limb=sign;
    const step=sign*stride,x=sign*(walking?.083:seated?.101:.118);
    const foot=seated?.55+sign*(id%2?.06:-.045):step;
    const knee=seated?.416:walking?step*.55+.046:step*.54+.012;
    const calf=foot*.47+knee*.53;
    const leg=close?[
      [x,.105,foot,.059,.068,0,.62],[x,.132,foot,.062,.07],
      [x,.153,foot,.056,.061,.12,.75],[x,.18,foot*.8+knee*.2,.059,.067,-.08],
      [x,.32,calf,.066,.073],[x,.417,knee,.064,.075,seated?-.45:.1,.78],
      [x,.465,knee,.07,.08,seated?-.76:0],
      [x,seated?.539:.56,seated?.36:knee*.86,.076,.082,seated?-1.27:0],
      [x,seated?.58:.745,seated?.23:knee*.5,.088,.095,seated?-1.5:0],
      [sign*.084,hip,0,.098,.112,seated?-1.57:0,.65]
    ]:[[x,.085,foot,.052,.063],[x,.45,knee,.069,.075,seated?-.59:0],[sign*.078,hip+.025,0,.087,.091,seated?-1.36:0]];
    loft(trousers,leg);
    if(military){
      loft(shoes,[[x,.087,foot,.068,.079],[x,.2,foot*.74+knee*.26,.068,.081],
        [x,.37,calf*.6+knee*.4,.079,.088],[x,.39,calf*.6+knee*.4,.081,.09,0,.72]]);
    }
    if(close){
      loft(shoes,[[x,.024,foot+.052,.06,.133],[x,.059,foot+.05,.06,.132],
        [x,.076,foot+.043,.056,.12],[x,.104,foot+.015,.055,.083],[x,.136,foot,.052,.065]]);
      loft(shoes==='#ded6c9'?'#f4eee1':'#292627',[[x,.001,foot+.052,.058,.132],[x,.012,foot+.052,.063,.136],[x,.03,foot+.052,.062,.135]]);
      if(!military)for(let i=0;i<3;i++)oval('#a69d90',x,.087+.009*i,foot+.122-.017*i,.034,.004,.006);
    }else loft(shoes,[[x,0,foot+.052,.064,.133],[x,.073,foot+.047,.061,.124],[x,.128,foot,.049,.06]],4);
  }
  limb=0;
  const hem=military?-.111:seated?-.046:id%4===0?-.197:-.06;
  // Shared contour for the cloth and its zipper, with compression near the waist.
  const jacket=close?[
    [0,hip+hem,0,.197,.14,0,.62],[0,hip+hem+.015,0,.202,.145],
    [0,hip+.048,0,.185,.133],[0,hip+.079,lean*.1,.181,.126,.05,.82],
    [0,hip+.098,lean*.18,.188,.133,-.04],[0,hip+.128,lean*.2,waist+.009,.115,0,.82],
    [0,hip+.185,lean*.32,waist,.116],[0,hip+.33,lean*.83,.194,.14],
    [0,hip+.404,lean,.202,.129],[0,hip+.455,lean,.201,.11],
    [0,hip+.486,lean,.162,.094],[0,hip+.51,lean,.087,.078,0,.65]
  ]:[[0,hip+hem,0,.203,.14],[0,hip+.18,lean*.25,waist,.114],
    [0,hip+.415,lean,.197,.133],[0,hip+.49,lean,.185,.104],[0,hip+.527,lean,.076,.083]];
  const tailored=!military&&id%4===0,quilted=!military&&id%4===3;
  if(close && quilted){
    // Stitch padded horizontal channels into the jacket contour.
    for(const i of [8,7,6,2]){
      const [x,y,z,w,d]=jacket[i],next=jacket[i+1];
      jacket.splice(i,1,[x,y-.012,z,w+.007,d+.009],
        [x,y,z,w-.002,d-.003,0,.62],
        [x,y+.015,z+(next[2]-z)*.2,w+.006,d+.008]);
    }
  }
  loft(coat,jacket,close?16:6);
  loft(shade(skin,.73),[[0,hip+.48,lean,.068,.065],[0,hip+.645,lean+.026,.055,.06]],N);
  for(const sign of [-1,1]){
    limb=2*sign;
    const bent=phone&&sign===1;
    const gesture=person.pose==='talk'&&sign===-1;
    const rest=seated && id%2===0;
    const elbow=seated?(id%2?.201:.132):gesture?.042:-sign*stride*.35-.022;
    const hand=seated?(id%2?.326:.298):bent?.323:gesture?.286:-sign*stride*.82+.066;
    const wrist=hip+(seated?(rest?.074:.04):bent?.356:gesture?.24:-.041);
    const hx=sign*(rest?.041:seated?.108:bent?.136:gesture?.189:.222);
    const cuff=bent?-2.03:gesture?-1.79:seated?-1.22:0;
    const ex=sign*.222;
    if(close){
      const forearm=(f,r,light=1)=>[hx+(ex-hx)*f,wrist+(hip+.18-wrist)*f,hand+(elbow-hand)*f,r,r*1.1,cuff,light];
      loft(trim,[forearm(0,.045),forearm(.106,.046)]);
      loft(coat,[forearm(.1,.05,.76),forearm(.18,.055),forearm(.27,.051,.83),
        forearm(.63,.061),forearm(.86,.062,.78),
        [ex,hip+.18,elbow,.065,.07,cuff*.52],[sign*.218,hip+.228,elbow*.84,.061,.069,-.09,.8],
        [sign*.211,hip+.26,elbow*.75,.069,.074],
        [sign*.198,hip+.39,lean,.076,.086],[sign*.189,hip+.438,lean,.073,.08],
        [sign*.179,hip+.467,lean,.057,.062],[sign*.167,hip+.484,lean,.026,.033]],10);
    }else loft(coat,[[hx,wrist,hand,.048,.049,cuff],
      [sign*.228,hip+.18,elbow,.062,.067,bent||gesture?-.86:seated?-.5:0],
      [sign*.18,hip+.435,lean,.077,.084],[sign*.168,hip+.474,lean,.052,.058]],4);
    if(close){
      const raised=bent||seated||gesture;
      const tilt=seated?-1.21:raised?-1.55:0,dy=seated?(rest?-.014:-.03):raised?0:-.061,dz=raised?.06:0;
      loft(skin,[[hx,wrist+dy*2,hand+dz*2,.029,.019,tilt],
        [hx,wrist+dy,hand+dz,.044,.031,tilt],[hx,wrist,hand,.032,.028,tilt]],6);
      oval(skin,hx-sign*.035,wrist+dy*.74,hand+dz+.012,.014,.025,.021);
    }else oval(skin,hx,wrist-.035,hand,.039,.071,.045,false,4);
    if(close&&bent)loft('#20262b',[[hx,wrist-.02,hand+.066,.049,.016],[hx,wrist+.124,hand+.112,.048,.015]],4);
    limb=0; // Backpack straps stay on the torso as the arms swing.
    if(close&&bag)loft('#393435',[[sign*.145,hip+.15,lean+.075,.022,.018],[sign*.138,hip+.41,lean+.105,.026,.026],[sign*.124,hip+.512,lean,.033,.125]],5);
  }
  limb=0;
  if(bag){
    loft('#795039',[[0,hip+.042,-.184,.146,.078],[0,hip+.31,-.179,.16,.096],[0,hip+.45,-.144,.112,.066]],N);
    if(close){
      loft('#52382a',[[0,hip+.083,-.248,.111,.027],[0,hip+.21,-.25,.119,.037]]);
      loft('#362c26',[[0,hip+.197,-.251,.116,.038],[0,hip+.208,-.251,.116,.038]]);
      oval('#af9062',0,hip+.286,-.276,.035,.021,.006);
    }
  }
  if(military){
    const leather='#292724',metal='#969688';
    loft(leather,[[0,hip+.115,lean*.2,.196,.144],[0,hip+.17,lean*.3,.193,.135]],close?16:6);
    // Folded field cap, with a slightly raised front.
    loft(coat,[[0,.043,0,.103,.118],[0,.084,0,.105,.121,-.06],
      [0,.145,0,.076,.11,-.13],[0,.157,0,.035,.097,-.13]],close?14:6,true);
    if(close){
      loft(trim,[[0,.044,0,.104,.12],[0,.085,0,.106,.122,.08]],14,true);
      loft(trim,[[0,hip+.47,lean,.119,.104],[0,hip+.534,lean,.085,.083]]);
      loft(metal,[[0,hip+.12,lean*.2+.144,.042,.01],[0,hip+.165,lean*.3+.135,.042,.01]],8);
      for(const side of [-1,1]){
        oval(trim,side*.147,hip+.48,lean,.065,.012,.036);
        for(const [y,z] of [[.007,.119],[.29,lean*.8+.117]]){
          const x=side*.093;
          loft(coat,[[x,hip+y-.064,z,.06,.023,0,.65],[x,hip+y+.048,z,.061,.022]],8);
          loft(trim,[[x,hip+y+.019,z+.02,.054,.008],[x,hip+y+.056,z+.005,.064,.023]],8);
          oval(metal,x,hip+y+.033,z+.03,.008,.008,.004);
        }
      }
      for(const i of [2,6,7,8,9]){
        const [,y,z,,d]=jacket[i];
        oval(metal,0,y,z+d,.009,.009,.006);
      }
    }
  }
  if(scarf)oval(accent,0,hip+.522,lean,.122,.055,.129);
  if(close){
    if(!tailored)loft(seam,jacket.map(([x,y,z,w,d,t=0])=>[x,y-d*Math.sin(t),z+d*Math.cos(t),.006,.004]),6);
    if(tailored){
      loft(trim,[[0,hip+.483,lean,.105,.092],[0,hip+.518,lean,.093,.081]]);
      loft(shade(accent,1.12),[[0,hip+.284,lean+.136,.008,.006],
        [0,hip+.426,lean+.113,.075,.022],[0,hip+.5,lean+.046,.074,.037]],12);
      for(const side of [-1,1]){
        loft(shade(coat,1.34),[[0,hip+.239,lean+.127,.008,.007],
          [side*.071,hip+.397,lean+.122,.043,.016],
          [side*.127,hip+.445,lean+.083,.02,.014],
          [side*.089,hip+.451,lean+.103,.027,.015],
          [side*.111,hip+.467,lean+.079,.035,.014],
          [side*.073,hip+.52,lean+.044,.019,.016]],8);
      }
    }else if(!military && id%2){
      // Folded hood and two cords.
      loft(trim,[[0,hip+.304,lean-.122,.052,.041],[0,hip+.433,lean-.131,.154,.083],
        [0,hip+.514,lean-.044,.151,.143],[0,hip+.55,lean-.04,.125,.112]]);
      for(const side of [-1,1]){
        const x=side*.046;
        oval('#a58c6a',x,hip+.31+side*.022,lean+.149,.006,.014,.006);
        loft('#d6c9aa',[[x,hip+.31+side*.022,lean+.149,.004,.004],
          [x,hip+.41,lean+.145,.004,.004],[x,hip+.48,lean+.119,.005,.005],[x,hip+.51,lean+.087,.005,.005]],5);
      }
    }else if(!military)loft(trim,[[0,hip+.484,lean,.106,.099],[0,hip+.535,lean,.096,.089],[0,hip+.55,lean,.087,.082]]);
    for(const side of [-1,1]){
      if(!military)loft(trim,[[side*.14,hip+.021,.094,.009,.01],[side*.092,hip+.142,lean*.25+.099,.009,.009]],6);
      if(tailored)for(const i of [2,6,7]){
        const [,y,z,,d]=jacket[i];
        oval('#57473e',side*.044,y,z+d-.001,.011,.011,.007);
      }
    }
    if(scarf){
      loft(accent,[[-.074,hip+.232,lean+.116,.041,.018],[-.07,hip+.251,lean+.117,.042,.02,0,.57],
        [-.052,hip+.368,lean+.134,.049,.022],[-.032,hip+.51,lean+.118,.054,.027]],10);
      loft(accent,[[0,hip+.458,lean,.12,.145,.18, .63],
        [0,hip+.492,lean,.135,.157,.18],[0,hip+.518,lean,.123,.14,.13,.76],
        [0,hip+.555,lean,.116,.135,.08]],16);
    }
    portrait(loft,oval,shade,skin,hair,accent,style,id);
    return {pos,colors,indices,limbs,height,stride};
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
  return {pos,colors,indices,limbs,height,stride};
}

// A shared draw and a compact index list. Only swap indices when someone
// crosses a detail threshold. Shadow baking always uses the simpler silhouette.
export function visitors(parent,people,compact,flow=plazaFlow(people),defer=false){
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({vertexColors:true}));
  mesh.name='Großer Platz · visitors';
  mesh.userData.visitors=true;
  parent.add(mesh);
  const far=compact?290:500;
  let stages,update;
  // Pack complete people between frames. A direct arrival or a lamp bake
  // can finish the very same build immediately, including midway through.
  function prepare(end=Infinity){
    stages??=packVisitors(mesh,people,compact,flow,far,end!==Infinity);
    while(!update){
      const result=stages.next();
      if(result.done)update=result.value;
      else if(end!==Infinity && performance.now()>=end)return false;
    }
    return true;
  }
  if(!defer){
    prepare();
    update({x:0,y:1,z:281});
    return update;
  }

  // Keep the same object in the reflection layers. WebGPU reads the position
  // version even when the square is hidden and the crowd has no vertices.
  mesh.visible=false;
  mesh.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));
  mesh.userData.closestWalker=Infinity;
  const bounds=new THREE.Box3();
  for(const {x,z,base} of people)bounds.expandByPoint(new THREE.Vector3(x,base+1,z));
  // Include the walking routes beyond the initial market positions.
  bounds.expandByScalar(50);
  // Night lighting can bake the shadow map before the first close view.
  Object.defineProperty(mesh.userData,'lampCaster',{configurable:true,get(){
    prepare();
    return mesh.userData.lampCaster;
  }});
  function draw(camera,time,night,frustum){
    if(!update){
      if(bounds.distanceToPoint(camera)>far)return false;
      prepare();
    }
    return update(camera,time,night,frustum);
  }
  draw.prepare=prepare;
  return draw;
}

function packedNormals(geometry){
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal.array;
  const packed=new Int8Array(normals.length);
  for(let i=0;i<packed.length;i++)packed[i]=Math.round(normals[i]*127);
  return packed;
}

function* packVisitors(mesh,people,compact,flow,far,incremental){
  // Pack each figure as we go to avoid growing multi-million-element JS arrays.
  const scratch=incremental?new THREE.BufferGeometry():null;
  const parts=[],ranges=[],casters=[];
  let vertices=0,count=0;
  for(const [id,person] of people.entries()){
    const bounds=new THREE.Box3(),route=flow.byPerson.get(person);
    function append(close){
      const {pos,colors:rgb,indices,limbs,height,stride}=figure(person,id,close,route);
      const start=count;
      const part={offset:vertices*3,start,pos:new Float32Array(pos),rgb:new Uint8Array(rgb),indices:new Uint32Array(indices)};
      // Figures share no vertices. Calculate the very same normals before
      // rebasing indices, so the last slice doesn't scan the whole crowd.
      if(scratch){
        scratch.setAttribute('position',new THREE.BufferAttribute(part.pos,3));
        scratch.setIndex(new THREE.BufferAttribute(part.indices,1));
        part.normals=packedNormals(scratch);
        scratch.deleteAttribute('normal');
      }
      for(let i=0;i<part.indices.length;i++)part.indices[i]+=vertices;
      parts.push(part);
      vertices+=pos.length/3;
      count+=indices.length;
      if(!close)bounds.setFromArray(pos);
      const range={start,end:count,detailed:close};
      if(route){
        range.offset=parts.at(-1).offset;
        range.rest=parts.at(-1).pos;
        range.gait=gaitVertices(person,pos,new Int8Array(limbs),height,stride);
      }
      return range;
    }
    const far=append(false);
    casters.push({start:far.start,end:far.end,bounds,walker:!!route});
    ranges.push({person,route,far,near:append(true),level:-1});
    yield;
  }
  const geometry=mesh.geometry;
  geometry.boundingBox=null;
  // The first view from the park should not scan every vertex of both
  // detail levels just to cull the crowd. We already have one box per
  // figure. Leave room for clothing and extend for people who walk away.
  const envelope=new THREE.Box3();
  for(const caster of casters)envelope.union(caster.bounds);
  geometry.boundingSphere=envelope.expandByScalar(2).getBoundingSphere(new THREE.Sphere());
  const positions=new Float32Array(vertices*3),colors=new Uint8Array(vertices*3),triangles=new Uint32Array(count);
  let packed=incremental?new Int8Array(vertices*3):null;
  for(const part of parts){
    positions.set(part.pos,part.offset);
    colors.set(part.rgb,part.offset);
    triangles.set(part.indices,part.start);
    if(packed)packed.set(part.normals,part.offset);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
  geometry.setIndex(new THREE.BufferAttribute(triangles,1));
  packed??=packedNormals(geometry);
  geometry.setAttribute('normal',new THREE.BufferAttribute(packed,3,true));
  // Preserve bind-pose normals for turns along the route.
  for(const item of ranges)if(item.route){
    for(const part of [item.near,item.far]){
      part.normals=packed.slice(part.offset,part.offset+part.rest.length);
    }
  }
  const all=geometry.index;
  const near=compact?18:38;
  // A crowd can gather anywhere. Reserve room for the busiest fixed
  // neighbourhood plus every moving figure, independent of initial poses.
  let extra=0;
  for(const {person} of ranges){
    let nearby=0;
    for(const r of ranges){
      if(r.route || (person.x-r.person.x)**2+(person.z-r.person.z)**2<=4*near*near)
        nearby+=r.near.end-r.near.start-(r.far.end-r.far.start);
    }
    extra=Math.max(extra,nearby);
  }
  const capacity=extra+ranges.reduce((sum,r)=>sum+r.far.end-r.far.start,0);
  const active=new THREE.BufferAttribute(new Uint32Array(capacity),1).setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(active);
  delete mesh.userData.lampCaster;
  mesh.userData.lampCaster=casters;
  mesh.userData.lampIndex=all;
  const attribute=geometry.attributes.position;
  function upload(part){
    attribute.addUpdateRange(part.offset,part.rest.length);
    geometry.attributes.normal.addUpdateRange(part.offset,part.rest.length);
  }
  const sphere=new THREE.Sphere(new THREE.Vector3(),1.25);
  function update(camera,time,night=false,frustum){
    if(time!==undefined)flow.advance(time,night,camera);
    let closest=Infinity;
    let changed=false,animated=false,wrote=false;
    for(const item of ranges){
      const {x,z}=time!==undefined && item.route?item.route:item.person;
      const base=item.person.base;
      const d2=(x-camera.x)**2+(z-camera.z)**2+(base+1-camera.y)**2;
      // Hysteresis prevents repeated buffer swaps at the edge of the close view.
      const threshold=item.level===2?near:near-2;
      const level=d2>far*far?0:d2<threshold*threshold?2:1;
      if(item.level!==level){item.level=level;changed=true}
      if(!item.route)continue;
      const part=level===2?item.near:item.far;
      sphere.center.set(x,base+1,z);
      geometry.boundingSphere.union(sphere);
      const visible=!frustum || frustum.intersectsSphere(sphere);
      const active=time!==undefined && level!==0 && (!item.route.stationary || level===2);
      const rate=!visible?4:level===2?60:d2<65**2?24:10;
      const tick=active?Math.floor(time*rate):-1;
      if(active && visible){
        closest=Math.min(closest,d2);
        animated=true;
      }
      if(item.tick===tick && item.part===part)continue;
      if(item.part && (item.part!==part || !active)){
        positions.set(item.part.rest,item.part.offset);
        packed.set(item.part.normals,item.part.offset);
        upload(item.part);
        wrote=true;
      }
      item.tick=tick;
      item.part=active?part:null;
      if(active){
        moveFigure(positions,packed,part,item.person,walkingPose(item.route,time));
        upload(part);
        wrote=true;
      }
    }
    if(wrote){
      attribute.needsUpdate=true;
      geometry.attributes.normal.needsUpdate=true;
    }
    mesh.userData.closestWalker=Math.sqrt(closest);
    if(!changed)return animated;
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
    return animated;
  }
  return update;
}
