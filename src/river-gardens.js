// Inferred ground treatment between the fixed quays and the 1942 buildings.
// Coordinates are in the avenue frame. Leave the open reaches above the infill.
import * as T from 'three';
import {pointOnAxis} from './alignment.js';
export const riverMargins=[
  {x:-351,z:-8,w:244,d:344},
  {x:-550,z:-38,w:154,d:200},
  {x:-670,z:45,w:137,d:232},
  {x:-663,z:215,w:82,d:154},
  {x:-651,z:368,w:96,d:178},
  {x:319,z:42,w:124,d:292},
  {x:449,z:61,w:152,d:110}
];
export const lindenRows=[
  [-710,110,-682,70,4],[-665,66,-638,1,6],
  [-582,-99,-496,-100,7],[-495,-97,-447,-119,5],
  [-271,-114,-271,106,13],[-422,-80,-422,106,11],
  [-395,96,-296,96,6],[-395,-78,-296,-78,6],
  [342,-71,342,154,13],[-640,345,-640,422,5]
];
export function riverGardens(land){
  const lawn='#43634c',paving='#bbb29b',edge='#d7d0bb';
  function polygon(points,y,color){
    const shape=new T.Shape(points.map(([u,v])=>{
      const {x,z}=pointOnAxis(v,u);
      return new T.Vector2(x,-z);
    }));
    land.add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),0,y,0,color);
  }
  function rect(a,b,c,d,y,color){polygon([[a,b],[c,b],[c,d],[a,d]],y,color)}
  function walk(a,b,c,d,w=6){
    const k=w/2/Math.hypot(c-a,d-b),x=(d-b)*k,z=(a-c)*k;
    polygon([[a+x,b+z],[c+x,d+z],[c-x,d-z],[a-x,b-z]],.19,paving);
  }
  // Western Spreebogen. Join the north side of the garden wing to the landing.
  polygon([[-231,-177],[-462,-177],[-590,-144],[-636,-108],[-683,-45],[-765,36],[-765,134],
    [-740,173],[-685,178],[-655,199],[-607,160],[-554,160],[-554,223],[-404,223],
    [-404,162],[-231,162]],.084,lawn);
  rect(-454,119,-231,163,.14,paving);
  rect(-258,-171,-231,158,.15,paving);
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
    [-602,445],[-602,366],[-594,366],[-594,221]],.085,lawn);
  // The existing approach at (-708,392) returns along the garden wall.
  path([[-711,393],[-682,390],[-659,390],[-634,375],[-613,375]],12);
  walk(-658,390,-658,426,12);
  rect(-668,420,-648,438,.18,paving);
  rect(-620,260,-604,443,.16,paving);
  path([[-612,267],[-630,280],[-672,333],[-672,410]],6);
  walk(-616,323,-665,323);
  walk(-658,410,-613,410);
  walk(-612,263,-612,249);
  // Parliamentary terrace and a narrow quay along the east return.
  polygon([[231,-97],[340,-97],[383,5],[525,15],[524,98],[382,162],
    [417,268],[379,324],[341,331],[322,328],[216,328],[216,157],[231,157]],.087,lawn);
  rect(231,-42,330,194,.114,paving);
  rect(321,-79,332,282,.155,edge);
  path([[327,-79],[362,-5],[362,255],[326,283]],8);
  path([[362,108],[391,49],[433,32],[497,34],[518,54]],6);
  walk(327,-40,346,-40);
  walk(327,-79,240,-79);
  walk(327,281,319,281);
  walk(327,181,372,181);
  for(const [a,b,c,d,count] of lindenRows)for(let i=0;i<count;i++){
    const t=i/(count-1),{x,z}=pointOnAxis(b+(d-b)*t,a+(c-a)*t);
    land.add(new T.CylinderGeometry(.21,.31,4,7),x,2,z,'#655541');
    land.add(new T.IcosahedronGeometry(1,1).scale(3.8,5.1,3.8),x,7.3,z,i%3?'#547948':'#69864e');
  }
}
