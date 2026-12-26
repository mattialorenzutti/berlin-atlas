import * as T from 'three';

// An interpretive quadriga in the local frame of Apollo's staircase.
// Each station specifies x, y, z, sagittal radius and transverse radius.
// Interpolating sections along the limbs keeps the knee, fetlock and hoof
// in one contour without a ball joint at every change in direction.
function cast(stations,sides=10){
  const points=[],uv=[],indices=[];
  for(let i=0;i<stations.length;i++){
    const [x,y,z,r,w]=stations[i];
    const a=stations[Math.max(0,i-1)],b=stations[Math.min(i+1,stations.length-1)];
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const u=-Math.sin(angle),v=Math.cos(angle);
    for(let j=0;j<sides;j++){
      const t=j*2*Math.PI/sides,d=r*Math.cos(t);
      points.push(x+d*u,y+d*v,z+w*Math.sin(t));
      uv.push(j/sides,i/(stations.length-1));
      const k=i*sides+j,l=i*sides+(j+1)%sides;
      if(i)indices.push(k-sides,l-sides,k,k,l-sides,l);
    }
  }
  const end=(stations.length-1)*sides;
  for(let j=1;j<sides-1;j++)indices.push(0,j+1,j,end,end+j,end+j+1);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function chariotHorses(bronze,gilt){
  for(const z of [-4.65,-1.55,1.55,4.65]){
    const x=1.2-Math.abs(z)*.36,outer=Math.abs(z)>3,lead=Math.sign(z)*(outer?-1:1);
    const put=(g,target=bronze)=>target.push(g.translate(x,0,z));
    const form=(stations,sides)=>put(cast(stations,sides));
    const oval=(u,y,v,a,b,c,angle=0,target=bronze)=>put(
      new T.SphereGeometry(1,10,7).scale(a,b,c).rotateZ(angle).translate(u,y,v),target);
    function cord(path,radius,target=gilt){
      const line=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
      put(new T.TubeGeometry(line,path.length*2,radius,5,false),target);
    }

    // Croup, narrowing flank, ribs and raised chest.
    form([[-2.54,5.05,0,.18,.2],[-2.34,5.15,0,.69,.72],[-1.87,5.27,0,1.04,.94],
      [-1.41,5.39,0,1,.89],[-.95,5.48,0,.86,.77],[-.42,5.61,0,1.02,.88],
      [.15,5.76,0,1.13,.96],[.73,6.01,0,1.2,.92],[1.23,6.29,0,1.19,.87],
      [1.74,6.52,0,.91,.68],[2,6.69,0,.42,.38]],16);
    form([[.85,6.05,0,.91,.76],[1.23,6.73,0,1.03,.79],[1.48,7.42,0,.9,.67],
      [1.53,8.04,0,.81,.57],[1.66,8.64,0,.73,.52],[1.97,9.09,0,.62,.47],
      [2.37,9.36,0,.42,.39]],14);
    // Poll, cheekbone, nasal bridge, flared muzzle and lower lip.
    form([[1.8,9.34,0,.27,.37],[2.13,9.32,0,.62,.55],[2.47,9.17,0,.68,.54],
      [2.78,8.93,0,.52,.42],[3.03,8.63,0,.39,.32],[3.32,8.3,0,.33,.3],
      [3.48,8.09,0,.39,.38],[3.61,7.93,0,.28,.32],[3.67,7.85,0,.16,.21]],14);
    oval(3.34,7.84,0,.34,.17,.28,-.66);
    for(const s of [-1,1]){
      const v=s*.55;
      form([[2.1,9.68,s*.29,.19,.14],[2.09,9.98,s*.32,.19,.13],
        [2.13+s*.08,10.25,s*.39,.13,.08],[2.24+s*.12,10.55,s*.42,.015,.016]],8);
      oval(2.28,8.99,s*.36,.46,.5,.235,-.3);
      oval(2.79,9.26,s*.43,.13,.109,.08,-.4);
      oval(2.76,9.37,s*.41,.225,.068,.078,-.27);
      oval(3.52,8.18,s*.326,.154,.078,.066,-.78);
      // Thin eyelids, flared nostril rim and folded ear cartilage are cast in bronze.
      cord([[2.69,9.23,s*.475],[2.79,9.19,s*.512],[2.9,9.23,s*.462]],.024,bronze);
      cord([[3.43,8.15,s*.361],[3.53,8.11,s*.403],[3.61,8.16,s*.347]],.031,bronze);
      cord([[2.04,9.82,s*.356],[2.09+s*.08,10.18,s*.444],[2.22+s*.12,10.46,s*.441]],.037,bronze);
      // A far and a near foreleg alternate between reaching and folding.
      const reach=s===lead,step=reach ? .23 : -.19;
      const knee=reach?3.11:2.64,lift=reach?(outer ? .03 : .31):-.23;
      const fetlock=reach?3.16:1.89;
      form([[1.01,6.98,v,.42,.29],[1.3,6.47,v,.67,.42],[1.51,5.91,v,.51,.33],
        [1.77,5.67,v,.36,.31],[2.18,5.73+lift*.5,v,.32,.25],
        [knee-.2,5.76+lift,v,.17,.16],[knee,5.7+lift,v,.22,.21],
        [knee+.04,5.49+lift,v,.18,.18],[(knee+fetlock)/2,5.03+lift,v,.13,.14],
        [fetlock,4.65+lift,v,.18,.18],[fetlock+.04,4.44+lift,v,.14,.15]]);
      form([[fetlock,4.53+lift,v,.15,.15],[fetlock+.04,4.36+lift,v,.23,.2],
        [fetlock+.09,4.08+lift,v,.26,.23],[fetlock+.09,4.04+lift,v,.19,.19]],8);

      // Both hind feet bear weight on the top step at y=2.75.
      const foot=-1.96+step;
      form([[-1.71,5.88,v,.42,.25],[-1.67,5.37,v,.73,.46],[-1.55,4.98,v,.66,.42],
        [-1.27,4.6,v,.42,.33],[-1.47,4.32,v,.34,.25],[-2.08+step,3.96,v,.21,.17],
        [-2.25+step,3.84,v,.23,.2],[-2.19+step,3.62,v,.17,.15],
        [foot-.11,3.29,v,.14,.14],[foot-.06,3.18,v,.19,.18],[foot,3.03,v,.14,.14]]);
      form([[foot,3.12,v,.14,.16],[foot+.045,3,v,.215,.21],
        [foot+.1,2.85,v,.28,.24],[foot+.1,2.75,v,.29,.25]],10);

      // Bit, cheek strap, browband and breast collar with raised bosses.
      cord([[2.01,9.76,s*.27],[2.2,9.44,s*.54],[2.47,9.05,s*.61],
        [2.84,8.67,s*.47],[3.28,8.12,s*.36]],.045);
      cord([[2.19,9.51,s*.55],[2.72,9.61,s*.38],[2.91,9.7,0]],.053);
      cord([[3.08,8.06,s*.15],[3.29,8.31,s*.39],[3.5,8.45,s*.32],[3.61,8.58,0]],.052);
      put(new T.TorusGeometry(.13,.032,5,12).translate(3.23,8.12,s*.36),gilt);
      cord([[.68,6.78,s*.7],[1.11,6.84,s*.91],[1.68,6.94,s*.86],
        [2.19,6.98,s*.56],[2.37,7.05,0]],.086);
      oval(1.28,6.89,s*.917,.17,.17,.061,0,gilt);
      cord([[.26,6.97,0],[.36,6.68,s*.68],[.54,5.94,s*.97],
        [.81,5.07,s*.67],[.92,4.82,0]],.063);
    }
    oval(2.37,7.05,0,.1,.21,.21,0,gilt);
    // Swept locks follow the outer crest. The inner tails turn outwards
    // at the wheels, keeping the central chariot clear.
    for(let i=0;i<8;i++){
      const t=i/7,u=.71+1.28*t**3,y=7.65+2.03*t;
      form([[u+.14,y-.12,0,.21,.24],[u-.18,y+.12,lead*.09,.22,.215],
        [u-.54,y+.1,lead*.17,.165,.12],[u-.91,y-.13,lead*.23,.095,.07],
        [u-1.13,y-.42+.1*Math.sin(i*3),lead*.32,.015,.01]],7);
    }
    const swing=Math.sign(z);
    for(const k of [-1,0,1]){
      form([[-2.18,5.61,0,.19,.16],[-2.64,5.34,swing*.16,.26,.24],
        [-3.04,4.99,swing*.43+k*.14,.28,.2],[-3.35,4.49,swing*.85+k*.2,.26,.22],
        [-3.51,4.18+k*.11,swing*1.12+k*.26,.19,.14],
        [-3.92,3.95+k*.21,swing*1.21+k*.26,.13,.09],
        [-4.33,4.02+k*.28,swing*1.27+k*.28,.015,.01]],8);
    }
  }
}
