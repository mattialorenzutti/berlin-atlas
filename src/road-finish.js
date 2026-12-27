import * as THREE from 'three';

// One continuous road surface in local metres, including the two halves
// of the circular carriageway. Low frequencies survive the aerial mip levels.
export function aggregate(n){
  const data=new Uint8Array(n*n*4);
  let seed=191;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  const tone=new Float32Array(n*n);
  for(const [cells,strength] of [[5,18],[13,14],[39,11],[113,16]]){
    const field=Float32Array.from({length:cells*cells},noise);
    for(let j=0;j<n;j++){
      const y=j*cells/n,row=Math.floor(y),a=row*cells,b=(row+1)%cells*cells;
      const v=y-row,t=v*v*(3-2*v);
      for(let i=0;i<n;i++){
        const x=i*cells/n,l=Math.floor(x),r=(l+1)%cells;
        const u=x-l,s=u*u*(3-2*u);
        const top=field[a+l]+(field[a+r]-field[a+l])*s;
        const bottom=field[b+l]+(field[b+r]-field[b+l])*s;
        tone[j*n+i]+=(top+(bottom-top)*t)*strength;
      }
    }
  }
  for(let i=0;i<tone.length;i++){
    const grit=noise(),chip=grit>.445?20:grit<-.45?-19:0;
    const c=THREE.MathUtils.clamp(Math.round(192+tone[i]+grit*56+chip),0,253);
    data[i*4]=c+2;
    data[i*4+1]=c;
    data[i*4+2]=c-2;
    data[i*4+3]=255;
  }
  return data;
}
