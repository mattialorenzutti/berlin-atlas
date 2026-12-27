// Local planting studies, separate from measured municipal instances.
// The 60 m buffers inform the groupings, not the position of each trunk.
// The historic planting is illustrative and never reads present-day records.
import {surfaceHeight} from './tiergarten-plan.js';

// On the east side of the crossing the lindens give way to mature oaks,
// then to mixed groups. Break up the silhouette without moving the trunks.
const parkKinds={
  Tilia:{height:.83,width:.79},
  Quercus:{height:1.42,width:1.11},
  Fagus:{height:1.34,width:1.06},
  Carpinus:{height:1.07,width:.82},
  Acer:{height:1.48,width:1.03}
};
const clusters=['Fagus','Acer','Acer','Carpinus','Fagus','Quercus','Carpinus','Acer','Fagus'];
export function eastPlanting(x,z){
  if(x<45 || x>165 || z<490 || z>904)return;
  const base=surfaceHeight(x,z)+.06-.012;
  const genus=z<588?'Tilia':z<638?'Quercus':
    clusters[(Math.floor(x/15)*7+Math.floor(z/17))%clusters.length];
  return {historic:{base},modern:{base,genus,...parkKinds[genus]}};
}

// West bank rows follow the locally prevalent genus within 60 m of each
// alignment. Keep the mature plane trees at the north end of the garden.
// See docs/fonti-filari-sprea.md for the survey and its limits.
const youngOak={genus:'Quercus',height:.74,width:.68};
const chestnut={genus:'Aesculus',height:.84,width:.83};
const oak={genus:'Quercus',height:.9,width:.82};
const riverRows=[
  youngOak,youngOak,chestnut,chestnut,
  {genus:'Platanus',height:.88,width:.82},oak,oak,
  {genus:'Platanus',height:1.42,width:1.32},
  null, // East bank, with ashes at the Schiffbauerdamm end.
  {genus:'Aesculus',height:1.09,width:.82}
];
export function riverPlanting({row,i,base,east}){
  const kind=east ? (i<4
    ? {genus:'Fraxinus',height:.78,width:.76}
    : {genus:'Quercus',height:.86,width:.77}) : riverRows[row];
  return {historic:{base,genus:'Tilia'},modern:{base,...kind}};
}
