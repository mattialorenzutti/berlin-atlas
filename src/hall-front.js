import {palmCapital} from './hall-ornament.js';
import {bearer} from './bronze-figures.js';
import * as THREE from 'three';

// 17 pairs. Pitch and clear distances are reconstruction choices in metres.
export const columnAxes=Array.from({length:17},(_,i)=>(i-8)*9).flatMap(x=>[x-1.85,x+1.85]);

export function hallFront(side,{stone,walls,shafts,bronze,cloth}){
  const block=(list,x,y,z,w,h,d)=>list.push(new THREE.BoxGeometry(w,h,d).translate(x,y,side*z));
  const trim=(...args)=>block(stone,...args);
  const course=(x,y,z,w,d)=>{
    for(const [dy,dw,h] of [[-1.7,0,.6],[-.73,1.1,1.3],[.15,2,.5],[.75,2.5,.7]]){
      trim(x,y+dy,z,w+dw,h,d+dw);
    }
  };
  course(0,82,155,315,6);
  for(let i=-44;i<=44;i++)trim(i*2.9,80,158,1.1,1.9,1.6);
  if(side>0){
    // Recessed frieze behind the portico and deep returns on its end piers.
    block(walls,0,55,163.04,218,17,.1);
    for(const x of [-82,82]){
      block(walls,x,23,169.04,9.98,35,.08);
      for(const s of [-1,1])block(walls,x+s*5.04,22,163,.08,32,11.98);
      for(const y of [6,36,37.6])trim(x,y,163,10.7,.6,13.2);
    }
    course(0,46,161,174,16);
    course(0,66,159,218,8);
    for(let i=-34;i<=34;i++){
      trim(i*2.5,44,169,.9,1.2,1.3);
      trim(i*3.14,64,163,.95,1.45,1.2);
    }
    for(let i=-18;i<=18;i++){
      for(const d of [-.63,0,.63])trim(i*4.5+d,41.3,169,.42,3.1,.7);
      if(Math.abs(i)<18)trim(i*4.5,47.85,167,.95,1.6,1.2);
    }
    trim(0,48.8,167,157.3,.58,1.65);
    const capital=palmCapital();
    // Stepped fasciae, metope surrounds, and a coffer grid on the soffit.
    for(const [y,h,d] of [[38.12,.25,.72],[38.62,.28,1],[39.24,.46,1.26],[43.12,.34,1.46]]){
      trim(0,y,169,174,h,d);
    }
    for(let i=-17;i<17;i++){
      const x=(i+.5)*4.5;
      for(const k of [-1,1]){
        trim(x+k*1.27,41.3,169.06,.13,2.97,.34);
        trim(x,41.3+k*1.42,169.06,2.54,.13,.34);
      }
      trim(x,37.83,163, .32,.36,11.9);
      if(Math.abs(x)<78)trim(x,47.87,167,.36,1.56,.7);
    }
    for(const z of [160,164,168])trim(0,37.86,z,155,.3,.31);
    for(const x of columnAxes){
      const z=side*164;
      const shaft=new THREE.CylinderGeometry(1.34,1.5,28,80,1,true);
      const {position:p,uv}=shaft.attributes;
      for(let k=0;k<p.count;k++){
        const scale=1-.065*Math.sin(Math.PI*(k%81)/4)**2;
        p.setXYZ(k,p.getX(k)*scale,p.getY(k),p.getZ(k)*scale);
        uv.setXY(k,uv.getX(k)*4+x*.17,uv.getY(k)*7+x*.31);
      }
      shaft.computeVertexNormals();
      shafts.push(shaft.translate(x,22,z));
      bronze.push(capital.clone().translate(x,0,z));
      for(const [y,r,h] of [[8.1,1.66,.26],[8.37,1.55,.18],[35.28,1.4,.22]]){
        stone.push(new THREE.CylinderGeometry(r,r,h,32).translate(x,y,z));
      }
    }
  }
  for(const s of [-1,1]){
    const x=143*s;
    if(side>0)block(walls,s*98,25,159,22,42,8);
    block(walls,s*118,35,155.1,22,57,.16);
    block(walls,x,45,158.2,26,78,.6);
    for(const dx of [-12,12]){
      trim(x+dx,44,158.5,2.7,77,3.6);
      trim(x+dx,83,158.5,3.5,2,4.2);
    }
    for(const y of [7,74,85])trim(x,y,145,28,1.6,31);
    course(x,89,144,28,30);
    for(const [y,w] of [[91,22],[93,17],[95,12]])trim(x,y,144,w,2,w);
    for(let i=-4;i<=4;i++)trim(x+i*3,87,159,1,1.5,1.5);
    if(side<0)continue;
    // Reversible, plain drapes based on the supplied reconstruction.
    const drape=new THREE.PlaneGeometry(20,54,60,16);
    const p=drape.attributes.position;
    for(let j=0;j<p.count;j++){
      const u=p.getX(j),v=(27-p.getY(j))/54;
      p.setZ(j,.46*Math.cos(u*1.8+v*.5)+v*.25*Math.sin(u*2.5+v));
      p.setY(j,p.getY(j)+v*v*.24*Math.sin(u*1.6));
    }
    drape.computeVertexNormals();
    cloth.push(drape.translate(x,46,160));
    block(bronze,x,73.3,160,21,.48,.62);
  }
}

// Astronomical inlays are an interpretation of the proposed enamel and gold.
export function globeBearers(stone,figures,enamel,gilt){
  for(const s of [-1,1]){
    const x=96*s,z=168;
    for(const [y,w,h] of [[1.25,14,2.5],[2.62,12.8,.34],[2.94,11.8,.35],
      [6.5,11,8],[10.52,11.6,.45],[11,12,1],[11.8,13,.6]]){
      stone.push(new THREE.BoxGeometry(w,h,w).translate(x,y,z));
    }
    for(const k of [-1,1]){
      stone.push(new THREE.BoxGeometry(.29,6.2,.38).translate(x+k*4.55,6.71,z+5.5));
      stone.push(new THREE.BoxGeometry(9.4,.29,.38).translate(x,6.71+k*3.16,z+5.5));
    }
    bearer(figures,gilt,s,x,z);
    const globe=g=>g.rotateZ(.36*s).translate(x,23.36,z-.42);
    enamel.push(globe(new THREE.SphereGeometry(3.63,48,32)));
    for(let i=0;i<6;i++){
      gilt.push(globe(new THREE.TorusGeometry(3.63,.032,5,56).rotateY(i*Math.PI/6)));
    }
    for(const angle of [-1,-.52,0,.52,1]){
      const radius=3.63*Math.cos(angle);
      gilt.push(globe(new THREE.TorusGeometry(radius,angle===0?.073:.03,6,56)
        .rotateX(Math.PI/2).translate(0,3.63*Math.sin(angle),0)));
    }
    // Short geodesic segments keep the gold wire above the enamel.
    const inlay=(path,stars=false)=>{
      const points=path.map(([lon,lat])=>{
        const a=lon*Math.PI/180,b=lat*Math.PI/180;
        return new THREE.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
      });
      for(let j=0;j<points.length;j++){
        const p=points[j];
        if(stars)gilt.push(globe(new THREE.SphereGeometry(.087,8,5).translate(...p.clone().multiplyScalar(3.66))));
        if(!j)continue;
        const line=Array.from({length:6},(_,k)=>points[j-1].clone().lerp(p,k/5).setLength(3.663));
        gilt.push(globe(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line),6,.026,5)));
      }
    };
    if(s<0){
      inlay([[-36,24],[-24,26],[-16,20],[-7,19],[3,20],[6,10],[-5,8],[-7,19]],true);
      inlay([[17,38],[25,43],[29,35],[41,41],[46,32]],true);
      inlay([[-21,-23],[-12,-8],[1,-10],[12,-25],[-7,-19],[-21,-23]],true);
      for(let i=0;i<62;i++){
        const v=1-2*(i+.5)/62,a=i*2.39996,r=3.63*Math.sqrt(1-v*v);
        gilt.push(globe(new THREE.SphereGeometry(.096,5,3).translate(r*Math.sin(a),v*3.63,r*Math.cos(a))));
      }
    }else{
      // Generalised outlines centred on the Mediterranean and Africa.
      inlay([[-17,14],[-16,27],[-6,35],[9,37],[12,32],[31,31],[43,12],[51,11],
        [43,0],[40,-14],[34,-23],[29,-34],[18,-35],[12,-18],[9,-1],[8,5],[-8,5],[-17,14]]);
      inlay([[-9,37],[-9,44],[-2,44],[-5,48],[8,54],[12,57],[5,59],[17,69],[35,70],
        [42,63],[59,68],[86,72],[110,74],[144,71],[167,66],[153,58],[138,46],[122,36],
        [119,23],[105,19],[101,8],[92,21],[80,9],[69,24],[56,26],[51,17],[44,14],
        [35,31],[36,36],[25,40],[23,36],[16,44],[15,39],[7,43],[0,41],[-9,37]]);
      inlay([[-80,9],[-62,11],[-49,1],[-35,-7],[-47,-23],[-55,-34],[-67,-54],[-73,-45],
        [-71,-20],[-81,-5],[-80,9]]);
      inlay([[-80,9],[-93,17],[-110,24],[-124,43],[-131,55],[-161,64],[-152,71],[-110,70],
        [-80,62],[-55,53],[-70,43],[-81,27],[-93,30],[-87,19],[-80,9]]);
      inlay([[113,-22],[128,-14],[138,-18],[144,-12],[153,-29],[145,-38],[134,-32],[115,-35],[113,-22]]);
      gilt.push(globe(new THREE.TorusGeometry(3.65,.083,6,72).rotateX(1.1)));
    }
  }
}
