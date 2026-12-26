import {pool} from './reflecting-pool.js';
import {runderConflict} from './runder-plan.js';
import {parkTrees,trees2026,seats,lights,surfaceHeight,boulevardStart,approachEnd} from './tiergarten-plan.js';
import {AXIS_ANGLE,HALL,ARCH_DISTANCE,AXIS_LENGTH,pointOnAxis} from './alignment.js';
import {basin,northWings,northPoint} from './north-plan.js';
import {wings} from './precincts.js';
import {palaceBlocks} from './palace.js';
import {lamps,walk} from './promenade.js';
import {steps} from './hall-exterior.js';
import {places} from './landmarks.js';
import {columns} from './berlin-columns.js';
import {maps,posts} from './berlin-signs.js';
import {groves,lawns,seatRuns} from './civic-square.js';
import {stations} from './berlin-furniture.js';

export const eyeHeight=1.67;
const pi=Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function axis(label,x,z,heading,pitch){
  return {label,...pointOnAxis(z,x),yaw:heading-AXIS_ANGLE,pitch};
}
export function starts(germania,modern){
  const gate={label:'Brandenburger Tor',x:places.gate.x+44,z:places.gate.z-4,yaw:-pi/2+.09,pitch:.17};
  const reich={label:'Reichstag',view:'reichstag',x:places.reichstag.x-110,z:places.reichstag.z,yaw:pi/2,pitch:.21};
  if(!germania)return [gate,reich];
  return [
    axis('Großer Platz',-12,345,.035,.28),
    axis('Große Halle',-16,219,.11,.42),
    ...(!modern?[{...axis('Hall · 1942',0,398,0,.285),view:'historicView',wideFov:55}]:[]),
    ...(!modern?[{...axis('Patrol · 1942',-11.1,195.9,-.22,-.17),view:'patrol',wideFov:65}]:[]),
    {...axis('Paving test',2.25,steps.foot+16,-.2,-.4),test:'paving'},
    {...axis('Portico test',3.9,170.6,1.06,.34),test:'portico'},
    {...axis('Steps test',2.7,178.7,-.95,.09),test:'steps'},
    reich,
    axis('Tiergarten',0,526,0,.17),
    axis('OKW',37,465,0,.07),
    axis('Palace walk',-37,459,0,.08),
    ...(modern?[{...axis('Reflecting pool',0,pool.z+pool.d/2+.57,0,.01),pool:true},
      {...axis('Atmosphere test',0,pool.z+pool.d/2+.57,0,.01),pool:true,test:'atmosphere'},
      {...axis('Rays · grove',-74,238,-2.12,.21),test:'atmosphere',view:'shafts'},
      {...axis('Plaza walk',128,284,-1.6,.03),view:'plaza-walk'},
      axis('Wochenmarkt',34,298,pi/2,.025),
      axis('Potsdamer Platz',93,1455,.90,.08),
      {label:'Sony Center · Forum',view:'sony',x:-1382,z:1017,yaw:-.41,pitch:1.22,wideFov:96},
      {label:'Potsdamer towers',view:'towers',x:-1163,z:1066,yaw:-1.72,pitch:.34},
      axis('Potsdamer arcades',112,1439,.81,.035),
      axis('Café and gallery',193.12,1368.82,.83,.02),
      axis('Return to Runder Platz',292,1301,-2.22,.07),
      axis('Park walk',225,1553,.31,.04)]:[]),
    gate,
    {label:'Großes Becken',...northPoint(0,24),yaw:-basin.angle,pitch:.04}
  ];
}

function local(x,z,origin,a){
  const u=x-origin.x,v=z-origin.z;
  return [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
}

export function floorAt(x,z,germania,modern=false){
  if(!germania)return 0;
  const [u,v]=local(x,z,HALL,AXIS_ANGLE);
  if(Math.abs(u)<=steps.width/2 && v>=155 && v<=steps.foot)
    return steps.floor+clamp((steps.foot-v)/steps.run,0,steps.count)*steps.rise;
  if(v>473 && v<=477 && Math.abs(u)>=33 && Math.abs(u)<=44)return .4+(477-v)*.0625;
  if(walk.some(([l,r,t,b])=>u>=l && u<=r && v>=t && v<=b))return .65;
  if(u>=-242 && u<=210 && v>=156 && v<=405)return .54;
  if(v>=443 && (v<=boulevardStart || (u>92 && v<=approachEnd))){
    const ground=surfaceHeight(u,v,modern);
    if(ground || v>=477)return ground;
  }
  if(v>boulevardStart && v<ARCH_DISTANCE && Math.abs(u)>=60 && Math.abs(u)<=92)return .46;
  if(Math.abs(u)<61 && v>405 && v<AXIS_LENGTH)return .4;
  return 0;
}

function contains(rects,x,z){
  return rects.some(r=>Math.abs(x-r.x)<r.w/2+.33 && Math.abs(z-r.z)<r.d/2+.33);
}

// Fixed plan obstacles in the same frame as the plaza. Let the player
// slide along the edge of a wall rather than stopping on diagonal input.
export function barriers(modern,trees=true){
  const rects=[...wings,...palaceBlocks];
  const add=(x,z,w,d=w)=>rects.push({x,z,w,d});
  add(0,0,314,318);
  add(0,AXIS_LENGTH,800,180);
  for(const s of [-1,1]){
    add(s*58,ARCH_DISTANCE,63,126);
    add(s*65,441,46,74);
    add(s*110,167,46,17);
  }
  for(let x=-72;x<=72;x+=8)add(x,164,5.4);
  for(const [x,z] of lamps)add(x,z,1);
  if(trees)for(const [x,z] of modern?trees2026:parkTrees)add(x,z,.46);
  if(modern){
    for(const [x,z] of seats)add(x,z,2.5,2.1);
    for(const [x,z] of lights)add(x,z,.18);
    if(trees)for(const [x,z] of groves)add(x,z,.46);
    for(const [i,edge,length,offset] of seatRuns){
      const [x,z]=lawns[i][edge],[a,b]=lawns[i][(edge+1)%4];
      const span=Math.hypot(a-x,b-z),mid=((span-length)*offset+length/2)/span;
      add(x+(a-x)*mid,z+(b-z)*mid,a===x ? .92 : length,a===x?length:.92);
    }
    for(const [x,z] of columns)add(x,z,.22);
    for(const {x,z} of [...maps,...posts])add(x,z,.7);
    for(const [x,z,turn] of stations)add(x,z,turn?2.4:.55,turn?.55:2.4);
    for(const x of [-66,-36,36,66])add(x,173,18,12);
    for(const x of [39,48,57,66,75,84,93])for(const z of [294,302])add(x,z,5,4.9);
    for(const z of [215,227,239,251,310,322,334,346,358])add(-207,z,.28,3.4);
    add(-34.4,445,1.6,4.1);
    add(35,235,21,33);
  }
  return rects;
}

export function walkerCollision({germania,modern,cityBlocked,trees,rows=[]}){
  const rects=germania?barriers(modern,trees):[];
  return (x,z)=>{
    const [rx,rz]=local(x,z,places.reichstag,-.0292);
    if(Math.abs(rx+1)<49 && Math.abs(rz)<69 || rx< -48 && rx> -71 && Math.abs(rz)<18)return true;
    const [gx,gz]=local(x,z,places.gate,.087);
    if(Math.abs(gx)<6 && [-15,-9.3,-3.6,3.6,9.3,15].some(k=>Math.abs(gz-k)<1.35))return true;
    if(germania){
      const [u,v]=local(x,z,HALL,AXIS_ANGLE);
      if(modern && trees!==false && u>191 && u<351 && v>1397 && v<1648 &&
        rows.some(([a,b])=>(u-a)**2+(v-b)**2<.56**2))return true;
      if(contains(rects,u,v)||runderConflict(u,v,.33,.33,true,modern))return true;
      if(z< -420){
        const [a,b]=local(x,z,basin,basin.angle);
        if((Math.abs(a)<basin.width/2 && b<0 && b> -basin.length) || contains(northWings,a,b))return true;
      }
    }
    return !!cityBlocked?.(x,z,germania);
  };
}

export function advance(p,right,forward,seconds,fast,blocked,germania,modern=false){
  const magnitude=Math.hypot(right,forward);
  if(!magnitude)return false;
  const delta=Math.min(seconds,.1)*(fast?8:3.2)/Math.max(1,magnitude);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const dx=(right*c+forward*s)*delta,dz=(right*s-forward*c)*delta;
  const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.2);
  const x=p.x,z=p.z;
  for(let i=0;i<count;i++){
    const floor=floorAt(p.x,p.z,germania,modern);
    const nx=p.x+dx/count,nz=p.z+dz/count;
    if(dx && !blocked(nx,p.z) && Math.abs(floorAt(nx,p.z,germania,modern)-floor)<.72)p.x=nx;
    if(dz && !blocked(p.x,nz) && Math.abs(floorAt(p.x,nz,germania,modern)-floor)<.72)p.z=nz;
  }
  return p.x!==x || p.z!==z;
}
