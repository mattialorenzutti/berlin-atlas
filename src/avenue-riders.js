import * as T from 'three';
import {phaseAt} from './avenue-clock.js';
import {stops,turn} from './prachtallee-plan.js';

const platformHeight=.698;
const waitingX=27.98;
const frontDoor=4.68,middleDoor=-.48;
const insideX=26;
const facing=side=>-side*Math.PI/2;
const blend=T.MathUtils.lerp;
const ease=t=>t*t*(3-2*t);

// Offsets are in the bus's local longitudinal axis before turning them into
// avenue coordinates. The platform aisle is on the road side of the bench.
export function riderPose(role,side,stop,elapsed){
  const frontWait=4.16;
  let x=waitingX,z=frontWait,angle=facing(side),travel=0,walking=false;
  if(role==='waiting'){
    z=-4.9;
    angle+=side*.28;
  }else if(role==='boarding' && elapsed>=1.55){
    if(elapsed>=3.7)return null;
    const p=(elapsed-1.55)/2.15;
    const t=ease(p);
    x=blend(waitingX,insideX,t);
    z=blend(frontWait,frontDoor,t);
    angle+=Math.atan2(-side*(frontDoor-frontWait),waitingX-insideX)*Math.sin(Math.PI*p);
    travel=t*2.05;
    walking=true;
  }else if(role==='alighting'){
    if(elapsed<.32)return null;
    const stepDuration=1.47;
    const p=T.MathUtils.clamp((elapsed-.32)/stepDuration,0,1);
    const q=T.MathUtils.clamp((elapsed-1.64)/4.2,0,1);
    x=blend(insideX,waitingX,ease(p));
    z=blend(middleDoor,frontWait,q*q*(2.7-1.7*q));
    angle=-facing(side)+side*Math.PI*.5*T.MathUtils.smoothstep(elapsed,1.38,2.1);
    angle+=side*Math.PI*.5*T.MathUtils.smoothstep(elapsed,5.4,5.84);
    travel=ease(p)*(waitingX-insideX)+z-middleDoor;
    walking=elapsed<5.84;
  }
  const step=.16*T.MathUtils.smoothstep(waitingX-x,.85,1.56);
  return {x:side*x,y:platformHeight+step,z:stop-side*z,angle,travel,walking};
}

const shades={
  coats:[0x406165,0xba6747,0x4d586d,0x8b8262,0x714859,0xb7a89b,0x395650],
  trousers:[0x344050,0x49443e,0x313536,0x8a7b67,0x494c58],
  skin:[0xdca37d,0xb47d58,0x804e39,0xe9ba98,0x955f48],
  hair:[0x372723,0x694632,0x242427,0xba915f,0x796a5a]
};

// Both island ends have a zebra over the cycle track. A pedestrian arrives
// on foot while another leaves. The track clears before either steps out.
export function accessPose(side,z,seconds,inbound){
  const phase=phaseAt(seconds,z);
  const t=T.MathUtils.clamp((phase-25)/6,0,1);
  const u=inbound?35-7*t:28+7*t;
  const dir=inbound?-side:side;
  return {x:u*side,y:blend(platformHeight,.58,T.MathUtils.smoothstep(u,29.15,29.75)),
    z:z+(inbound?-10:10)*side,angle:dir*Math.PI/2,travel:7*t,walking:t>0&&t<1};
}

export function avenueRiders(root){
  const group=new T.Group();
  group.name='2026 · boarding and waiting passengers';
  root.add(group);

  const cap=stops.length*2*5;
  const material=new T.MeshBasicMaterial();
  function batch(geometry,perRider,name){
    const mesh=new T.InstancedMesh(geometry,material,cap*perRider);
    mesh.name=name;
    mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.userData.noSunCast=true;
    group.add(mesh);
    return mesh;
  }
  const rounded=batch(new T.SphereGeometry(1,10,7),13,'Faces, coats and shoes');
  const tapered=batch(new T.CylinderGeometry(.82,1,1,8),9,'Sleeves and trousers');
  const trim=batch(new T.BoxGeometry(),8,'Bags, jacket seams and phones');
  const batches=[rounded,tapered,trim];
  const actor=new T.Matrix4(),matrix=new T.Matrix4();
  const a=new T.Vector3(),b=new T.Vector3(),middle=new T.Vector3(),axis=new T.Vector3(0,1,0);
  const quat=new T.Quaternion(),scale=new T.Vector3(),color=new T.Color();
  const platforms=[-1,1].flatMap(side=>stops.map((z,i)=>({side,z,id:i*7+(side+1)*23,exchange:0,arrivalEnd:null})));

  function part(batch,x,y,z,w,h,d,tint,rotation=0,shade=1){
    matrix.makeRotationX(rotation).scale(scale.set(w,h,d)).setPosition(x,y,z).premultiply(actor);
    const i=batch.count++;
    batch.setMatrixAt(i,matrix);
    batch.setColorAt(i,color.setHex(tint).multiplyScalar(shade));
  }
  function limb(x,from,to,radius,tint,shade=1){
    a.set(x,...from);b.set(x,...to);
    middle.lerpVectors(a,b,.5);
    b.sub(a);
    const length=b.length();
    quat.setFromUnitVectors(axis,b.divideScalar(length));
    matrix.compose(middle,quat,scale.set(radius,length,radius)).premultiply(actor);
    const i=tapered.count++;
    tapered.setMatrixAt(i,matrix);
    tapered.setColorAt(i,color.setHex(tint).multiplyScalar(shade));
  }
  function draw(pose,id,phone,seconds,close){
    const height=.9+((id*11)%19)*.011;
    const breadth=.87+((id*7)%11)*.024;
    const coat=shades.coats[id%shades.coats.length];
    const pants=shades.trousers[(id*3)%shades.trousers.length];
    const skin=shades.skin[(id*13)%shades.skin.length];
    const hair=shades.hair[(id*7)%shades.hair.length];
    const phase=pose.travel*2*Math.PI/.79;
    const swing=pose.walking?Math.sin(phase):0;
    const bob=pose.walking?.018*Math.abs(swing):.005*Math.sin(seconds*2+id);
    actor.makeRotationY(pose.angle).scale(scale.set(breadth,height,1)).setPosition(pose.x,pose.y,pose.z);
    part(rounded,0,1.16+bob,0,.194,.29,.13,coat);
    part(rounded,0,1.39+bob,0,.178,.091,.102,coat,0,.72);
    part(rounded,0,1.605+bob,phone?.05:.014,.086,.118,.094,skin,phone?.27:0);
    part(rounded,0,1.669+bob,-.014,.091,.073,.097,hair,0,.85);
    if(close){
      part(rounded,0,1.594+bob,phone?.15:.109,.015,.018,.019,skin);
      for(const s of [-1,1])part(rounded,s*.082,1.61+bob,.015,.014,.024,.015,skin,0,.84);
      part(trim,0,1.206+bob,.127,.009,.338,.01,coat,0,.55);
      part(trim,-.09,1.13+bob,.12,.066,.013,.015,coat,.07,.68);
    }
    if(id%3===0){
      part(trim,0,1.186+bob,-.148,.25,.32,.145,0x4c403a);
      if(close)for(const s of [-1,1])part(trim,s*.112,1.247+bob,.108,.031,.267,.023,0x534841);
    }
    for(const s of [-1,1]){
      const stride=s*.22*swing,lift=Math.max(0,-s*swing)*.087;
      const knee=[.49+bob*.5+lift*.3,stride*.52+.024];
      const ankle=[.105+lift,stride];
      limb(s*.091,[.94+bob,0],knee,.085,pants);
      limb(s*.091,knee,ankle,.067,pants,.87);
      part(rounded,s*.091,.064+lift,stride+.045,.067,.064,.128,0x332e2b);
      const bent=phone&&s===1;
      const elbow=[1.12+bob,bent?.055:-stride*.44];
      const wrist=[(bent?1.25:.91)+bob,bent?.256:-stride*.87+.02];
      limb(s*.206,[1.362+bob,0],elbow,.069,coat,1.06);
      limb(s*.206,elbow,wrist,.055,coat,.83);
      part(rounded,s*.206,wrist[0]-(bent?0:.036),wrist[1],.042,.059,.041,skin);
      if(bent)part(trim,s*.198,wrist[0]+.051,wrist[1]+.026,.067,.127,.016,0x263037,-.54);
    }
  }

  return (eye,arrivals,seconds)=>{
    for(const batch of batches)batch.count=0;
    for(const platform of platforms){
      const {side,z,id}=platform;
      const arrival=arrivals.find(bus=>bus.side===side && bus.z===z && bus.elapsed>=0 && bus.elapsed<6);
      const end=arrival?seconds-arrival.elapsed+6:null;
      if(platform.arrivalEnd!==null && seconds>=platform.arrivalEnd-1e-6 &&
        (end===null || end>platform.arrivalEnd+1e-6))platform.exchange++;
      platform.arrivalEnd=end;
      const distance=(eye.x-side*waitingX)**2+(eye.y-platformHeight-1)**2+(eye.z-z)**2;
      if(distance>125**2)continue;
      const elapsed=arrival?.elapsed??-1,close=distance<27**2;
      if(z<turn){
        const phase=phaseAt(seconds,z);
        // Exchange positions along the island and pavement between crossings.
        for(const inbound of [false,true]){
          const pose=accessPose(side,z,seconds,inbound);
          const dt=phase<25?phase+29:phase-31;
          if(!pose.walking && dt>=0 && dt<54){
            const onIsland=phase<25?!inbound:inbound;
            const direction=onIsland?side:-side;
            const along=Math.min(20,dt*1.1);
            pose.z=z+direction*(along-10);
            pose.angle=direction>0?0:Math.PI;
            pose.travel=along;
            pose.walking=along<20;
            if(onIsland)pose.x=side*(28-.7*T.MathUtils.smoothstep(along,0,1.6)*(1-T.MathUtils.smoothstep(along,18.4,20)));
          }
          const trip=Math.floor((seconds+Math.round(z/10)-25)/60);
          draw(pose,id+((trip&1)===Number(inbound)?4:6),false,seconds,close);
        }
      }
      const current=id+platform.exchange*19;
      const boarder=riderPose('boarding',side,z,elapsed);
      if(boarder)draw(boarder,current,false,seconds,close);
      draw(riderPose('waiting',side,z,elapsed),id+8,true,seconds,close);
      const alighter=riderPose('alighting',side,z,elapsed);
      if(alighter)draw(alighter,current+19,false,seconds,close);
    }
    for(const batch of batches){
      batch.visible=batch.count>0;
      if(!batch.visible)continue;
      batch.instanceMatrix.needsUpdate=true;
      batch.instanceColor.needsUpdate=true;
    }
  };
}
