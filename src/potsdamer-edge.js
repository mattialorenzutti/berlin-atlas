// 2026 public space, in the same local metres as the round plaza. The two
// long walks follow the gaps between existing rows in the city tree layer.
export const westWalk=round([[268,1418],[259,1446],[243,1496],[225,1553],[211,1598],[205,1614],[254,1631],[265,1635],[303,1646]],11);
export const eastWalk=round([[337,1409],[325,1440],[301,1517],[281,1581],[264,1635],[282,1640]],8);
export const towerWalk=round([[295,1299],[291,1332],[282,1352],[274,1387],[268,1418]],12);

// A quadratic curve at each bend, without rounding away the actual end points.
function round(points,cut){
  const result=[points[0]];
  for(let i=1;i<points.length-1;i++){
    const [x,z]=points[i];
    const towards=([u,v])=>{
      const f=Math.min(.45,cut/Math.hypot(u-x,v-z));
      return [x+(u-x)*f,z+(v-z)*f];
    };
    const a=towards(points[i-1]),b=towards(points[i+1]);
    for(let j=0;j<=6;j++){
      const t=j/6,s=1-t;
      result.push([s*s*a[0]+2*s*t*x+t*t*b[0],s*s*a[1]+2*s*t*z+t*t*b[1]]);
    }
  }
  result.push(points.at(-1));
  return result;
}
function roundedBed(corners){
  return round([corners.at(-1),...corners,corners[0]],8).slice(1,-1);
}

export function potsdamerEdge({patch,strip},canal){
  const line=(kind,y,path,width)=>strip(kind,y,path.map(([x,z])=>[x,z,width]));
  const bed=(corners,y=.313)=>patch('lawn',y,roundedBed(corners));
  // Run the paving beneath the façades. The edge beyond the last block
  // follows the next street instead of cutting across the public garden.
  patch('stone',.19,[[161,1485],[244,1345],[309,1257],[318,1135],
    [353,1123],[367,1173],[359,1239],[393,1252],[399,1296],
    [367,1306],[383,1354],[435,1391],[447,1444],[409,1502],
    [400,1570],[387,1635],[331,1699],[186,1654],[153,1593]]);
  patch('stone',.24,[[310,1167],[320,1135],[352,1131],[350,1233],
    [368,1315],[389,1372],[318,1422],[258,1422],[256,1326]]);
  patch('stone',.225,[[163,1452],[258,1397],[285,1411],[225,1586],
    [189,1641],[140,1662],[156,1602]]);
  // Main junction. The east arm continues across the entire intersection.
  const spine=round([[338,1107],[330,1209],[336,1268],[343,1339],[373,1374]],16);
  line('street',.336,spine,10);
  // The arterial separates around two existing rows of median trees.
  strip('street',.337,[[364,1374,4],[391,1410,3.2],[414,1440,3.25],[415,1450,4]]);
  strip('street',.338,[[371,1371,4],[395,1400,3],[425,1439,3.15]]);
  bed([[382,1392],[398,1407],[420,1439],[400,1416]],.329);
  strip('street',.342,[[331,1268,7],[377,1263,8],[424,1261,7],[482,1255,6]]);
  strip('street',.325,[[390,1399,5],[437,1394,3],[493,1387,3]]);
  const arterial=round([[417,1447],[385,1530],[375,1566],[361,1611]],10);
  strip('street',.312,[...arterial.map(([x,z])=>[x,z,3.5]),[356,1627,5]]);

  // Bend the canal approach west of the trees. Keep the two alleys
  // pedestrian and let the south path turn along the courtyard frontage.
  const turn=round([[149,1674],[162,1639],[180,1619],[188,1604],[195,1601]],10);
  strip('street',.305,[...canal.slice(0,-1),...turn.map(([x,z],i)=>[x,z,7-i/turn.length*3])]);
  // End the service lane with a turning head and a paved link to the west walk.
  patch('street',.307,Array.from({length:32},(_,i)=>[195+6*Math.cos(i*Math.PI/16),1601+6*Math.sin(i*Math.PI/16)]));
  line('stone',.3,[[195,1601],[209,1601]],3.4);
  const parkTop=round([[268,1418],[272,1408],[342,1396],[369,1378]],9);
  line('street',.309,parkTop,3.6);
  // Continuous walk surface from the north crossing to the stepped wing.
  patch('stone',.28,[[270,1407],[352,1394],[366,1435],[305,1625],[313,1667],
    [204,1638],[183,1617],[208,1553]]);
  bed([[280,1435],[318,1421],[252,1636],[218,1625]]);
  bed([[278,1420],[319,1413],[280,1428]]);
  // This small triangular garden follows the curved avenue and the side
  // street at the foot of the towers, leaving clear walks on all sides.
  bed([[319,1346],[329,1345],[352,1376],[339,1387],[289,1396],[291,1384],[322,1379]]);
  bed([[309,1598],[338,1607],[326,1640],[300,1631]]);
  bed([[301,1533],[311,1511],[304,1540],[288,1586],[283,1585]]);
  for(const route of [westWalk,eastWalk]){
    line('walkBorder',.319,route,3.75);
    line('stone',.323,route,3.45);
  }
  // Approach from the promenade between the towers to the garden.
  line('stone',.36,towerWalk,4.1);
  line('stone',.35,round([[324,1291],[332,1348],[356,1382],[341,1399],[337,1409]],8),3.4);
  line('stone',.34,round([[226,1548],[244,1498],[269,1419],[333,1407],[354,1417]],7),2.7);
  line('stone',.33,round([[277,1585],[304,1594],[346,1606],[363,1610]],6),2.6);

  // Raised crossings share the footway level. Stripes follow the local skew.
  function crossing(x,z,dx,dz,half){
    const k=Math.hypot(dx,dz),u=dx/k,v=dz/k;
    const point=(a,b)=>[x+u*a-v*b,z+v*a+u*b];
    const slab=(kind,y,a,b)=>patch(kind,y,[point(-half,a),point(half,a),point(half,b),point(-half,b)]);
    slab('crossing',.372,-4.9,4.9);
    for(let i=-3;i<=3;i++)slab('mark',.38,i*1.32-.34,i*1.32+.34);
  }
  crossing(270,1409,-.16,1,4.3);
  crossing(342,1396,-.32,1,4.1);
  crossing(338,1288,1,-.12,10.4);
  crossing(301,1271,.12,1,7.9);
  crossing(384,1389,1,-.83,10.3);
}
