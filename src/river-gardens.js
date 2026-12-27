// Inferred ground treatment between the fixed quays and the 1942 buildings.
// Coordinates are in the avenue frame. Leave the open reaches above the infill.
import * as T from 'three';
import {AXIS_ANGLE,AXIS_ORIGIN} from './alignment.js';
import {inside} from './runder-plan.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {meadowFinish} from './meadow.js';
import {sidewalkFinish,surface} from './street.js';
export const riverMargins=[
  {x:-351,z:-8,w:244,d:344},
  {x:-550,z:-38,w:154,d:200},
  {x:-670,z:45,w:137,d:232},
  {x:-663,z:215,w:82,d:154},
  {x:-651,z:368,w:96,d:178},
  {x:319,z:42,w:124,d:292},
  {x:449,z:61,w:152,d:110}
];
const eastRow=[342,-71,342,154,13];
export const lindenRows=[
  [-710,110,-682,70,4],[-665,66,-638,1,6],
  [-582,-99,-496,-100,7],[-495,-97,-447,-119,5],
  [-271,-114,-271,106,13],[-422,-80,-422,106,11],
  [-395,96,-296,96,6],[-395,-78,-296,-78,6],
  eastRow,[-640,345,-640,422,5]
];
// All site coordinates are in the avenue frame. Rendered trunks, planting
// pits and collision tests read exactly the same list.
export const riverSites=lindenRows.flatMap((line,row)=>{
  const [a,b,c,d,n]=line;
  return Array.from({length:n},(_,i)=>{
    const t=i/(n-1),x=a+(c-a)*t,z=b+(d-b)*t;
    const east=line===eastRow;
    return {x,z,row,i,east,base:east ? .087 : z>300 ? .085 : .084};
  });
});

function gardenPlan(){
  const lawns=[],paths=[];
  function polygon(points,y,batch){
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    batch.push({points,y,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...zs),bottom:Math.max(...zs)});
  }
  function rect(a,b,c,d,y,batch){polygon([[a,b],[c,b],[c,d],[a,d]],y,batch)}
  function walk(a,b,c,d,w=6){
    const length=Math.hypot(c-a,d-b),dx=(c-a)/length,dz=(d-b)/length,r=w/2;
    const point=(s,u)=>[a+s*dx+u*dz,b+s*dz-u*dx];
    function strip(start,end,lo,hi){
      if(end-start<.001 || hi-lo<.001)return;
      polygon([point(start,lo),point(start,hi),point(end,hi),point(end,lo)],.19,paths);
    }
    // Cut 2 m square planting pits in path coordinates. If the trunk is
    // near an edge, leave a notch open to the lawn instead of a hole
    // extending beyond the polygon. All pieces share one paving batch.
    const pits=[];
    for(const {x,z} of riverSites){
      const s=(x-a)*dx+(z-b)*dz,u=(x-a)*dz-(z-b)*dx;
      if(s>=0 && s<=length && Math.abs(u)<=r)pits.push({s,u});
    }
    let start=0;
    for(const {s,u} of pits.sort((p,q)=>p.s-q.s)){
      const left=Math.max(start,s-1),right=Math.min(length,s+1);
      strip(start,left,-r,r);
      strip(left,right,-r,u-1);
      strip(left,right,u+1,r);
      start=right;
    }
    strip(start,length,-r,r);
  }
  // Western Spreebogen. Join the north side of the garden wing to the landing.
  polygon([[-231,-177],[-462,-177],[-590,-144],[-636,-108],[-683,-45],[-765,36],[-765,134],
    [-740,173],[-685,178],[-655,199],[-607,160],[-554,160],[-554,223],[-404,223],
    [-404,162],[-231,162]],.084,lawns);
  rect(-454,119,-231,163,.14,paths);
  rect(-258,-171,-231,158,.15,paths);
  for(const x of [-434,-259])walk(x,-147,x,127,9);
  for(const z of [-92,110])walk(-438,z,-255,z,9);
  for(const z of [-40,58])walk(-430,z,-260,z,4);
  walk(-350,-91,-350,116,7);
  function path(points,w){
    for(let i=1;i<points.length;i++)walk(...points[i-1],...points[i],w);
  }
  path([[-259,-91],[-259,-149],[-434,-149],[-434,-92]],6);
  path([[-434,-92],[-481,-72],[-539,-68],[-590,-65],[-627,-15],[-651,62],[-684,130],[-722,158],[-765,158],[-794,177]],6);
  path([[-434,110],[-454,93],[-463,28],[-485,-31],[-539,-68]],6);
  path([[-539,-68],[-539,-138],[-538,-190]],6);
  path([[-684,130],[-735,130],[-727,61],[-679,-12],[-607,-109],[-539,-138]],6);
  walk(-435,109,-456,109);
  path([[-435,150],[-444,174],[-559,174],[-559,217],[-612,260]],5);
  // Keep the modern road outside the west range and turn it south before
  // the walls. Only cover land on the garden side of the converging banks.
  polygon([[-604,217],[-623,242],[-660,286],[-701,326],[-701,445],
    [-602,445],[-602,366],[-594,366],[-594,221]],.085,lawns);
  // The existing approach at (-708,392) returns along the garden wall.
  path([[-711,393],[-682,390],[-659,390],[-634,375],[-613,375]],12);
  walk(-658,390,-658,426,12);
  rect(-668,420,-648,438,.18,paths);
  rect(-620,260,-604,443,.16,paths);
  path([[-612,267],[-630,280],[-672,333],[-672,410]],6);
  walk(-616,323,-665,323);
  walk(-658,410,-613,410);
  walk(-612,263,-612,249);
  // Parliamentary terrace and a narrow quay along the east return.
  polygon([[231,-97],[340,-97],[383,5],[525,15],[524,98],[382,162],
    [417,268],[379,324],[341,331],[322,328],[216,328],[216,157],[231,157]],.087,lawns);
  rect(231,-42,330,194,.114,paths);
  rect(321,-79,332,282,.155,paths);
  path([[327,-79],[362,-5],[362,255],[326,283]],8);
  path([[362,108],[391,49],[433,32],[497,34],[518,54]],6);
  walk(327,-40,346,-40);
  walk(327,-79,240,-79);
  walk(327,281,319,281);
  walk(327,181,372,181);
  return {lawns,paths};
}

const {lawns,paths}=gardenPlan();
const surfaces=[...paths,...lawns].sort((a,b)=>b.y-a.y);
const banks=[false,true].map(east=>{
  const pieces=surfaces.filter(p=>(p.left>0)===east);
  return {
    left:Math.min(...pieces.map(p=>p.left)),right:Math.max(...pieces.map(p=>p.right)),
    top:Math.min(...pieces.map(p=>p.top)),bottom:Math.max(...pieces.map(p=>p.bottom)),pieces
  };
});
function inBounds(p,x,z){
  return x>=p.left && x<=p.right && z>=p.top && z<=p.bottom;
}
// Intersect the same cut strips as the visible paving, highest first.
export function gardenFloor(x,z){
  const bank=banks[x>0?1:0];
  if(!inBounds(bank,x,z))return 0;
  for(const p of bank.pieces)if(inBounds(p,x,z) && inside(p.points,x,z))return p.y;
  return 0;
}

export function riverGardens(parent){
  function geometry({points,y}){
    const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    // Keep the same stone courses and grass texels on both banks.
    const g=new T.ShapeGeometry(shape).rotateX(-Math.PI/2);
    return g.rotateY(AXIS_ANGLE).translate(AXIS_ORIGIN.x,y,AXIS_ORIGIN.z);
  }
  const grain=surface('stone');
  grain.repeat.set(.25,-.25);
  const pieces=[];
  function add(name,geometry,color,detail){
    const flat=new T.MeshBasicMaterial({color});
    const mesh=new T.Mesh(geometry,flat);
    mesh.name='Spree · '+name;
    mesh.userData.noSunCast=true;
    parent.add(mesh);
    pieces.push({mesh,flat,detail});
  }
  add('garden lawn',mergeGeometries(lawns.map(geometry)),0x43634c,meadowFinish(0x43634c,0x57774e));
  add('terrace',mergeGeometries(paths.map(geometry)),0xbbb29b,sidewalkFinish(0xd2c7ad,grain));
  return {setMaterials(enabled){
    for(const {mesh,flat,detail} of pieces)mesh.material=enabled?detail:flat;
  }};
}
