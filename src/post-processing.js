import {MathUtils} from 'three';

// Linear-light contrast, extra saturation for muted colours, split toning.
// The low sun already adds strong colour. At night keep dark detail visible.
export function colorGrade(target,setting){
  if(setting==='night')return target.set(.16,.045,.36);
  if(setting==='late')return target.set(.38,.035,.74);
  return target.set(.5,.11,1);
}

// GTAO rejects samples beyond its thickness even when the radius is large.
// Change both distances in metres, leaving sample counts and targets fixed.
export function contactRange(contact,distance){
  const square=MathUtils.smoothstep(distance,60,620);
  const city=MathUtils.smoothstep(distance,450,2900);
  contact.radius.value=2.1+2.6*square+8.8*city;
  contact.thickness.value=.78+1.32*square+4.6*city;
}
