import {tourismPassage,tourismSegments} from './tourism.js';
// Local metres in the Hall frame. The plaza stays on the Atlas axis.
// The dark outlines and light courts are read from the Ullstein plan.
// The arc, setbacks, storey heights and small returns are estimates.
import {RUNDER_PLATZ} from './alignment.js';

export function arc(radius,from,to,steps){
  return Array.from({length:steps+1},(_,i)=>{
    const a=(from+(to-from)*i/steps)*Math.PI/180;
    return [radius*Math.cos(a),RUNDER_PLATZ.z+radius*Math.sin(a)];
  });
}

// Keep solid material to the left of each directed edge in (x,z).
function orient(points,hole){
  const area=points.reduce((sum,[x,z],i)=>{
    const [u,v]=points[(i+1)%points.length];
    return sum+x*v-z*u;
  },0);
  return (area<0)===hole?points:points.reverse();
}
export function block(name,h,outline,...courts){
  const outer=orient(outline,false);
  const xs=outer.map(p=>p[0]),zs=outer.map(p=>p[1]);
  const bounds=[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  return {name,h,outer,holes:courts.map(p=>orient(p,true)),bounds};
}
const radius=RUNDER_PLATZ.r+5;
// KS 3721, Kuo figs. 69–70. Keep the Atlas street line while fitting
// two lateral courts and a smaller rear light court to this parcel.
const halfAngle=26,span=halfAngle*Math.PI/180*radius;
export const allianzPlan={
  radius,span,pitch:span/11.5,segments:46,depth:4.8,pier:1.3,
  bays:Array.from({length:21},(_,i)=>i-10).map(i=>i+(Math.abs(i)>1?Math.sign(i)*.5:0))
};
const allianz=block('East crescent',32,
  [...arc(radius,halfAngle,-halfAngle,allianzPlan.segments),[124,1459],[132,1467],
   [115,1486],[120,1498],[148,1498],[189,1516],[155,1609],[144,1615]],
  [[126,1503],[143,1503],[151,1508],[151,1517],[128,1517],[122,1510]],
  [[154,1522],[168,1522],[172,1531],[169,1541],[154,1541]],
  [[129,1552],[151,1552],[155,1561],[144,1591],[118,1575],[120,1559]]);
allianz.arcade=allianzPlan;

// Local u measures arc length along the facade. The pavement continues
// behind the piers. Only the front 1.3 m carries the arch and its plinths.
function underArcade(x,z,w,d){
  const {depth,pier,bays,pitch}=allianzPlan;
  const r=Math.hypot(x,z-RUNDER_PLATZ.z);
  const u=radius*Math.atan2(z-RUNDER_PLATZ.z,x);
  const edge=Math.hypot(w,d);
  if(r+edge>=radius+depth-.35 || Math.abs(u)+edge>=span-.6)return false;
  return r-edge>radius+pier || bays.some(i=>Math.abs(u-i*pitch)+edge<1.42);
}
export const runderBlocks=[
  // Open forecourt and the short pentagonal return on the NW diagonal.
  block('West forecourt',28,
    [[-103,1152],[-48,1152],[-48,1176],[-86,1176],[-86,1346],[-48,1346],
     [-48,1431],[-68,1444],[-103,1415]],
    [[-89,1370],[-62,1370],[-62,1420],[-70,1425],[-89,1409]]),
  // Stepped inner frontage. The diagonal cuts through the last two courts.
  block('Northeast range',36,
    [[47,1142],[154,1142],[154,1212],[145,1244],[125,1249],[125,1293],
     [149,1293],[149,1305],[209,1305],[222,1322],[70,1444],[47,1431],
     [47,1363],[57,1363],[57,1184],[47,1184]],
    [[84,1163],[112,1163],[112,1215],[84,1215]],
    [[78,1231],[124,1231],[124,1239],[78,1239]],
    [[78,1297],[123,1297],[123,1309],[78,1309]],
    [[78,1326],[121,1326],[121,1358],[78,1358]],
    [[143,1323],[159,1323],[159,1340],[143,1353]],
    [[65,1387],[111,1387],[87,1406]]),
  block('East return',30,[[154,1142],[310,1142],[310,1164],[230,1164],
    [230,1187],[208,1177],[208,1164],[154,1164]]),
  block('West crescent',32,
    [[-183,1434],[-156,1434],...arc(radius,206,154,tourismSegments),[-157,1627],[-183,1627],
     [-183,1592],[-176,1592],[-176,1474],[-183,1474]],
    [[-168,1448],[-157,1448],[-144,1459],[-152,1467],[-168,1467]],
    [[-160,1480],[-144,1473],[-121,1490],[-124,1504],[-160,1504]],
    [[-160,1554],[-122,1554],[-118,1570],[-134,1582],[-160,1570]],
    [[-168,1588],[-152,1588],[-145,1597],[-155,1609],[-168,1609]]),
  allianz,
  block('Southwest corner',32,
    [[-47,1630],[-69,1616],[-129,1664],[-124,1674],[-87,1689],[-47,1689]]),
  block('Southeast corner',32,
    [[47,1630],[69,1616],[131,1672],[120,1710],[96,1710],[96,1690],[47,1690]],
    [[62,1640],[69,1635],[89,1651],[62,1664]],
    [[98,1670],[107,1662],[119,1673],[114,1692],[98,1692]]),
  // The short, angled closing wing on the far side of the eastern street.
  block('East island',26,
    [[168,1661],[177,1634],[206,1642],[203,1651],[301,1676],[305,1664],
     [323,1669],[314,1697]]),
  // The two street fronts south of the divided road. Only the central
  // yards are completely enclosed by the dark proposed wings.
  block('Long court',29,
    [[154,1695],[303,1732],[294,1760],[287,1758],[291,1748],[265,1742],
     [230,1850],[254,1861],[257,1855],[264,1858],[258,1878],[120,1813],
     [120,1789],[132,1794],[130,1800],[161,1813],[190,1722],[158,1715],
     [156,1720],[146,1718]],
    [[205,1726],[248,1737],[214,1841],[178,1823]]),
  block('Eastern court',28,
    [[333,1739],[466,1771],[451,1820],[442,1817],[450,1788],[415,1779],
     [381,1874],[326,1852],[355,1764],[340,1760],[334,1779],[320,1775]],
    [[372,1766],[397,1772],[372,1850],[347,1840]])
];

// Lower, grey fabric visible between the black project outlines.
// These are aggregate envelopes, excluded from the proposed-complex count.
export const runderContext=[
  block('Potsdamer frontage',20,
    [[134,1279],[160,1228],[177,1215],[283,1260],[288,1277],[234,1319],
     [211,1296],[202,1284],[188,1292],[157,1292]],
    [[151,1268],[164,1243],[191,1254],[179,1278]],
    [[196,1267],[208,1240],[220,1246],[207,1274]],
    [[229,1286],[241,1261],[264,1273],[243,1291]]),
  block('Triangular parcel',21,
    [[124,1489],[138,1470],[130,1458],[241,1371],[191,1507],[153,1489]],
    [[149,1464],[165,1451],[181,1464],[171,1478],[147,1478]],
    [[178,1440],[196,1426],[205,1438],[198,1458]],
    [[205,1417],[222,1403],[214,1426]]),
  // Smaller buildings along the outer edges, leaving open side courts.
  block('West side houses',18,
    [[146,1721],[174,1728],[169,1739],[156,1736],[154,1742],[175,1749],
     [173,1755],[148,1749],[146,1754],[166,1760],[157,1786],[145,1783],
     [141,1791],[122,1784]]),
  block('East side houses',19,
    [[274,1763],[294,1765],[266,1854],[246,1854],[250,1846],[257,1845],
     [266,1815],[255,1810],[263,1789],[270,1792],[272,1782],[266,1780]]),
  block('Eastern side houses',19,
    [[320,1779],[338,1784],[331,1806],[337,1808],[324,1848],[311,1843],
     [307,1855],[319,1860],[314,1877],[288,1863]]),
  block('Canal return',18,
    [[282,1888],[288,1867],[314,1880],[315,1888],[349,1901],[349,1886],
     [376,1896],[376,1911],[395,1918],[402,1891],[392,1887],[399,1867],
     [412,1870],[428,1826],[418,1822],[421,1810],[440,1816],[439,1821],
     [449,1825],[409,1950]],
    [[298,1878],[307,1883],[304,1890],[295,1886]],
    [[357,1896],[368,1900],[365,1909],[354,1905]],
    [[406,1876],[416,1879],[413,1887],[404,1884]])
];
// The 2026 study keeps the corner on the ring but yields the rest of the
// northeast parcel to the contemporary city and its two cross streets.
export const corner2026=block('Potsdamer corner',29,
  [[47,1344],[86,1338],[97,1416],[70,1444],[47,1431]],
  [[61,1359],[74,1357],[81,1410],[69,1422],[61,1417]]);
for(const p of [...runderBlocks,...runderContext]){
  if(['Northeast range','East return','Potsdamer frontage','Triangular parcel'].includes(p.name))p.year=1942;
}
corner2026.year=2026;
export const parcels=[...runderBlocks,...runderContext,corner2026];

export function inside(points,x,z){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}

// A walking point can stand in a court. Replacement of present-day
// volumes includes the courts and checks the full extent of each volume.
export function runderConflict(x,z,w=0,d=0,walking=false,modern=false){
  return parcelConflict(parcels,x,z,w,d,walking,modern);
}
export function parcelConflict(lots,x,z,w,d,walking,modern){
  for(const {bounds:[l,r,t,b],outer,holes,year,arcade,name} of lots){
    if(year && year!==(modern?2026:1942))continue;
    if(x+w<l || x-w>r || z+d<t || z-d>b)continue;
    if(walking && name==='West crescent' && tourismPassage(x,z,w,d))continue;
    if(walking && arcade && underArcade(x,z,w,d))continue;
    if(inside(outer,x,z) && (!walking || !holes.some(p=>inside(p,x,z))))return true;
    // Separating axes of the segment and the box, also for thin corners.
    for(const ring of walking?[outer,...holes]:[outer]){
      for(let i=0;i<ring.length;i++){
        const [a,b]=ring[i],[c,e]=ring[(i+1)%ring.length];
        if(x+w<Math.min(a,c)||x-w>Math.max(a,c)||z+d<Math.min(b,e)||z-d>Math.max(b,e))continue;
        const dx=c-a,dz=e-b;
        if(Math.abs((x-a)*dz-(z-b)*dx)<=w*Math.abs(dz)+d*Math.abs(dx))return true;
      }
    }
  }
  return false;
}
