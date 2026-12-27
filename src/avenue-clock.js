// The 60 s offset is tied to the intersection, never to the camera.
export function phaseAt(seconds,z){
  return ((seconds+Math.round(z/10))%60+60)%60;
}
