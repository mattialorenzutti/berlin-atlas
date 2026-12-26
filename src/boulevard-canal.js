import * as THREE from 'three';
import {inside} from './runder-plan.js';
import {boulevardFlare,boulevardStart,halfRoad,walkEdge} from './tiergarten-plan.js';

// The two exposed reaches tie to the Atlas water surface. The K4 sheet
// confirms the oblique crossing, but gives no section for the planned deck.
const west = [
  [-115,1695,1720],[-92,1707,1731],[-60,1725,1750],[-47,1732,1758]
];
const east = [
  [88,1834,1873],[92,1838,1878],[102,1852,1893]
];
const edges = [
  [[-65.5,1719],[-91.55,boulevardStart],[-91.55,1760]],
  [[91.55,1832],[91.55,1882]]
];

const flareProgress = z => THREE.MathUtils.clamp((z-boulevardFlare)/(boulevardStart-boulevardFlare),0,1);
const deckEdge = z => THREE.MathUtils.lerp(walkEdge,92,flareProgress(z));
const roadEdge = z => THREE.MathUtils.lerp(halfRoad,60,flareProgress(z));
const shores = [west,east].flatMap(reach => [1,2].map(bank => {
  const atWater = reach.map(row => [row[0],row[bank]]);
  const land = atWater.map(([x,z]) => [x,z+(bank===1?-7:7)]);
  return {points:[...atWater,...land.reverse()],atWater};
}));

export function canalFloor(x,z){
  if(z>=1719 && z<=1882 && Math.abs(x)<=deckEdge(z))
    return Math.abs(x)<=roadEdge(z) ? .4 : .46;
  if(shores.some(({points})=>inside(points,x,z)))return .31;
  return null;
}

function closeToSegment(x,z,[a,b],[c,d],radius){
  const dx=c-a,dz=d-b;
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-a-t*dx,z-b-t*dz)<radius;
}

export function canalBarrier(x,z,radius=.35){
  if(z<1688 || z>1902 || Math.abs(x)>117)return false;
  if(edges.some(edge=>edge.slice(1).some((end,i)=>closeToSegment(x,z,edge[i],end,radius+.3))))return true;
  if(Math.abs(x)<=deckEdge(z))return false;
  return shores.some(({atWater})=>
    atWater.slice(1).some((end,i)=>closeToSegment(x,z,atWater[i],end,radius+.24)));
}

export function buildBoulevardCanal({add}){
  function member([x,z],[u,v],width,y,height,shade){
    const geometry=new THREE.BoxGeometry(Math.hypot(u-x,v-z),height,width);
    geometry.rotateY(Math.atan2(z-v,u-x));
    add(geometry,(x+u)/2,y,(z+v)/2,shade);
  }
  for(const {points,atWater} of shores){
    // Keep the quay on the landward side of the retaining edge. The deck
    // sits above the short portions at its two ends.
    const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
    add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2),0,.31,0,.43);
    for(let i=1;i<atWater.length;i++){
      member(atWater[i-1],atWater[i],.55,.08,.46,.68);
    }
  }
  for(const edge of edges){
    for(let i=1;i<edge.length;i++){
      const start=edge[i-1],end=edge[i];
      member(start,end,.7,.18,.54,.68);
      member(start,end,.47,.86,.8,.87);
      member(start,end,.64,1.29,.15,1.07);
    }
  }
}
