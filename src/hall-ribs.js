import * as T from 'three';

// Raised copper ribs. Build each section along the ellipse normal, tapering
// the flange as the meridians converge under the lantern apron.
export function meridian({radius,rise,spring}){
  const p=[],uv=[],tri=[];
  const section=[[-1.45,-.15],[-1.45,.24],[-.84,.33],[-.65,1.04],[-.48,1.29],
    [.48,1.29],[.65,1.04],[.84,.33],[1.45,.24],[1.45,-.15]];
  let arc=0;
  for(let j=0;j<=96;j++){
    const t=1.424*j/96,c=Math.cos(t),s=Math.sin(t);
    const length=Math.hypot(c*rise,s*radius);
    const mid=t-1.424/192;
    if(j)arc+=Math.hypot(Math.cos(mid)*rise,Math.sin(mid)*radius)*1.424/96;
    const taper=.35+.65*c;
    for(const [width,h] of section){
      const n=p.length/3,l=n-section.length;
      p.push(width*taper,spring+rise*s+h*s*radius/length,radius*c+h*c*rise/length);
      uv.push(width*taper/7+.5,arc/7);
      if(j && n%section.length)tri.push(l-1,l,n,l-1,n,n-1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(tri);
  g.computeVertexNormals();
  return g;
}
