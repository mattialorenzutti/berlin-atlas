import * as THREE from 'three';

const tau=Math.PI*2;
const palette=['#49703c','#778f47','#745697','#ede5cc','#d9a247'];
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Two perennial drifts along each promenade and a shorter one at the
// outer edge. Keep the middle open and leave space around tree grates.
export function borderLayout(lawns,trees){
  const rnd=random(1729);
  return lawns.map(([[x,z]],i)=>{
    const patches=[];
    const side=i<2?-1:1,depth=i%2===0?-1:1;
    const front=depth===-1?z+62:z,outer=side===-1?x:x+133;
    function drift(length,locate){
      const plants=[];
      patches.push(plants);
      const phase=rnd()*tau;
      for(let u=.5;u<length;u+=.61){
        const width=1.35+1.7*Math.sin(Math.PI*u/length)+.42*Math.sin(u*.61+phase);
        for(let v=1.12;v<width+1;v+=.55){
          const [a,b]=locate(u+.3*rnd(),v+.28*rnd());
          if(trees.some(([tx,tz])=>Math.hypot(a-tx,b-tz)<1.85))continue;
          const patch=Math.sin(u*.76+phase)+.43*Math.cos(v+u*.28)+rnd()*.48;
          const kind=v>2.4 && patch<.85 ? 0 : patch<-.38 ? 1 :
            patch<.47 ? 2 : patch<1.28 ? 3 : 4;
          plants.push({x:a,z:b,kind,scale:.76+rnd()*.38,angle:rnd()*tau});
        }
      }
    }
    drift(39,(u,v)=>[outer-side*(6+u),front+depth*v]);
    drift(28,(u,v)=>[outer-side*(88+u),front+depth*v]);
    drift(27,(u,v)=>[outer-side*v,z+16+u]);
    return patches;
  });
}

// One reusable tuft per habit. Curved blades, tapering stems, flower
// spikes and petal fans are modelled in metres around a common root.
function tuft(kind){
  const rnd=random(61+kind),vertices=[],colors=[];
  const vec=(a,r,y)=>new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));
  function tri(a,b,c,tint){
    vertices.push(...a,...b,...c);
    colors.push(...tint,...tint,...tint);
  }
  function stem(p,q,w,tint){
    const delta=new THREE.Vector3(w,0,w*.45);
    const a=p.clone().sub(delta),b=q.clone().sub(delta);
    tri(a,p.clone().add(delta),b,tint);
    tri(b,p.clone().add(delta),q.clone().add(delta),tint);
  }
  function leaf(base,a,r,h,w,tint){
    const mid=base.clone().add(vec(a,r*.53,h*.74));
    const cross=vec(a+Math.PI/2,w,0);
    const left=mid.clone().sub(cross),right=mid.clone().add(cross);
    tri(base,left,right,tint);
    tri(right,left,base.clone().add(vec(a,r,h)),tint);
  }
  const green=new THREE.Color(kind===1?'#a5ad5c':'#577b38');
  const bloom=new THREE.Color(palette[kind]);
  if(kind===0){
    for(let j=0;j<9;j++){
      const a=j*2.4,r=Math.sqrt(rnd())*.32,h=.65-r*.64;
      const tip=vec(a,r,h);
      stem(vec(a,.09,0),tip,.016,green);
      for(let k=0;k<13;k++){
        const p=tip.clone().multiplyScalar(.27+.06*k);
        leaf(p,k*2.4+a,.19,.08+rnd()*.11,.068,bloom.clone().multiplyScalar(.62+k*.057));
      }
    }
  }else{
    for(let j=0;j<(kind===1?48:23);j++){
      const a=j*2.4;
      leaf(vec(a,.04,0),a,.13+.29*rnd(),(kind===1 ? .56:.26)*(.38+.62*rnd()),
        kind===1 ? .014:.049,green.clone().multiplyScalar(.58+.68*rnd()));
    }
    for(let j=0;j<(kind===2?14:9);j++){
      const a=j*2.4,r=.08+.29*rnd(),h=.26+.23*rnd()+(kind===1 ? .17:0);
      const p=vec(a,r,h);
      stem(vec(a,.065,0),p,.006,green);
      const tint=bloom.clone().multiplyScalar(.8+.46*rnd());
      if(kind<=2){
        const grass=kind===1;
        const tip=vec(a,.055,grass ? .17 : .215);
        stem(p,p.clone().add(tip),.004,green);
        const whorls=grass ? 5 : 7;
        for(let k=0;k<whorls;k++){
          const t=k/whorls;
          const origin=p.clone().addScaledVector(tip,t);
          const radius=(grass ? .027 : .038)*(1-.7*t);
          const hue=grass ? new THREE.Color('#e4c484') : tint.clone().multiplyScalar(.94+.85*t);
          for(let l=0;l<3;l++){
            leaf(origin,k*2.4+l*tau/3,radius,grass ? .056 : .041,radius*.55,hue);
          }
        }
      }else{
        for(let k=0;k<8;k++){
          const angle=k*tau/8;
          leaf(p,angle,.071,.018+.024*Math.sin(angle+a),.019,tint);
          tri(p.clone().add(vec(angle,.022,.015)),p.clone().add(vec(angle+tau/8,.022,.015)),
            p.clone().add(vec(0,0,.035)),new THREE.Color('#ad7125'));
        }
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

export function plantBorders(parent,lawns,trees){
  const layouts=borderLayout(lawns,trees);
  const shapes=palette.map((_,i)=>tuft(i));
  const simple=new THREE.IcosahedronGeometry(1,0);
  const leaf=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  leaf.sunlit=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const distant=new THREE.MeshBasicMaterial();
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  const patches=layouts.flat().map(plants=>{
    function batch(geometry,material,items,coarse){
      const mesh=new THREE.InstancedMesh(geometry,material,items.length);
      items.forEach(({x,z,angle,scale,kind},j)=>{
        const height=[.37,.23,.27,.21,.2][kind]*scale;
        const size=coarse?new THREE.Vector3(.5*scale,height,.44*scale):new THREE.Vector3().setScalar(scale);
        mesh.setMatrixAt(j,matrix.makeRotationY(angle).scale(size).setPosition(x,.55+(coarse?height:0),z));
        if(coarse)mesh.setColorAt(j,color.set(palette[kind]).lerp(new THREE.Color('#547d38'),.48));
      });
      parent.add(mesh);
      return mesh;
    }
    const near=shapes.map((shape,k)=>batch(shape,leaf,plants.filter(p=>p.kind===k),false));
    const far=batch(simple,distant,plants,true);
    const bounds=new THREE.Box3();
    for(const {x,z} of plants)bounds.expandByPoint(new THREE.Vector3(x,.9,z));
    return local=>{
      const close=bounds.distanceToPoint(local)<44;
      for(const mesh of near)mesh.visible=close;
      far.visible=!close;
    };
  });
  return local=>patches.forEach(update=>update(local));
}
