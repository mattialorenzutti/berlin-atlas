import * as THREE from 'three';

// Relief carving in a single stone batch. The palmette is an interpretation:
// the source describes a frieze, without legible details of its decoration.
export function carvedFrieze(){
  const p=[],uv=[],indices=[];
  function leaf(x,y,dx,dy,w,depth){
    const l=Math.hypot(dx,dy);
    const start=p.length/3;
    for(const [t,b,h] of [[0,.16,.3],[.34,.8,.8],[.67,1,1],[1,.08,.12]]){
      for(const j of [-1,0,1]){
        const u=x+t*dx-j*b*w*dy/l,v=y+t*dy+j*b*w*dx/l;
        p.push(u,v,j===0?depth*h:-.014);
        uv.push(u/2,v/2);
      }
    }
    for(let i=0;i<3;i++)for(let j=0;j<2;j++){
      const a=start+i*3+j;
      indices.push(a,a+3,a+1,a+1,a+3,a+4);
    }
  }
  for(let i=-7;i<=7;i++){
    const x=i*3;
    for(let j=-3;j<=3;j++){
      const a=.385*j;
      leaf(x+.19*Math.sin(a),-.67+.15*Math.cos(a),1.23*Math.sin(a),1.39*Math.cos(a),.182,.25);
    }
    for(const sign of [-1,1]){
      leaf(x+.12*sign,-.71,1.16*sign,.31,.137,.19);
      leaf(x+.44*sign,-.75,.79*sign,-.025,.095,.16);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function archivolt(radius,place){
  const n=radius>4?19:13;
  for(let i=0;i<n;i++){
    const key=i===(n-1)/2;
    const a=Math.PI*i/n+.003,b=Math.PI*(i+1)/n-.003;
    const shape=new THREE.Shape();
    shape.absarc(0,0,radius,a,b,false);
    shape.absarc(0,0,radius+(key?.94:.64),b,a,true);
    shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{
      depth:key?.76:.52,bevelEnabled:true,bevelSegments:1,bevelSize:.018,bevelThickness:.038,curveSegments:2
    });
    place(g,key?1.24:1.14+(i%2)*.035);
  }
}
