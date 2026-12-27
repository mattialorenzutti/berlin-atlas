import {BufferGeometry,Color,Float32BufferAttribute} from 'three';

// A curved central ribbon carries each pair of leaflets. Their inner
// edges share its vertices so even the coarser plant has no floating tips.
export function fernGeometry(detail){
  const positions=[],colors=[],faces=[];
  const stem=new Color(0x55612d),fresh=new Color(0xa1b861),tint=new Color();
  const pairs=detail?7:4;
  let seed=589;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function vertex(x,y,z,color){
    color.toArray(colors,positions.length);
    positions.push(x,y,z);
    return positions.length/3-1;
  }
  const root=vertex(0,0,0,stem);
  for(let i=0;i<(detail?10:6);i++){
    const angle=i*Math.PI*(3-Math.sqrt(5)),u=Math.cos(angle),v=Math.sin(angle);
    const length=.64+.56*random(),height=.48+.28*random();
    const arch=2.24+.42*(length-.64);
    const leaf=new Color([0x719a4b,0x55783b,0x78964b][i%3]);
    // Older, longer fronds bend further outward before the tip drops.
    function point(t,side,rise,color){
      const r=length*t*(.54+.46*t);
      return vertex(u*r-v*side,height*Math.sin(arch*t)+rise,v*r+u*side,color);
    }
    function ring(t,w,color){
      const left=point(t,-w,0,color);
      point(t,w,0,color);
      return left;
    }
    let base=ring(.08,.009,stem);
    faces.push(root,base+1,base);
    function extend(t,w,color){
      const end=ring(t,w,color);
      faces.push(base,base+1,end,end,base+1,end+1);
      return end;
    }
    base=extend(.18,.008,leaf);
    const step=.7/pairs;
    for(let j=0;j<pairs;j++){
      const t=.18+step*(j+.5),width=.008-.005*t;
      const end=extend(t+step*.5,width,leaf);
      const span=length*(.045+.18*Math.sin((t-.09)*3.38));
      const sweep=.045+.065*t;
      for(const side of [-1,1]){
        const a=side<0?base:base+1,b=side<0?end:end+1;
        const reach=span*(1+.07*side*Math.cos(i+j));
        const lift=reach*(.1+side*.055);
        tint.copy(leaf).lerp(fresh,.26*t);
        const outer=point(t-.47*step+sweep*.45,side*.48*reach,lift,tint);
        const tip=point(t+sweep,side*reach,-.07*reach,tint.lerp(fresh,.23));
        // Both sides face up. A shallow ridge catches the light up close.
        function face(x,y,z){
          if(side>0)faces.push(x,y,z);
          else faces.push(x,z,y);
        }
        face(a,outer,b);
        if(detail){
          const inner=point(t+.34*step+sweep*.45,side*.48*reach,lift*.62,leaf);
          face(b,outer,inner);
          face(outer,tip,inner);
        }else face(b,outer,tip);
      }
      base=end;
    }
    base=extend(.93,.032,leaf);
    faces.push(base,base+1,point(1,0,0,tint.copy(leaf).lerp(fresh,.35)));
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
