import {AXIS_LENGTH} from './alignment.js';
import {NORTH_ENTRY_POSTS} from './sued-north.js';
import {SOUTH_TERMINAL_COLLIDERS} from './sued-south.js';

// Preserve the 800 m forecourt and the previous survey datum. Chainage
// below is relative to the north entrance, not the former block centre.
export const stationFront=AXIS_LENGTH-90;
export const stationSite=[
  {x:0,z:stationFront+240,w:436,d:504},
  {x:0,z:stationFront+555,w:337,d:158}
];
export const landings=[132,308];
export const descent=20;
export const platform=-7.95;
export const stairs=48;
export const deck=.45;
export const rise=(deck-platform)/stairs;
export const entranceDesks=Object.freeze({
  centers:Object.freeze([-17,17]),z:14,width:8,depth:2.6,
});

export function terminalFloor(x,z){
  const u=Math.abs(x);
  if(z< -10 || z>637 || u>218)return null;
  if(z>=60 && z<=380 && u>27 && u<184){
    const t=Math.min(z-136,304-z);
    if(u<37 && t<=0 && t>=-8)return deck;
    if(u<37 && t>0 && t<descent)return deck-rise*Math.floor(t*stairs/descent);
    return platform;
  }
  if(z>484 && Math.hypot(Math.max(u-34,0),z-484)>138)return null;
  return deck;
}
export function terminalBlocked(x,z){
  const u=Math.abs(x);
  if(z< -5 || z>485 || u>204)return false;
  if(z<60){
    if(z>=-2.54 && z<.25 && NORTH_ENTRY_POSTS.some(px=>Math.abs(x-px)<.81))return true;
    if(u>=17.22 && u<26.4 && z>=-3.57 && z<=1.84)return true;
    if(Math.abs(z-entranceDesks.z)<entranceDesks.depth/2+.33 &&
      entranceDesks.centers.some(px=>Math.abs(x-px)<entranceDesks.width/2+.33))return true;
    return u>=25.67 && u<=201 && z>=-1.5;
  }
  if(z<380){
    if(u>=181.5)return u<=185.6;
    if(u<25.25)return false;
    const pier=Math.abs(z-80-40*Math.round((z-80)/40))<2.22;
    if(pier && u<28.74)return true;
    if(u<25.95)return false;
    if(u>31.52 && u<32.48 && ((z>135.55&&z<156.45)||(z>283.55&&z<304.45)))return true;
    if(landings.some(at=>Math.abs(z-at)<3.55) && u<36.55)return false;
    if(u<27.4)return true;
    return u>=36.55 || z<135.5 || z>304.5;
  }
  return SOUTH_TERMINAL_COLLIDERS.some(r=>x>=r.minX-.33 && x<=r.maxX+.33 && z>=r.minZ-.33 && z<=r.maxZ+.33);
}
