import * as THREE from 'three';
import {boulevardBlocks,bx,bz} from './boulevard-plan.js';

// June plan, Sep. 514.1. Fit the square to the depth of the February E11 lot.
// The entrance lies on the southern axis and the three gardens share the cross street.
const x=bx(431),z=(bz(801)+bz(850))/2;
const span=bz(850)-bz(801)-4;
const yard=span*.69;
export const tammsPlan={
  x,z,span,yard,roof:span*.218,
  towers:[
    {dx:0,dz:1,height:span*.65},
    {dx:1,dz:0,height:span*.52},
    {dx:0,dz:-1,height:span*.65},
    {dx:-1,dz:0,height:span*.52}
  ],
  gardens:[x-span*.40,x,x+span*.40].map((x,i)=>({x,z:bz(881.5),r:i===1?16:9}))
};

// Feb. 1942 chamfer on the east side of Achteckplatz. Preserve the
// two plan segments and the existing through street.
export function rimplFront(name,index){
  return name==='W10' && (index===3 || index===4);
}

// Relief placed on a wall whose local +Z points into the square.
function facade(add,x,z,angle){
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const place=(geometry,u,y,offset,shade)=>add(geometry.rotateY(angle),x+cos*u+sin*offset,y,z-sin*u+cos*offset,shade);
  const box=(u,y,offset,w,h,d,shade)=>place(new THREE.BoxGeometry(w,h,d),u,y,offset,shade);
  const contour=(w,h)=>{
    const path=new THREE.Path();
    const r=w/2;
    path.moveTo(-r,0);
    path.lineTo(r,0);
    path.absarc(0,h-r,r,0,Math.PI);
    path.closePath();
    return path;
  };
  const arch=(u,bottom,offset,w,h,trim=.23)=>{
    const outer=contour(w+trim*2,h+trim);
    place(new THREE.ShapeGeometry(new THREE.Shape(outer.getPoints())),u,bottom,offset,1.12);
    place(new THREE.ShapeGeometry(new THREE.Shape(contour(w,h).getPoints())),u,bottom,offset+.06,.19);
  };
  return {box,arch};
}

function rimpl(add){
  const {outer,h}=boulevardBlocks.find(block=>block.name==='W10');
  for(const index of [3,4]){
    const [x,z]=outer[index];
    const [u,v]=outer[index+1];
    const length=Math.hypot(u-x,v-z);
    const {box,arch}=facade(add,(x+u)/2,(z+v)/2,Math.atan2(v-z,x-u));
    const count=index===4?13:9;
    const pitch=(length-3)/count;
    box(0,.55,.18,length-.2,1.1,.95,.8);
    for(const [y,height,depth,tone] of [[7.2,1.1,.95,1.13],[13,.33,.75,.87],[23,.55,1,1.07],[h+.57,1.45,1.5,1.07]]){
      box(0,y,.35,length,height,depth,tone);
    }
    for(let j=0;j<count;j++){
      const q=(j-(count-1)/2)*pitch;
      // Taller entrance bays on the photographed main front.
      const portal=index===4 && Math.abs(j-(count-1)/2)<=1;
      arch(q,.9,.17,portal?pitch*.78:pitch*.57,portal?5.8:4.35);
      for(const y of [10.25,15.4,20.45,26.1,30.35]){
        box(q,y,.08,1.95,2.85,.32,1.1);
        box(q,y+.08,.26,1.4,2.4,.07,.27);
        box(q,y-1.35,.31,2.18,.33,.8,1.16);
      }
      if(!portal)continue;
      for(const side of [-1,1]){
        box(q+side*pitch/2,5.7,1.08,.84,9.2,1.5,1.14);
        box(q+side*pitch/2,1.2,1.08,1.2,1.7,1.7,.95);
      }
    }
    if(index===4)box(0,10.45,1.05,pitch*3+1.6,1.5,2.05,1.13);
  }
}

function tammsBuilding(add,box,drum){
  const {x,z,span,yard,roof,towers}=tammsPlan;
  const wall=(span-yard)/2;
  const offset=(span+yard)/4;
  for(const side of [-1,1]){
    box(x,roof/2,z+side*offset,span,roof,wall,1);
    box(x+side*offset,roof/2,z,wall,roof,yard,1);
  }

  const towerWidth=span*.118;
  const towerDepth=towerWidth*1.1;
  for(const {dx,dz,height} of towers){
    const angle=Math.atan2(dx,dz);
    const edge=span/2;
    const front=facade(add,x+dx*edge,z+dz*edge,angle);
    const outside=towerDepth*.27;
    const towerCentre=edge-towerDepth/2+outside;
    const tx=x+dx*towerCentre,tz=z+dz*towerCentre;
    const crown=height-span*.143;
    const belt=crown-span*.134;
    // Local depth is radial on all four towers, including east and west.
    add(new THREE.BoxGeometry(towerWidth,crown,towerDepth).rotateY(angle),tx,crown/2,tz,1.04);
    for(const [y,w,h] of [[belt,towerWidth+1.3,1.45],[crown,towerWidth+1.65,1.25],[crown+1.3,towerWidth-.65,1.35]]){
      add(new THREE.BoxGeometry(w,h,w+1.45).rotateY(angle),tx,y,tz,1.13);
    }
    const capHeight=height-crown-2;
    add(new THREE.ConeGeometry(towerWidth*.68,capHeight,4).rotateY(Math.PI/4),tx,crown+1.5+capHeight/2,tz,.91);
    // Sep. 514.15 and 514.19. The outline of each finial is readable,
    // its iconography is not. Abstract it as a fork on a stone base.
    drum(tx,height-.15,tz,.57,1.35,1.05,8);
    for(const s of [-1,1]){
      add(new THREE.BoxGeometry(.46,2.1,.7).rotateZ(-s*.53),tx+s*.54,height+1.15,tz,.74);
      for(const t of [-1,1]){
        const px=tx+s*(towerWidth/2-.75),pz=tz+t*(towerWidth/2-.75);
        box(px,crown+2.1,pz,.8,2.1,.8,1.1);
        drum(px,crown+3.38,pz,.36,.55,.85,8);
      }
    }
    for(const quarter of [0,1,2,3]){
      const a=angle+quarter*Math.PI/2;
      const reach=quarter%2?towerWidth/2:towerDepth/2;
      const face=facade(add,tx+Math.sin(a)*reach,tz+Math.cos(a)*reach,a);
      for(let k=-5;k<=5;k++){
        face.box(k*towerWidth*.082,crown-1.02,.24,.5,1.3,.65,1.11);
      }
      for(const s of [-1,1])face.box(s*towerWidth*.45,(crown+belt)/2,.14,.63,crown-belt,.41,1.09);
      for(let i=-2;i<=2;i++)face.arch(i*towerWidth*.157,belt+1.28,.025,1.42,crown-belt-3.0,.18);
      for(const y of dz===1?[roof*.47,roof*1.1]:[roof*.86]){
        face.arch(0,y,.16,2.5,roof*.34,.28);
        for(const offset of [-.47,.47])face.box(offset,y+roof*.135,.27,.105,roof*.277,.19,1.09);
        face.box(0,y+roof*.115,.25,2.5,.22,.14,.83);
        face.box(0,y+roof*.215,.25,2.5,.22,.14,.83);
      }
    }

    // Four storeys with arched heads restricted to the top floor.
    const sideWidth=(span-towerWidth)/2;
    const bays=14;
    const pitch=(sideWidth-2)/bays;
    for(const side of [-1,1]){
      const end=side*(span+towerWidth)/4;
      for(const y of [1.05,roof*.25,roof*.49,roof*.73,roof]){
        front.box(end,y,.15,sideWidth, y===roof?1.3:.46,.91,y===roof?1.15:.89);
      }
      for(let i=0;i<bays;i++){
        const q=side*(towerWidth/2+1+(i+.5)*pitch);
        for(const y of [roof*.125,roof*.37,roof*.615]){
          front.box(q,y,.08,2.32,3.3,.24,1.11);
          front.box(q,y,.24,1.34,2.49,.12,.21);
          front.box(q,y-1.53,.21,2.55,.26,.5,1.08);
        }
        front.arch(q,roof*.797,.08,1.68,roof*.165);
        if(i%2===1){
          front.box(q,roof+1,.25,.67,1.28,.7,1.05);
          front.box(q,roof+1.81,.25,.4,.63,.52,.87);
        }
        for(const y of [roof*.125,roof*.37,roof*.615]){
          front.box(q,y,.33,.105,2.48,.12,.82);
          front.box(q,y+.35,.34,1.44,.13,.13,.96);
          front.box(q,y+1.67,.24,2.59,.21,.58,1.1);
        }
      }
    }
    if(dz===1){
      const balcony=facade(add,tx,tz+towerDepth/2,0);
      balcony.box(0,roof*1.085,1,6.7,.75,2.8,1.1);
      for(const u of [-2.55,-1.5,1.5,2.55])balcony.box(u,roof*1.085-.88,.72,.55,1.26,1.55,.95);
      for(let i=-6;i<=6;i++)balcony.box(i*.48,roof*1.085+1,2.24,.22,1.4,.26,.95);
      balcony.box(0,roof*1.085+1.73,2.24,6.48,.21,.42,1.12);
      for(let i=-3;i<=3;i++)balcony.box(i*1.22,10.12,1.5,.47,1.8,.45,1.06);
      const entrance=facade(add,tx,tz+towerDepth/2,0);
      entrance.box(0,6.8,1.12,13.35,1.45,2.5,1.12);
      entrance.box(0,8.5,.65,6.8,2.8,1.65,1.07);
      entrance.box(0,8.45,1.55,2.4,1.75,.18,.83);
      for(const q of [-4.1,0,4.1])entrance.arch(q,.45,.04,2.45,q===0?5.2:4.55,.36);
      for(const q of [-6.25,-2.05,2.05,6.25])entrance.box(q,3.45,.85,.61,6.7,1.3,1.12);
    }

    const court=facade(add,x-dx*yard/2,z-dz*yard/2,angle);
    court.box(0,4.6,.16,yard,.7,.68,1.1);
    for(let i=-11;i<=11;i++){
      const q=i*yard/24;
      court.arch(q,.58,.13,1.95,3.6,.2);
      for(const y of [roof*.36,roof*.60,roof*.835])court.box(q,y,.11,1.6,2.75,.27,.31);
    }
  }
  box(x,.31,z,yard,.12,yard,.59);
  for(const side of [-1,1]){
    box(x,.39,z+side*(yard/2-3),yard-6,.05,.74,.71);
    box(x+side*(yard/2-3),.39,z,.74,.05,yard-6,.71);
    for(const direction of [-1,1]){
      const corner=yard/2-4;
      const start=8/Math.SQRT2;
      const center=(corner+start)/2;
      add(new THREE.BoxGeometry(.95,.06,(corner-start)*Math.SQRT2).rotateY(side*direction*Math.PI/4),
        x+side*center,.42,z+direction*center,.77);
    }
  }
  for(const [r,y,height,shade] of [[8.4,.42,.12,.76],[5.3,.54,.19,.91],[3.75,.67,.12,.32],[1.2,.98,.65,1.05]]){
    drum(x,y,z,r,height,shade,32);
  }
}

function tammsForecourt(add,box,drum){
  const {x,gardens}=tammsPlan;
  const center=gardens[1].z;
  // Cover the February paving within the rectangular study, leaving the
  // former access from the avenue and the cross street beyond intact.
  box(bx(438.5),.415,bz(893.5),bx(489)-bx(388),.14,bz(915)-bz(872),.58);
  box(x,.49,center,166,.12,62,.79);
  box(x,.52,center,161,.12,57,.60);
  for(const [i,{x,z,r}] of gardens.entries()){
    box(x,.56,z,50,.1,49,.53);
    box(x,.624,z,50,.035,2.5,.76);
    box(x,.629,z,2.5,.032,49,.76);
    for(const side of [-1,1])for(const direction of [-1,1]){
      drum(x+side*17,.64,z+direction*17,4.3,.22,.47,8);
    }
    drum(x,.64,z,r+3,.18,.78,i===1?40:8);
    drum(x,.75,z,r,.18,.89,i===1?40:8);
    drum(x,.86,z,r-.85,.12,.36,i===1?40:8);
    drum(x,1.05,z,1.45,.42,.88,12);
  }
}

export function buildBoulevardSquares({add,box,drum,tamms=false}){
  rimpl(add);
  if(tamms){
    tammsBuilding(add,box,drum);
    tammsForecourt(add,box,drum);
  }
}

// Sep. 431.1–2. The paired, hipped pavilions face the viewer looking west.
// Their fit to the W10/W12 corners of the February trace is an inference.
export const eastPavilions=[
  {name:'W10',edge:1,start:855,end:874},
  {name:'W12',edge:3,start:900,end:918}
];
