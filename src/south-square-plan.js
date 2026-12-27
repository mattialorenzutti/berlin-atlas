import {AXIS_LENGTH} from './alignment.js';

const front=AXIS_LENGTH-90;
// Fill the gap between the 316 m slab and the unequal building lines of
// the atlas sketch. Keep the side service street outside the DHM footprint.
export const stationMargins=[
  {x:-163,z:front-400,w:10,d:800},
  {x:180.5,z:front-400,w:45,d:800}
];
export function marginFloor(x,z){
  if(z<front-800 || z>front)return null;
  if(x>=-168 && x< -158 || x>158 && x<=203)return x>169 && x<182 ? .42 : .5;
  return null;
}
