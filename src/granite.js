import * as THREE from 'three';

// Local metres. The square has staggered 2 × 1 m flags. On the crossing,
// two rectangular flags fit between each pair of five-metre expansion joints.
export function granite({crossing=false}={}){
  const size=512;
  const rows=size/128,columns=rows/2,width=crossing ? 2.5 : 2;
  const color=new Uint8ClampedArray(size*size*4);
  const normal=new Uint8Array(size*size*2),rough=new Uint8ClampedArray(size*size*2);
  const height=new Float32Array(size*size);
  let seed=crossing ? 2026 : 1942;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  // Interpolate a periodic noise grid for mineral clouds and finer pitting.
  function field(step){
    const n=size/step,mask=n-1;
    const grid=Float32Array.from({length:n*n},noise);
    return (x,y)=>{
      const i=Math.floor(x/step),j=Math.floor(y/step);
      const u=x/step-i,v=y/step-j,next=(i+1)&mask;
      const a=j*n,b=((j+1)&mask)*n;
      return (grid[a+i]*(1-u)+grid[a+next]*u)*(1-v)+(grid[b+i]*(1-u)+grid[b+next]*u)*v;
    };
  }
  const cloud=field(32),vein=field(8),pit=field(4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const row=Math.floor(y/128),u=(x+(crossing ? 0 : row%2*128))%size;
    const edge=Math.min(u%256,255-u%256,y%128,127-y%128);
    const patch=cloud(x,y),fleck=vein(x,y),chip=pit(x,y),grain=noise();
    const k=y*size+x;
    // The inset joint has a rough bed and a rounded, slightly worn arris.
    // Height is in texels, independent of the slab's pigment.
    const bevel=THREE.MathUtils.smoothstep(edge+.55*chip+.27*grain,0,3.5);
    height[k]=bevel*1.9+patch*.6+fleck*.38+chip*.29+grain*.16;
    const shade=(crossing ? 216 : 203)+patch*19+fleck*19+chip*17+grain*38;
    const tone=edge===0 ? 94+grain*30 : shade-30*(1-bevel);
    color[k*4]=tone+3;
    color[k*4+1]=tone;
    color[k*4+2]=tone-6;
    color[k*4+3]=255;
    rough[k*2+1]=edge===0 ? 250 : 146+patch*56+fleck*30+grain*40+50*(1-bevel);
  }
  // Central differences wrap on both axes. Three reconstructs the positive
  // Z component of the tangent-space normal from the two linear channels.
  const mask=size-1;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x;
    const dx=(height[y*size+((x-1)&mask)]-height[y*size+((x+1)&mask)])/width;
    const dy=(height[((y-1)&mask)*size+x]-height[((y+1)&mask)*size+x])*.5;
    const scale=127/Math.sqrt(1+dx*dx+dy*dy);
    normal[k*2]=Math.round(127.5+dx*scale);
    normal[k*2+1]=Math.round(127.5+dy*scale);
  }
  function texture(data,srgb=false){
    const map=new THREE.DataTexture(new Uint8Array(data.buffer),size,size,srgb ? THREE.RGBAFormat : THREE.RGFormat);
    if(srgb)map.colorSpace=THREE.SRGBColorSpace;
    map.repeat.set(1/(columns*width),1/rows);
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=THREE.LinearMipmapLinearFilter;
    map.magFilter=THREE.LinearFilter;
    map.anisotropy=8;
    map.needsUpdate=true;
    return map;
  }
  const map=texture(color,true),normalMap=texture(normal),roughnessMap=texture(rough);
  // Tint in unwrapped slab coordinates, so the same stones don't stand out
  // every four metres in overhead views. Fade before the rows go subpixel.
  function tint(shader){
    shader.uniforms.stoneGrid={value:new THREE.Vector3(columns,rows,crossing ? 0 : .5)};
    shader.fragmentShader='uniform vec3 stoneGrid;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 cell=vMapUv*stoneGrid.xy;
      vec2 footprint=fwidth(cell);
      float fade=1.-smoothstep(.12,.65,max(footprint.x,footprint.y));
      cell.x+=stoneGrid.z*mod(floor(cell.y),2.);
      float tone=rand(floor(cell))-.5;
      float warmth=rand(floor(cell)+17.)-.5;
      diffuseColor.rgb*=1.+fade*(.22*tone+vec3(.075,0.,-.075)*warmth);
    `);
  }
  return (options={})=>{
    const finish=new THREE.MeshBasicMaterial({...options,map});
    finish.sunlit=new THREE.MeshStandardMaterial({...options,map,normalMap,roughnessMap});
    finish.onBeforeCompile=finish.sunlit.onBeforeCompile=tint;
    return finish;
  };
}
