import {rimBlocked} from './south-district-plan.js';
import {districtFloor} from './south-district-realm.js';
import {woodBarriers} from './park-woods.js';
import {furnitureBarriers,furnitureFloor} from './park-furniture.js';
import {moabitFloor,moabitBarriers} from './moabit.js';
import {stationFloor,stationBarriers} from './north-square.js';
import {railBarriers} from './north-rail.js';
import {streetFloor,stops} from './prachtallee-plan.js';
import {stationFront,terminalBlocked,terminalFloor} from './sued-plan.js';
import {sideStreets,squareBases,beds} from './boulevard-public-realm.js';
import {archGround,streetBarriers} from './boulevard-street.js';
import {porticoBlocked} from './arch-sculpture.js';
import {openingBarrier} from './boulevard-openings.js';
import {canalFloor,canalBarrier} from './boulevard-canal.js';
import {museumFloor,museumPoint,liftStop} from './museum.js';
import {historicLights,civicLights,pavilionBlocked} from './forecourt.js';
import {riverSites,gardenFloor} from './river-gardens.js';
import {rotundaLanding,palaceReturn,rotundaZ,parliament,parliamentStair,forecourt,galleries,transversePosts,returnPiers,returnPosts,eastPassage} from './square.js';
import {obelisk,memorialFloor,memorialPiers} from './army-command.js';
import {gateBarriers} from './plaza-gate.js';
import {basinRadius} from './apollo.js';
import {marketBarriers} from './market-plan.js';
import {archBlocked} from './triumphbogen.js';
import {tammsPlan} from './boulevard-squares.js';
import {boulevardConflict} from './boulevard-plan.js';
import {boulevardFloor} from './boulevard-paving.js';
import {runderConflict} from './runder-plan.js';
import {pathLights,avenueLights,parkTrees,trees2026,seats,lights,surfaceHeight,boulevardStart,approachEnd} from './tiergarten-plan.js';
import {AXIS_ANGLE,RUNDER_PLATZ,HALL_Z,AXIS_ORIGIN,ARCH_DISTANCE,AXIS_LENGTH,pointOnAxis} from './alignment.js';
import {quayFloor,quayBarriers} from './basin-paths.js';
import {basin,northWings,northPoint} from './north-plan.js';
import {wings} from './precincts.js';
import {palaceBlocks} from './palace.js';
import {lamps,walk} from './promenade.js';
import {loggiaFloor,loggiaObstacles} from './hall-loggias.js';
import {columnAxes} from './hall-front.js';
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
export const archNorth={...axis('Triumphbogen · north',0,ARCH_DISTANCE-244,pi,.19),view:'arch-north'};
export function museumPose(label,r,station,turn=0,pitch=0,side=1){
  const {x,z,angle}=museumPoint(r,station);
  return axis(label,side*x,z,side*(angle+turn),pitch);
}
export function starts(germania,modern,pavilion=true){
  const gate={label:'Brandenburger Tor',x:places.gate.x+44,z:places.gate.z-4,yaw:-pi/2+.09,pitch:.17};
  const reich={label:'Reichstag',view:'reichstag',x:places.reichstag.x-110,z:places.reichstag.z,yaw:pi/2,pitch:.21};
  if(!germania)return [gate,reich];
  return [
    axis('Großer Platz',-12,345,.035,.28),
    ...(modern&&pavilion?[
      axis('Pavilion',0,111,0,.1),
      {...museumPose('Stadtmuseum',15.8,74,-.2,-.26),view:'museum'},
      {...museumPose('Museum · foyer',15.9,54,-.05,.035),view:'foyer'},
      {...museumPose('Museum · lift',20.3,60,-.06,.07),view:'lift'},
      {...museumPose('Stadtmuseum · west',15.8,74,-.2,-.26,-1),view:'museum-west'},
      {...museumPose('Museum · west foyer',15.9,54,-.05,.035,-1),view:'foyer-west'},
      {...museumPose('Museum · west lift',20.3,60,-.06,.07,-1),view:'lift-west'}
    ]:[]),
    axis('Große Halle',-16,HALL_Z+219,.11,.42),
    ...(!modern?[{...axis('Hall · 1942',0,398,0,.285),view:'historicView',wideFov:55}]:[]),
    ...(!modern?[{...axis('Patrol · 1942',-11.1,195.9,-.22,-.17),view:'patrol',wideFov:65}]:[]),
    {...axis('Paving test',2.25,HALL_Z+steps.foot+16,-.2,-.4),test:'paving'},
    {...axis('Portico test',3.9,HALL_Z+170.6,1.06,.34),test:'portico'},
    {...axis('Steps test',2.7,HALL_Z+178.7,-.95,.09),test:'steps'},
    reich,
    axis('Tiergarten · west bank',-365,825.5,-1.16,.04),
    axis('Tiergarten · east meadow',140,938,1.83,.04),
    axis('Tiergarten',0,526,0,.17),
    {...axis('Tiergarten · avenue',40,712,-.05,.055),view:'tiergartenWalk'},
    {...axis('Spree · west gardens',-434,103,.48,.07),view:'spree-walk'},
    axis('OKW',37,465,0,.07),
    axis('OKH · court',-370.5,1355,pi,.25),
    axis('Soldatenhalle',-40,1305,-1.04,.42),
    {...archNorth},
    {...axis('Triumphbogen · vault',0,ARCH_DISTANCE+24,0,.74),view:'arch-vault'},
    {...axis('Triumphbogen · south',0,ARCH_DISTANCE+255,0,.2),view:'arch-south'},
    axis('West · Circular court',-163,stationFront-514.5,-pi/2,.04),
    axis('East · Station quarter',191,stationFront-414,pi/2,.04),
    {...axis('Südbahnhof · entrance',0,stationFront-86,pi,.22),view:'sued-walk'},
    {...axis('Südbahnhof · concourse',-9,stationFront+89,pi-.13,.17),view:'sued-bridge'},
    {...axis('Südbahnhof · platform',33,stationFront+167,pi-.12,.09),view:'sued-platform'},
    axis('Apollo fountain',49,1540,-1.37,.17),
    ...(modern?[
      axis('Prachtallee · crossing',36,2545,-pi/2,.02),
      axis('Prachtallee · bus stop',34,2360,-pi/2,.02)
    ]:[]),
    axis('Allianz',94,1530,pi/2,.35),
    axis('Haus des Fremdenverkehrs',-94,1530,-pi/2,.35),
    axis('Palace walk',-37,459,0,.08),
    ...(modern?[{...axis('Reflecting pool',-92,123,0,.01),pool:true},
      {...axis('Atmosphere test',-92,123,0,.01),pool:true,test:'atmosphere'},
      {...axis('Rays · grove',-74,238,-2.12,.21),test:'atmosphere',view:'shafts'},
      {...axis('Plaza walk',128,284,-1.6,.03),view:'plaza-walk'},
      axis('Wochenmarkt',64,281,-pi/2,.025),
      axis('Potsdamer Platz',93,1455,.90,.08),
      {label:'Sony Center · Forum',view:'sony',x:-1382,z:1017,yaw:-.41,pitch:1.22,wideFov:96},
      {label:'Potsdamer towers',view:'towers',x:-1163,z:1066,yaw:-1.72,pitch:.34},
      axis('Potsdamer arcades',112,1439,.81,.035),
      {...axis('Potsdamer Platz · tower promenade',196.12,1374.36,.56,.045),view:'platz-walk'},
      axis('Café and gallery',193.12,1368.82,.83,.02),
      axis('Return to Runder Platz',292,1301,-2.22,.07),
      axis('Park walk',225,1553,.31,.04)]:[]),
    gate,
    {label:'Großes Becken',...northPoint(0,24),yaw:-basin.angle,pitch:.04},
    {label:'Rathaus · promenade',...northPoint(-224,-450),yaw:-basin.angle,pitch:.06},
    {label:'Nordbahnhof',...northPoint(0,-1260),yaw:-basin.angle,pitch:.15},
    {label:'Moabit · east gate',...northPoint(-482,-600),yaw:-pi/2-basin.angle,pitch:.06},
    {label:'Moabit · courtyard',...northPoint(-687.5,-540),yaw:-basin.angle,pitch:.04},
    {label:'Becken · towers',...northPoint(0,-1226),yaw:pi-basin.angle,pitch:.06},
    ...(modern?[{label:'Becken · east landing',...northPoint(178,-602),yaw:-pi/2-basin.angle,pitch:.02}]:[])
  ];
}

function local(x,z,origin,a){
  const u=x-origin.x,v=z-origin.z;
  return [u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
}

export function museumLiftDestination(x,z){
  const [u,v]=local(x,z,AXIS_ORIGIN,AXIS_ANGLE);
  const stop=liftStop(u,v);
  if(!stop)return null;
  const down=stop==='surface';
  return museumPose('',20.3,down?53.3:59.7,down?-.34:Math.PI+.15,0,Math.sign(u));
}
export function museumLiftAt(x,z){
  return liftStop(...local(x,z,AXIS_ORIGIN,AXIS_ANGLE));
}

export function floorAt(x,z,germania,modern=false,pavilion=true){
  if(!germania)return 0;
  if(z< -420){
    const [a,b]=local(x,z,basin,basin.angle);
    const floor=stationFloor(a,b,modern)??moabitFloor(a,b,modern)??quayFloor(a,b,modern);
    if(floor!==null)return floor;
  }
  const [u,v]=local(x,z,AXIS_ORIGIN,AXIS_ANGLE);
  if(modern && pavilion){
    const height=museumFloor(u,v);
    if(height!==null)return height;
  }
  if(v>=ARCH_DISTANCE){
    const district=districtFloor(u,v,modern);
    if(district!==null)return district;
  }
  if(v>=stationFront-10)return terminalFloor(u,v-stationFront)??0;
  const localZ=v-HALL_Z;
  const passage=loggiaFloor(u,localZ);
  if(passage!==null)return passage;
  const landing=rotundaLanding;
  if(Math.abs(v-rotundaZ)<5.5 && u>landing-5.76 && u<landing+14)
    return u>=landing?3.32:.5+.176*(16-Math.floor((landing-u)/.36));
  if(Math.abs(u)>=155 && Math.abs(u)<=231 && localZ>=102 && localZ<158)return .12;
  if(u>=158 && u<=256 && eastPassage.some(r=>Math.abs(u-r.x)<=r.w/2 && Math.abs(v-r.z)<=r.d/2))
    return Math.max(.12,gardenFloor(u,v));
  const stair=memorialFloor(u,v);
  if(stair!==null)return stair;
  if(Math.abs(u)<=steps.width/2 && localZ>=155 && localZ<=steps.foot)
    return steps.floor+clamp((steps.foot-localZ)/steps.run,0,steps.count)*steps.rise;
  if(Math.abs(u)<=forecourt.w/2 && Math.abs(v-forecourt.z)<=forecourt.d/2)return .54;
  if(v>473 && v<=477 && Math.abs(u)>=33 && Math.abs(u)<=44)return .4+(477-v)*.0625;
  if(walk.some(([l,r,t,b])=>u>=l && u<=r && v>=t && v<=b))return .65;
  if(u>=-242 && u<=210 && v>=156 && v<=405)return .54;
  if(modern && Math.abs(Math.abs(u)-28.24)<=1.19 && stops.some(z=>Math.abs(v-z)<=12.5))return .696;
  const apron=archGround(u,v);
  if(apron!==null)return apron;
  if(modern){
    const park=streetFloor(u,v);
    if(park!==null)return park;
  }
  const canal=canalFloor(u,v);
  if(canal!==null)return canal;
  if(v>=443 && (v<=boulevardStart || (u>92 && v<=approachEnd))){
    const ground=surfaceHeight(u,v,modern);
    if(v>640 && v<1060){
      const bay=furnitureFloor(u,v,modern);
      if(bay!==null)return Math.max(ground,bay);
    }
    if(ground || v>=477)return ground;
  }
  if(v>2000 && sideStreets.some(p=>Math.abs(u-p.x)<=p.w/2 && Math.abs(v-p.z)<=p.d/2))return .47;
  if(v>2000 && Math.abs(u)>=92)return boulevardFloor(u,v)??0;
  if(v>boulevardStart && v<ARCH_DISTANCE && Math.abs(u)>=60 && Math.abs(u)<=92)return .46;
  if(Math.abs(u)<61 && v>405 && v<AXIS_LENGTH)return .4;
  return gardenFloor(u,v);
}

function contains(rects,x,z){
  return rects.some(r=>Math.abs(x-r.x)<r.w/2+.33 && Math.abs(z-r.z)<r.d/2+.33);
}

// Fixed plan obstacles in the same frame as the plaza. Let the player
// slide along the edge of a wall rather than stopping on diagonal input.
export function barriers(modern,trees=true){
  const rects=[...wings,...palaceBlocks,obelisk,...streetBarriers(modern,trees),...squareBases];
  if(!modern)rects.push(...gateBarriers);
  rects.push(...memorialPiers);
  const add=(x,z,w,d=w)=>rects.push({x,z,w,d});
  add(-95.5,1261,23,170);
  for(const z of [1164,1358])add(-85.5,z,75,24);
  add(0,HALL_Z,316,318);
  rects.push(palaceReturn,parliamentStair); // parliamentary entrance stair

  const entrance=galleries[1].pavilion;
  for(const side of [-1,1])add(entrance.x,entrance.z+side*7,14,3);
  if(trees)for(const {x,z} of riverSites)add(x,z,.6);
  rects.push(...transversePosts,galleries[0].pavilion,...returnPiers,...returnPosts,...loggiaObstacles().map(post=>({...post,z:post.z+HALL_Z})));

  for(const s of [-1,1]){
    add(s*65,441,46,74);
    add(s*110,HALL_Z+167,46,17);
  }
  for(const x of columnAxes)add(x,HALL_Z+164,3.5);
  for(const s of [-1,1])add(s*82,HALL_Z+164,10);
  for(const [x,z] of modern?civicLights:historicLights)add(x,z,modern ? .25 : 1.6);
  for(const [x,z] of lamps)add(x,z,1);
  for(const [x,z] of avenueLights)add(x,z,.84);
  add(-388.8,821,.22,11.8);
  for(const z of [815.2,826.8])add(-386.625,z,4.45,.22);
  rects.push(...furnitureBarriers(modern));
  if(trees)rects.push(...woodBarriers(modern));
  if(trees)for(const [x,z] of modern?trees2026:parkTrees)add(x,z,.46);
  if(modern){
    rects.push(...pathLights);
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
    for(const x of [-66,-36,36,66])add(x,HALL_Z+173,18,12);
    rects.push(...marketBarriers);
    for(const z of [215,227,239,251,310,322,334,346,358])add(-207,z,.28,3.4);
    add(-34.4,445,1.6,4.1);
  }
  return rects;
}

export function walkerCollision({germania,modern,cityBlocked,trees,rows=[],tamms=false,pavilion=true}){
  const rects=germania?barriers(modern,trees):[];
  const west=germania?moabitBarriers(modern,trees!==false):[];
  const station=germania?stationBarriers(modern):[];
  const quay=germania?quayBarriers(modern,trees!==false):[];
  return (x,z)=>{
    const [rx,rz]=local(x,z,places.reichstag,places.reichstag.angle);
    if(Math.abs(rx+1)<49 && Math.abs(rz)<69 || rx< -48 && rx> -71 && Math.abs(rz)<18)return true;
    const [gx,gz]=local(x,z,places.gate,.087);
    if(Math.abs(gx)<6 && [-15,-9.3,-3.6,3.6,9.3,15].some(k=>Math.abs(gz-k)<1.35))return true;
    if(germania){
      const [u,v]=local(x,z,AXIS_ORIGIN,AXIS_ANGLE);
      if(modern && pavilion && v<160 && pavilionBlocked(u,v))return true;
      if(modern && trees!==false && u>191 && u<351 && v>1397 && v<1648 &&
        rows.some(([a,b])=>(u-a)**2+(v-b)**2<.56**2))return true;
      if(Math.hypot(u,v-RUNDER_PLATZ.z)<basinRadius+.33 || Math.hypot(u-parliament.x,v-rotundaZ)<12.33)return true;
      if(v>2400 && contains(beds,u,v) && !(tamms && v>3700))return true;
      if(v>=stationFront-5 && terminalBlocked(u,v-stationFront))return true;
      if(rimBlocked(u,v)||porticoBlocked(u,v)||openingBarrier(u,v)||archBlocked(u,v)||canalBarrier(u,v))return true;
      if(tamms){
        const {x,z,span,yard}=tammsPlan;
        const a=Math.abs(u-x),b=Math.abs(v-z),r=Math.max(a,b);
        if(r>=yard/2-.33 && (r<=span/2+.33 || (Math.min(a,b)<span*.06+.33 && r<span*.5+5.2)))return true;
      }
      if(contains(rects,u,v)||boulevardConflict(u,v,.33,.33,true,tamms)||runderConflict(u,v,.33,.33,true,modern))return true;
      if(z< -420){
        const [a,b]=local(x,z,basin,basin.angle);
        if(a< -462 && contains(west,a,b))return true;
        if(b< -1255 && (contains(station,a,b)||contains(railBarriers,a,b)))return true;
        const water=Math.abs(a)<basin.width/2 && b<0 && b> -basin.length;
        if((water && quayFloor(a,b,modern)===null)||contains(northWings,a,b)||contains(quay,a,b))return true;
      }
    }
    return !!cityBlocked?.(x,z,germania);
  };
}

export function advance(p,right,forward,seconds,fast,blocked,germania,modern=false,pavilion=true){
  const magnitude=Math.hypot(right,forward);
  if(!magnitude)return false;
  const delta=Math.min(seconds,.1)*(fast?8:3.2)/Math.max(1,magnitude);
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const dx=(right*c+forward*s)*delta,dz=(right*s-forward*c)*delta;
  const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.2);
  const x=p.x,z=p.z;
  for(let i=0;i<count;i++){
    const floor=floorAt(p.x,p.z,germania,modern,pavilion);
    const nx=p.x+dx/count,nz=p.z+dz/count;
    if(dx && !blocked(nx,p.z) && Math.abs(floorAt(nx,p.z,germania,modern,pavilion)-floor)<.72)p.x=nx;
    if(dz && !blocked(p.x,nz) && Math.abs(floorAt(p.x,nz,germania,modern,pavilion)-floor)<.72)p.z=nz;
  }
  return p.x!==x || p.z!==z;
}
