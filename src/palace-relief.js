import {BufferGeometry,Float32BufferAttribute,LatheGeometry,Vector2} from 'three';

// The source identifies the raised panels but does not resolve their subject.
// The rosette and paired sprays below are a modern, non-figurative infill.
// Each leaf has a shallow arris, so its two faces catch the light differently.
function foliage(leaves){
  const vertices=[];
  for(const [u,v,angle,length,width,rise] of leaves){
    const c=Math.cos(angle),s=Math.sin(angle);
    const point=(along,across,depth)=>[
      depth, v+length*along*s+width*across*c, u+length*along*c-width*across*s
    ];
    const outline=[[0,0],[.25,.74],[.55,1],[.81,.59],[1,0],[.81,-.59],[.55,-1],[.25,-.74]];
    const crest=point(.52,0,rise);
    for(let j=0;j<outline.length;j++){
      const a=outline[j],b=outline[(j+1)%outline.length];
      vertices.push(...point(...a,-.02),...point(...b,-.02),...crest);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  // Every surface in the shared stone batch has planar UVs.
  const uv=[];
  for(let k=0;k<vertices.length;k+=3)uv.push(vertices[k+2],vertices[k+1]);
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

function petalRing(n,r){
  return Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n;
    return [Math.cos(a)*r*.17,Math.sin(a)*r*.17,a,.82*r,.14*r,.16*r];
  });
}

function medallion({add},x,y,z,radius,leaves){
  const section=[[0,.17],[.06,.19],[.14,.18],[.19,.11],[.88,.11],[.92,.09],
    [.96,.13],[.99,.16],[1.035,.14],[1.07,.08],[1.11,.06],[1.11,-.04]];
  // Rotating the local Y axis towards X exposes the front to the square.
  const disc=new LatheGeometry(section.map(([r,h])=>new Vector2(r*radius,h*radius)),32);
  // The section moves from centre to rim. Reverse its winding for an outward face.
  const ix=disc.index.array;
  for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
  disc.computeVertexNormals();
  add(disc.rotateZ(-Math.PI/2),x,y,z,.99);
  add(foliage(leaves),x+.11*radius,y,z,1.27);
}

export function palaceReliefs(parts,x,z){
  if(!parts.add)return;
  const radius=2.64;
  medallion(parts,x+9.945,45.26,z,radius,petalRing(14,radius));
  const leaves=[];
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const u=s*(2.14+.38*j),v=-2.95+.83*j;
      leaves.push([u,v,s===1?.29+j*.139:Math.PI-.29-j*.139,3.96-j*.36,.48,.36]);
    }
    leaves.push([s*3.94,2.76,s===1?-.22:Math.PI+.22,2.81,.41,.27]);
  }
  parts.add(foliage(leaves),x+9.945,45.26,z,1.13);
  for(let i=-1;i<=1;i++){
    medallion(parts,x+10.65,33.45,z+4.6*i,1.25,petalRing(10,1.25));
    const spray=[];
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const a=.85+.12*j;
      spray.push([0,-4.95+j*.83,s>0?a:Math.PI-a,1.84,.25,.24]);
    }
    parts.add(foliage(spray),x+10.65,33.45,z+4.6*i,1.2);
  }
}

export function cartoucheRelief(parts,x,z){
  if(!parts.add)return;
  const leaves=petalRing(8,.72);
  for(const side of [-1,1]){
    const facing=side===1 ? 0 : Math.PI;
    for(const angle of [-.52,.52]){
      leaves.push([side*.57,0,facing+angle,.59,.11,.1]);
    }
  }
  parts.add(foliage(leaves),x+9.035,26.5,z,1.28);
}
