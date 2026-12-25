// Only walk the open transverse path. Shorten each route before a standing
// group, and keep adjacent walkers in their own half of a shared gap.
export function promenadeRoute(person,people,id){
  if(person.pose!=='walk' || Math.abs(person.z-281)>6.9 || Math.abs(Math.sin(person.angle))<.9)return;
  let radius=4;
  for(const other of people){
    if(person===other || Math.abs(person.z-other.z)>.52)continue;
    radius=Math.min(radius,(Math.abs(person.x-other.x)-.65)*.5);
  }
  if(radius<1.2)return;
  return {radius,phase:id*2.713,speed:.89+.22*(id%7)/6};
}

export function walkingPose(route,seconds){
  const {radius,speed,phase}=route;
  const travel=2*radius/speed,turn=.84,half=travel+turn;
  const elapsed=seconds+phase,leg=Math.floor(elapsed/half);
  const t=elapsed-leg*half,progress=Math.min(t/travel,1);
  const u=Math.max(0,(t-travel)/turn),ease=u*u*(3-2*u);
  const angle=Math.PI*((leg%2)+ease);
  const cycle=2*Math.PI*progress*Math.round(radius/.57);
  const weight=Math.min(1,t*4,Math.max(0,travel-t)*4);
  return {
    offset:(2*progress-1)*radius*(leg%2?-1:1),
    cosine:Math.cos(angle),sine:Math.sin(angle),
    step:.27*Math.sin(cycle)*weight,
    lift:Math.cos(cycle)*weight,
    bob:.028*Math.sin(cycle)**2*weight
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
  const direction=Math.sign(person.angle);
  const sin=pose.cosine*direction,cos=-pose.sine*direction;
  const cx=person.x+direction*pose.offset;
  const a=Math.cos(person.angle),b=Math.sin(person.angle);
  const turnCos=cos*a+sin*b,turnSin=sin*a-cos*b;
  for(let i=0,j=part.offset;i<local.length;i+=3,j+=3){
    const h=local[i+1],limb=limbs[i/3],leg=Math.abs(limb)===1;
    const weight=leg?Math.min(1,Math.max(0,(.94-h)/.81)):0;
    const arm=Math.abs(limb)===2?Math.min(.82,Math.max(0,(1.38-h)*1.8)):0;
    const lift=Math.max(0,limb*pose.lift)*weight;
    const u=local[i],v=local[i+2]+limb*(weight-arm*.5)*pose.step+.07*lift*(1-weight);
    packed[j]=Math.round(part.normals[i]*turnCos+part.normals[i+2]*turnSin);
    packed[j+2]=Math.round(part.normals[i+2]*turnCos-part.normals[i]*turnSin);
    buffer[j]=cx+u*cos+v*sin;
    buffer[j+1]=person.base+(h+pose.bob*(1-weight)+.095*lift)*height;
    buffer[j+2]=person.z+v*cos-u*sin;
  }
}
