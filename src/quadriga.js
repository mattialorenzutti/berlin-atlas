import * as T from 'three';
import {chariotFigure} from './bronze-figures.js';
import {chariotHorses} from './apollo-horses.js';

export function quadriga(bronze,gilt){
  // The driver stands on a wheeled platform. The gold traces run from
  // the lower hand to each bit, with a little slack below the pull line.
  chariotFigure(bronze,gilt,-4.6,4.13,0,Math.PI/2,-1);
  bronze.push(new T.BoxGeometry(3.15,.44,3.25).translate(-4.6,3.96,0));
  bronze.push(new T.CylinderGeometry(.28,.28,4,12).rotateX(Math.PI/2).translate(-4.6,4.24,0));
  // The pole and crossbar connect the wheel frame to the traces;
  // both sit below the reins in the space between the inner horses.
  const rod=(a,b,r0,r1,target=bronze)=>{
    const from=new T.Vector3(...a),to=new T.Vector3(...b);
    const axis=to.clone().sub(from);
    const shaft=new T.CylinderGeometry(r1,r0,axis.length(),8);
    shaft.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
    target.push(shaft.translate(...from.lerp(to,.5)));
  };
  rod([-4.6,4.05,0],[-2.57,4.02,0],.19,.12);
  rod([-2.57,4.02,-4.87],[-2.57,4.02,4.87],.13,.13);
  for(const z of [-4.65,-1.55,1.55,4.65]){
    const x=1.2-Math.abs(z)*.36;
    const outer=z+Math.sign(z)*.66;
    const trace=new T.CatmullRomCurve3([[-2.57,4.02,z*1.045],[-1.44,5.16,outer],
      [x+.2,6.14,outer],[x+1.49,6.89,z+Math.sign(z)*.89]].map(p=>new T.Vector3(...p)));
    bronze.push(new T.TubeGeometry(trace,14,.048,5));
  }
  for(const s of [-1,1]){
    const z=s*1.82;
    bronze.push(new T.TorusGeometry(1.36,.15,7,32).translate(-4.6,4.24,z));
    gilt.push(new T.TorusGeometry(1.18,.068,6,32).translate(-4.6,4.24,z));
    gilt.push(new T.SphereGeometry(.34,12,8).translate(-4.6,4.24,z));
    gilt.push(new T.TorusGeometry(.46,.048,6,24).translate(-4.6,4.24,z+s*.12));
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6;
      bronze.push(new T.SphereGeometry(.07,8,5)
        .translate(-4.6+1.29*Math.cos(angle),4.24+1.29*Math.sin(angle),z+s*.114));
    }
    for(let j=0;j<6;j++)bronze.push(new T.BoxGeometry(.11,2.65,.11).rotateZ(j*Math.PI/6).translate(-4.6,4.24,z));
    for(let i=0;i<7;i++){
      bronze.push(new T.CylinderGeometry(.048,.075,1.18,8).translate(-5.97+i*.45,4.7,s*1.51));
    }
    gilt.push(new T.BoxGeometry(3.03,.12,.15).translate(-4.62,5.3,s*1.51));
  }
  const rail=new T.CatmullRomCurve3([[-3.1,5.3,-1.51],[-2.92,5.57,-.86],[-2.88,5.67,0],
    [-2.92,5.57,.86],[-3.1,5.3,1.51]].map(p=>new T.Vector3(...p)));
  gilt.push(new T.TubeGeometry(rail,20,.068,6));
  for(let i=-3;i<=3;i++){
    const v=i*.43;
    rod([-3.06,4.16,v],[-2.91,5.65-.14*v*v,v],.057,.045);
  }
  for(const z of [-4.65,-1.55,1.55,4.65]){
    const x=1.2-Math.abs(z)*.36;
    const rein=new T.QuadraticBezierCurve3(new T.Vector3(-3.12,9.11,1.25),
      new T.Vector3(-1.1,7.46,z),new T.Vector3(x+3.23,8.12,z+Math.sign(z)*.36));
    gilt.push(new T.TubeGeometry(rein,14,.039,5));
  }
  chariotHorses(bronze,gilt);
}
