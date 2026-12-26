import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {hallBanners} from './hall-banners.js';
import {stationFront} from './sued-plan.js';
import {entrance,parliamentWest,palaceFront} from './square.js';
import {tower} from './army-command.js';

// Interpretive hanging points in the avenue frame. Each pair faces out
// from the facade. Use the same cloth proportions at every scale.
const east=Math.PI/2,west=-east,north=Math.PI;
const mounts=[
  // name, midpoint x, rod height, z, facing, half-span, cloth width, bracket reach
  ['Chancellery',-entrance+.55,35.5,440,east,30.5,6.6,.66],
  ['OKW',entrance-.55,35.5,440,west,30.5,6.6,.66],
  ['Palace',palaceFront+7.9,22.9,282,east,12+216/11,4.6,2.1],
  ['Reichstag extension',parliamentWest-2.22,24.6,80,west,97.4,5.2,.56],
  ['OKH',tower.x,100,tower.z-19.8,north,19.4,7.6,.9],
  ['Soldatenhalle',-80.12,58.9,1261,east,3.5*9.7,3.85,.73],
  ['Südbahnhof',0,52,stationFront-.94,north,36,14.8,1.04]
];

export function avenueBanners(parent,model){
  const group=new T.Group(),pairs=[],rods=[];
  group.name='1942 · avenue banners';
  group.visible=false;
  parent.add(group);
  for(const [name,x,y,z,angle,span,width,reach] of mounts){
    const pair=new T.Group(),scale=width/20;
    pair.name=name+' · banners';
    pair.position.set(x,y,z);
    pair.rotation.y=angle;
    pair.scale.setScalar(scale);
    group.add(pair);
    pairs.push(hallBanners(pair,model,{
      halfSpan:span/scale,top:0,depth:0,phase:z*.007+x*.021,cols:44,rows:32
    }));
    const r=width*.016;
    for(const side of [-1,1]){
      const rod=new T.CylinderGeometry(r,r,width*1.09,10).rotateZ(east);
      rods.push(rod.translate(side*span,0,0).rotateY(angle).translate(x,y,z));
      for(const sign of [-1,1]){
        const bracket=new T.BoxGeometry(r*1.35,r*1.35,reach);
        rods.push(bracket.translate(side*span+sign*width*.42,0,-reach/2).rotateY(angle).translate(x,y,z));
      }
    }
  }
  const bronze=new T.MeshBasicMaterial({color:0x705439});
  bronze.sunlit=new T.MeshStandardMaterial({color:0x81634a,roughness:.58,metalness:.48});
  group.add(new T.Mesh(mergeGeometries(rods),bronze));
  function wind(camera,time,compact){
    if(!group.visible||!time)return false;
    let changed=false;
    for(const pair of pairs)if(pair.wind(camera,time,compact))changed=true;
    return changed;
  }
  return {group,wind};
}
