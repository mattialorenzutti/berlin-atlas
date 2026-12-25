import * as THREE from 'three';

function generator(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// Periodic value noise keeps the seams closed, even at grazing angles.
export function lawnTexture(){
  const size=512,data=new Uint8ClampedArray(size*size*4),random=generator(310);
  function noise(n){
    const cells=Float32Array.from({length:n*n},()=>random()-.5);
    const smooth=f=>f*f*(3-2*f);
    return (x,y)=>{
      const i=Math.floor(x*n),j=Math.floor(y*n),a=smooth(x*n-i);
      const row=k=>cells[k*n+i]*(1-a)+cells[k*n+(i+1)%n]*a;
      const b=smooth(y*n-j);
      return row(j)*(1-b)+row((j+1)%n)*b;
    };
  }
  const large=noise(4),medium=noise(14),small=noise(57);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,k=(y*size+x)*4;
    const dry=large(u,v)+.52*medium(u,v)+.27*small(u,v);
    const grain=(random()-.5)*66+small(u,v)*28;
    data[k]=102+dry*39+grain;
    data[k+1]=135+dry*19+grain;
    data[k+2]=73-dry*6+grain*.65;
    data[k+3]=255;
  }
  const texture=new THREE.DataTexture(new Uint8Array(data.buffer),size,size);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(1/12,1/12);
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

function tuft(){
  const positions=[],colors=[],normals=[],random=generator(550);
  for(let i=0;i<19;i++){
    const a=i*2.4+random()*.36,r=.15*Math.sqrt((i+.5)/19);
    const dx=Math.sin(a),dz=Math.cos(a),x=dx*r,z=dz*r;
    const curved=i%3===0;
    const height=.038+.049*random(),lean=.016+.057*random(),width=.004+random()*.004;
    const twist=(random()-.5)*.84;
    const tint=new THREE.Color().lerpColors(new THREE.Color('#628b3c'),new THREE.Color('#9bac50'),random());
    // A few longer blades bend and twist above the shorter cut grass.
    // Keep the remainder as single triangles to bound the close-view cost.
    function vertex(t,side){
      const angle=a+twist*t,w=side*width*(1-.49*t);
      const bend=lean*t*t;
      positions.push(x+bend*dx-w*Math.cos(angle),height*t*(curved?1.2:1),z+bend*dz+w*Math.sin(angle));
      const slope=.12+.42*t;
      normals.push(slope*dx,Math.sqrt(1-slope*slope),slope*dz);
      const light=.58+.69*t;
      colors.push(tint.r*light,tint.g*light,tint.b*light);
    }
    if(curved){
      vertex(0,1);vertex(0,-1);vertex(.57,1);
      vertex(.57,1);vertex(0,-1);vertex(.57,-1);
    }
    vertex(curved ? .57 : 0,1);
    vertex(curved ? .57 : 0,-1);
    vertex(1,0);
  }
  const g=new THREE.BufferGeometry();
  for(const [key,values] of Object.entries({position:positions,color:colors,normal:normals}))
    g.setAttribute(key,new THREE.Float32BufferAttribute(values,3));
  return g;
}

// Reuse one instanced patch, anchored on a metre grid in the hall frame.
// The camera moves inside a padded disk so new tufts start at zero height.
export function grassTufts(parent,lawns,trees,compact,grass){
  const range=compact?17:29,pad=range+2,grid=compact?5:6,count=grid*grid;
  // Each cell spreads its blades over a range of cutoffs. The cubic
  // distribution retains a few tall blades well beyond the dense patch.
  const reach=j=>range*(.24+.76*((j+.5)/count)**3);
  const capacity=Array.from({length:count},(_,j)=>Math.ceil(Math.PI*(reach(j)+3)**2))
    .reduce((a,b)=>a+b);
  const limits=new THREE.InstancedBufferAttribute(new Float32Array(capacity),1);
  const geometry=tuft();
  geometry.setAttribute('bladeRange',limits);
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  material.sunlit=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  const centre={value:new THREE.Vector3()};
  for(const m of [material,material.sunlit]){
    m.onBeforeCompile=shader=>{
      shader.uniforms.turfEye=centre;
      // The shared upward normals approximate transmission through thin blades.
      // Illuminate both sides alike to avoid dark flecks on back faces.
      if(m.isMeshLambertMaterial)shader.fragmentShader=shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',`
          #include <normal_fragment_begin>
          normal*=faceDirection;
          nonPerturbedNormal=normal;
        `);
      shader.vertexShader='attribute float bladeRange; uniform vec3 turfEye;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float d=distance(turfEye,instanceMatrix[3].xyz);
        transformed.y*=1.-smoothstep(.42*bladeRange,bladeRange,d);
      `);
    };
    m.customProgramCacheKey=()=>'grass-'+range;
  }
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.name='Civic lawn blades';
  mesh.visible=false;
  mesh.userData.receiveOnly=true;
  mesh.userData.turfEye=centre;
  mesh.userData.sod=grass;
  parent.add(mesh);
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
  let lastX,lastZ;
  return {enabled:true,update(local){
    mesh.visible=false;
    if(!this.enabled || Math.abs(local.y-.55)>=range)return;
    centre.value.copy(local);
    const cx=Math.floor(local.x),cz=Math.floor(local.z);
    if(lastX!==cx || lastZ!==cz){
      lastX=cx;
      lastZ=cz;
      mesh.count=0;
      for(const [[left,top],,[right,bottom]] of lawns){
        for(let x=Math.max(left,cx-pad);x<Math.min(right,cx+pad);x++){
          for(let z=Math.max(top,cz-pad);z<Math.min(bottom,cz+pad);z++){
            if((x-cx)**2+(z-cz)**2>pad*pad)continue;
            const random=generator(Math.imul(x,73856093)^Math.imul(z,19349663));
            const phase=Math.floor(random()*count);
            const trunks=trees.filter(([a,b])=>Math.abs(a-x)<=2 && Math.abs(b-z)<=2);
            for(let j=0;j<count;j++){
              const u=x+(j%grid+.23+.54*random())/grid;
              const v=z+(Math.floor(j/grid)+.23+.54*random())/grid;
              const rotation=random()*Math.PI*2,h=.6+.56*random();
              const cutoff=reach((j+phase)%count);
              // Keep all tufts that can enter view anywhere in this metre cell.
              if((u-cx-.5)**2+(v-cz-.5)**2>(cutoff+.71)**2)continue;
              if(Math.min(u-left,right-u,v-top,bottom-v)<.57)continue;
              if(trunks.some(([a,b])=>Math.max(Math.abs(a-u),Math.abs(b-v))<1.04))continue;
              matrix.makeRotationY(rotation).scale(scale.set(1,h,1)).setPosition(u,.549,v);
              limits.setX(mesh.count,cutoff);
              mesh.setMatrixAt(mesh.count++,matrix);
            }
          }
        }
      }
      limits.needsUpdate=true;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    mesh.visible=mesh.count>0;
  }};
}
