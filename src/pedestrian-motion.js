// Advance the gait by distance covered, not by the rendering frame rate.
// Ease to planted feet and a slight breathing motion at each stop.
export function walkingPose(actor,time){
  const weight=Math.min(1,actor.speed/.92);
  const cycle=actor.phase;
  const rest=Math.sin(time*1.85+actor.id);
  const partner=actor.group.members.find(p=>p!==actor);
  const look=Math.sin(time*.83+actor.id)*.1;
  const glance=partner?Math.max(0,Math.sin(.73*time+actor.id)-.56)*.95:0;
  const gaze=look+(partner===actor.group.members[0]?-glance:glance);
  // A linear stance segment keeps the planted foot on the same paving
  // stone. Round off the swing near toe-off and heel strike.
  const stance=actor.stride*Math.asin(Math.sin(cycle))/(2*Math.PI);
  const step=stance*.84+.16*.26*Math.sin(cycle);
  return {
    x:actor.x,z:actor.z,base:actor.base??(Math.abs(actor.z-281)<9.5 ? .54 : .52),
    cosine:Math.cos(actor.angle),sine:Math.sin(actor.angle),
    step:step*weight+.033*(1-weight),
    gazeSin:Math.sin(gaze),gazeCos:Math.cos(gaze),
    twist:step*weight*.34,
    sway:.018*Math.cos(cycle)*weight+.009*rest*(1-weight),
    lift:Math.cos(cycle)*weight,
    bob:.025*Math.cos(cycle)**2*weight+.004*rest*(1-weight)
  };
}

// Prepare local rest coordinates once. Each limb keeps its own sign even
// where a shoe or sleeve crosses the body's centreline.
export function gaitVertices(person,positions,limbs,height,stride){
  const local=new Float32Array(positions.length);
  const c=Math.cos(person.angle),s=Math.sin(person.angle);
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i]-person.x,z=positions[i+2]-person.z;
    const h=(positions[i+1]-person.base)/height;
    const limb=limbs[i/3];
    const leg=Math.min(1,Math.max(0,(.94-h)/.81));
    const arm=Math.min(.82,Math.max(0,(1.38-h)*1.8));
    const swing=Math.abs(limb)===1?limb*leg:-limb*.5*arm;
    local[i]=x*c-z*s;
    local[i+1]=h;
    local[i+2]=x*s+z*c-swing*stride;
  }
  return {local,limbs,height};
}

export function moveFigure(buffer,packed,part,person,pose){
  const {local,limbs,height}=part.gait;
  const {sine:sin,cosine:cos}=pose;
  const a=Math.cos(person.angle),b=Math.sin(person.angle);
  const turnCos=cos*a+sin*b,turnSin=sin*a-cos*b;
  const chestCos=Math.cos(pose.twist),chestSin=Math.sin(pose.twist);
  const detailed=part.detailed;
  for(let i=0,j=part.offset;i<local.length;i+=3,j+=3){
    const h=local[i+1],limb=limbs[i/3],leg=Math.abs(limb)===1;
    const weight=leg?Math.min(1,Math.max(0,(.94-h)/.81)):0;
    const arm=Math.abs(limb)===2?Math.min(.82,Math.max(0,(1.38-h)*1.8)):0;
    const lift=Math.max(0,limb*pose.lift)*weight;
    let u=local[i],v=local[i+2]+limb*(weight-arm*.5)*pose.step+.07*lift*(1-weight);
    let nx=part.normals[i],nz=part.normals[i+2],rise=0;
    if(detailed && leg){
      // Bend the knee forward and roll the heel up before toe-off.
      const swing=Math.max(0,limb*pose.lift);
      const knee=Math.max(0,1-Math.abs(h-.46)/.38);
      v+=.092*knee*swing;
      if(h<.17)rise=(.06-local[i+2])*.32*swing;
    }else if(detailed && h>1 && h<1.52){
      // Counter-rotate the shoulder girdle against the advancing hip.
      const mix=Math.min(1,(h-1)*3,(1.52-h)*12);
      const dx=u*(chestCos-1)+v*chestSin;
      v+=mix*(v*(chestCos-1)-u*chestSin);
      u+=mix*dx;
      const dn=nx*(chestCos-1)+nz*chestSin;
      nz+=mix*(nz*(chestCos-1)-nx*chestSin);
      nx+=mix*dn;
    }
    if(h>1.46){
      const blend=Math.min(1,(h-1.46)*12);
      const dn=nx*(pose.gazeCos-1)+nz*pose.gazeSin;
      nz+=blend*(nz*(pose.gazeCos-1)-nx*pose.gazeSin);
      nx+=blend*dn;
      const forward=v-.046;
      const side=u*pose.gazeCos+forward*pose.gazeSin;
      v+=blend*(forward*(pose.gazeCos-1)-u*pose.gazeSin);
      u+=blend*(side-u);
    }
    u+=pose.sway*Math.min(1,h);
    packed[j]=Math.round(nx*turnCos+nz*turnSin);
    packed[j+2]=Math.round(nz*turnCos-nx*turnSin);
    buffer[j]=pose.x+u*cos+v*sin;
    buffer[j+1]=pose.base+(h+pose.bob*Math.min(1,h)*(1-weight)+.076*lift+rise)*height;
    buffer[j+2]=pose.z+v*cos-u*sin;
  }
}
