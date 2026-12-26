import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const width=20,height=54;
const sides=[-1,1];
let textile;

function fabric(){
  if(textile)return textile;
  // Measurements in cloth space keep the blank roundel circular across
  // the non-square UV domain. The colours and tailoring are interpretive.
  const w=512,h=1280,data=new Uint8Array(w*h*4);
  let seed=1942;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296-.5;
  }
  const warp=Array.from({length:w},()=>noise()*.052);
  for(let j=0;j<h;j++){
    const y=(j+.5)*height/h,weft=noise()*.04;
    for(let i=0;i<w;i++){
      const x=(i+.5)*width/w-width/2,k=4*(j*w+i);
      const edge=Math.min(width/2-Math.abs(x),height-y,y);
      const r=Math.hypot(x,y-19);
      const paper=1-T.MathUtils.smoothstep(r,6.95,7.02);
      const hem=edge<.29?.81:1;
      const stitch=(Math.abs(edge-.22)<.026 || Math.abs(r-6.88)<.026) && ((i+j)%5<3);
      const tone=hem*(1+warp[i]+weft+noise()*.06+.026*Math.cos(1.7*x+.06*y))+(stitch?.1:0);
      data[k]=Math.min(255,(156+85*paper)*tone);
      data[k+1]=Math.min(255,(17+222*paper)*tone);
      data[k+2]=Math.min(255,(31+201*paper)*tone);
      data[k+3]=255;
    }
  }
  const map=new T.DataTexture(data,w,h);
  map.colorSpace=T.SRGBColorSpace;
  map.flipY=true;
  // Wrapping is unnecessary for the colour layer. Only the fine
  // interlaced warp and weft normals repeat at close range.
  const n=128,threads=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x),u=x*Math.PI/4,v=y*Math.PI/4;
    threads[k]=128+56*Math.sin(2*u)*(.62+.36*Math.cos(v))+noise()*10;
    threads[k+1]=128+56*Math.sin(2*v)*(.62-.36*Math.cos(u))+noise()*10;
    threads[k+2]=247;
    threads[k+3]=255;
  }
  const normalMap=new T.DataTexture(threads,n,n);
  normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
  normalMap.repeat.set(32,86.4);
  for(const texture of [map,normalMap]){
    texture.magFilter=T.LinearFilter;
    texture.minFilter=T.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;
    texture.anisotropy=4;
    texture.needsUpdate=true;
  }
  return textile={map,normalMap};
}

export function hallBanners(parent,model,{halfSpan=143,top=73.15,depth=160,phase=0,cols=72,rows=64}={}){

  const {map,normalMap}=fabric();
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true});
  material.sunlit=new T.MeshStandardMaterial({
    map,normalMap,normalScale:new T.Vector2(.46,.46),side:T.DoubleSide,roughness:.94
  });
  const geo=mergeGeometries(sides.map(()=>new T.PlaneGeometry(width,height,cols,rows)));
  const {position,normal}=geo.attributes;
  const color=new T.BufferAttribute(new Float32Array(position.count*3),3);
  geo.setAttribute('color',color);
  for(const a of [position,normal,color])a.setUsage(T.DynamicDrawUsage);
  const mesh=new T.Mesh(geo,material);
  mesh.name='Drapes';
  // Both renderers cache the architectural shadow atlas between camera moves.
  // A moving fold must never receive the shadow of its own previous pose.
  mesh.userData.receiveOnly=true;
  parent.add(mesh);

  function pose(t){
    let index=0;
    for(const side of sides){
      const clock=t+phase+side*.86;
      const gust=.52+.29*Math.sin(.76*clock)+.19*Math.sin(1.43*clock+.4);
      for(let j=0;j<=rows;j++){
        const v=j/rows,free=v*v;
        const wave=clock*1.68-v*6.8;
        const sway=free*(.24+.47*gust+.21*Math.sin(wave));
        for(let i=0;i<=cols;i++){
          const x=width*(i/cols-.5);
          const fold=1.77*x+.19*Math.sin(x*1.14)+side*.35;
          const phase=fold+v*(.54*Math.sin(wave-x*.38)+.38*Math.sin(2.3*v+x*.29));
          const belly=.5+.5*Math.sin(wave-.29*x);
          const z=(.46+.54*Math.min(1,v*10))*(.4*Math.sin(phase)+.093*Math.sin(2*phase+.6))
            +v*(.28+gust*belly*1.45)+free*.14*Math.sin(wave*2-.79*x);
          const lift=free*(.16+.58*gust*belly+.17*Math.sin(phase)+.1*Math.sin(x*.57-wave));
          position.setXYZ(index++,halfSpan*side+x+sway,top-height*v+lift,depth+z);
        }
      }
    }
    position.needsUpdate=true;
    geo.computeVertexNormals();
    for(let i=0;i<normal.count;i++){
      const shade=.61+.31*normal.getZ(i)+.19*normal.getX(i);
      color.setXYZ(i,shade,shade,shade);
    }
    color.needsUpdate=true;
  }
  pose(0);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=3;
  const matrix=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere();
  let last=-Infinity,elapsed=0;
  function wind(camera,time,compact){
    if(!parent.visible||!time){last=-Infinity;return false}
    const interval=compact?66:40;
    if(time-last<interval)return false;
    mesh.updateWorldMatrix(true,false);
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);
    let visible=false;
    for(const side of sides){
      sphere.center.set(side*halfSpan,top-height/2,depth).applyMatrix4(mesh.matrixWorld);
      sphere.radius=31*mesh.matrixWorld.getMaxScaleOnAxis();
      if(camera.position.distanceToSquared(sphere.center)<(sphere.radius*28)**2 && frustum.intersectsSphere(sphere)){
        visible=true;
        break;
      }
    }
    if(!visible){last=time;return false}
    elapsed+=Math.min(100,time-last)*.001;
    last=time;
    pose(elapsed);
    return true;
  }
  return {wind,finish(active){mesh.material=active?material:model}};
}
