import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {avenueFlow} from './avenue-flow.js';
import {avenueRiders} from './avenue-riders.js';
import {avenueTurns,turns,turnLength} from './avenue-turns.js';
import {avenueSignals} from './avenue-signals.js';
import {crossings,motorHeight,motorPitch,cycleTurn} from './prachtallee-plan.js';

// Metres, +Z forward. One reusable mesh per vehicle type and colour.
function vehicle(type,paint){
  const parts=[],rubber=0x232729,glass=0x334651,trim=0xa4ada9;
  function add(g,x,y,z,color){
    const c=new T.Color(color),attr=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<attr.length;i+=3)c.toArray(attr,i);
    g.setAttribute('color',new T.BufferAttribute(attr,3));
    parts.push(g.translate(x,y,z));
  }
  const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),x,y,z,c);
  function rod(a,b,r,c){
    const delta=new T.Vector3(...b).sub(new T.Vector3(...a));
    const g=new T.CylinderGeometry(r,r,delta.length(),5);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
    add(g,...a.map((v,i)=>(v+b[i])/2),c);
  }
  if(type==='bike'){
    for(const s of [-1,1]){
      add(new T.TorusGeometry(.315,.035,5,16).rotateY(Math.PI/2),0,.35,s*.55,rubber);
      rod([0,.35,s*.55],[0,.32,0],.035,paint);
      rod([0,.35,s*.55],[0,.92,s*.29],.036,0x495253);
      rod([0,.92,s*.29],[0,.32,0],.034,paint);
      rod([s*.12,1,-.19],[s*.15,.7,.05],.096,0x283851);
      rod([s*.15,.7,.05],[s*.14,.33+s*.13,0],.075,0x283851);
      rod([s*.15,1.43,.03],[s*.24,1,.4],.065,paint);
    }
    rod([0,.99,-.19],[0,1.43,.04],.21,paint);
    add(new T.SphereGeometry(.147,9,6),0,1.63,.12,0xb78567);
    add(new T.SphereGeometry(.17,9,4,0,Math.PI*2,0,Math.PI/2),0,1.67,.12,0xf7ece1);
    box(0,.98,.39,.61,.06,.06,rubber);
  }else{
    const bus=type==='bus',w=bus?2.51:1.85,d=bus?11.8:4.48,r=bus?.49:.33;
    if(bus){
      // Recess the boarding side and leave actual gaps for the sliding doors.
      box(.49,1.64,0,w-.98,2.7,d,paint);
      box(.49,1.97,0,w-.954,1.24,d+.024,glass);
      box(0,2.765,0,w,.45,d,paint);
      for(const [a,b] of [[-5.9,-1.13],[.17,4.03],[5.33,5.9]]){
        box(-.76,1.41,(a+b)/2,.99,2.26,b-a,paint);
        box(-.76,1.97,(a+b)/2,1.015,1.24,b-a,glass);
      }
      for(const z of [4.68,-.48]){
        box(-.29,1.43,z,.05,2.28,1.31,0x252930);
        box(-.78,.28,z,1,.09,1.32,0xb49b55);
      }
      box(0,3,0,w,.12,d,0xe6e3d7);
      box(0,3.15,-.8,1.82,.28,5.4,0xacb6b4);
      for(let i=-5;i<=5;i++)if(![-1,0,4,5].includes(i))box(0,1.98,i*1.03,w+.05,1.28,.085,rubber);
      for(const z of [-4.7]){
        box(-w/2,1.4,z,.07,2.28,1.29,rubber);
        for(const s of [-1,1])box(-w/2-.04,1.44,z+s*.31,.035,2,.49,glass);
      }
      box(0,1.86,d/2,2.42,1.42,.052,glass);
      box(0,1.86,d/2+.034,.055,1.42,.025,rubber);
      box(0,.37,d/2,2.5,.17,.1,rubber);
      for(const side of [-1,1]){
        rod([side*.24,1.21,5.94],[side*.9,1.47,5.94],.019,rubber);
        box(side*1.33,2.42,5.67,.32,.065,.07,rubber);
        box(side*1.47,2.21,5.67,.12,.44,.19,rubber);
      }
      box(0,2.74,d/2,2.24,.34,.075,rubber);
      box(.2,2.74,d/2+.044,1.39,.1,.026,0xffbd45);
      box(0,2.72,-d/2,1.68,.29,.095,rubber);
      box(.19,2.72,-d/2-.055,.94,.09,.035,0xffbd45);
      box(0,.39,-d/2,2.47,.18,.13,rubber);
      for(let i=0;i<5;i++)box(0,.62+i*.115,-d/2,1.16,.055,.042,0x5e4c3a);
      box(0,1.14,-d/2,.47,.13,.056,0xeee8d6);
    }else{
      box(0,.63,0,w,.69,d,paint);
      const cabin=new T.BoxGeometry(1.76,.64,3.04);
      const v=cabin.attributes.position;
      for(let i=0;i<v.count;i++)if(v.getY(i)>0)v.setXYZ(i,v.getX(i)*.84,v.getY(i),v.getZ(i)*.7-.12);
      cabin.computeVertexNormals();
      add(cabin,0,1.22,-.24,glass);
      box(0,1.56,-.36,1.52,.1,2.16,paint);
      box(0,1.23,-.28,1.69,.62,.12,rubber);
      box(0,.54,d/2,1,.22,.03,rubber);
    }
    for(const side of [-1,1]){
      for(const z of bus?[-3.6,3.82]:[-1.42,1.42]){
        add(new T.CylinderGeometry(r,r,.23,12).rotateZ(Math.PI/2),side*(w/2-.065),r,z,rubber);
        add(new T.CylinderGeometry(r*.58,r*.58,.04,10).rotateZ(Math.PI/2),side*(w/2+.055),r,z,trim);
      }
      box(side*w*.35,.75,d/2,.38,.17,.05,0xfff3cd);
      box(side*w*.35,.76,-d/2,.36,.19,.05,0xa82721);
      box(side*(w/2+.08),bus?2.3:1.09,bus?5.52:.84,.2,.14,.21,paint);
    }
  }
  return mergeGeometries(parts);
}

export function traffic(root){
  const flow=avenueFlow(),riders=avenueRiders(root),signals=avenueSignals(root),localTurns=avenueTurns(root);
  const doors=new T.InstancedMesh(new T.BoxGeometry(.065,2.2,.64),new T.MeshBasicMaterial({color:0x263844}),40);
  doors.name='2026 · sliding bus doors';
  doors.frustumCulled=false;
  const bridges=new T.InstancedMesh(new T.BoxGeometry(.64,.045,1.23).rotateZ(.31),
    new T.MeshBasicMaterial({color:0xb6a169}),20);
  bridges.name='2026 · retractable bus thresholds';
  bridges.frustumCulled=false;
  root.add(doors,bridges);
  const fleet=[],matrix=new T.Matrix4(),eye=new T.Vector3();
  const paints=[[0xeae6da,0x374757,0x953f35,0xadb8bc,0x2c3033],[0xd76730,0x41848a,0x4662a4],[0xf2b628]];
  for(const [index,lane] of flow.lanes.entries()){
    const colors=paints[index],type=lane.vehicles[0].type;
    for(const [i,color] of colors.entries()){
      const vehicles=lane.vehicles.filter(v=>v.id%colors.length===i);
      const mesh=new T.InstancedMesh(vehicle(type,color),new T.MeshBasicMaterial({vertexColors:true}),vehicles.length);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.name='Prachtallee · '+type;
      root.add(mesh);
      fleet.push({type,lane,vehicles,mesh});
    }
  }
  const lightBatch=(tint)=>{
    const mat=new T.MeshBasicMaterial({color:tint});
    mat.sunlit=new T.MeshStandardMaterial({emissive:tint,emissiveIntensity:2.4});
    const lamps=new T.InstancedMesh(new T.BoxGeometry(.29,.125,.072),mat,180);
    lamps.frustumCulled=false;
    lamps.userData.noSunCast=true;
    root.add(lamps);
    return lamps;
  };
  const headlights=lightBatch(0xfff2c1),rear=lightBatch(0xe52d13);
  const rotation=new T.Matrix4(),lamp=new T.Matrix4(),frustum=new T.Frustum(),projection=new T.Matrix4(),point=new T.Sphere(new T.Vector3(),7);
  return (seconds,light,camera)=>{
    root.updateWorldMatrix(true,false);
    root.worldToLocal(eye.copy(camera.position));
    camera.updateWorldMatrix(true,false);
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(root.matrixWorld);
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth);
    const arrivals=flow.update(seconds);
    signals(seconds,light,eye);
    localTurns(seconds,light,eye);
    riders(eye,arrivals,seconds);
    doors.count=bridges.count=0;
    let visible=eye.y<250 && Math.abs(eye.x)<210 &&
      (crossings.some(z=>Math.abs(eye.z-z)<190)||turns.some(t=>Math.abs(eye.z-t.z)<250));
    const lit=light==='late'||light==='night';
    headlights.count=rear.count=0;
    for(const {mesh,vehicles,type,lane} of fleet){
      const range=type==='bike'?300:type==='bus'?1650:1150;
      let count=0;
      if(eye.y<range)for(const v of vehicles){
        if(v.branch && v.travel>turnLength(v.branch))continue;
        const [x,z,yaw]=lane.pose(v);
        if((eye.x-x)**2+(eye.z-z)**2+eye.y**2>range**2)continue;
        point.center.set(x,2,z);
        // Leave a short approach margin so an empty view still receives
        // the next bicycle or car before it crosses the screen edge.
        point.radius=type==='bus'?7:80;
        if(!frustum.intersectsSphere(point))continue;
        let y=.4+.18*T.MathUtils.smoothstep(z,1613,1622);
        matrix.makeRotationY(yaw);
        if(type!=='bike' && z>1622){
          y=motorHeight(z);
          matrix.makeRotationX(-motorPitch(z)).multiply(rotation.makeRotationY(yaw));
        }else if(type==='bike')y+=.07*T.MathUtils.smoothstep(z,cycleTurn-10,cycleTurn);
        if(v.branch)y-=.11*T.MathUtils.smoothstep(Math.abs(x),58,62);
        mesh.setMatrixAt(count++,matrix.setPosition(x,y,z));
        if(type==='bus'){
          const open=v.stop?T.MathUtils.smoothstep(Math.min(seconds-v.leave+6,v.leave-seconds),0,.51):0;
          if(open>0)for(const centre of [-.48,4.68]){
            lamp.makeTranslation(-.92-.62*open,.207,centre);
            bridges.setMatrixAt(bridges.count++,lamp.premultiply(matrix));
          }
          for(const centre of [-.48,4.68])for(const k of [-1,1]){
            lamp.makeTranslation(-1.31,1.43,centre+k*(.32+.64*open));
            doors.setMatrixAt(doors.count++,lamp.premultiply(matrix));
          }
        }
        if(lit && type!=='bike'){
          for(const side of [-1,1])for(const front of [true,false]){
            const batch=front?headlights:rear;
            lamp.makeTranslation(side*(type==='bus'?.88:.65),.75,(front?1:-1)*(type==='bus'?5.94:2.28));
            batch.setMatrixAt(batch.count++,lamp.premultiply(matrix));
          }
        }
        if((eye.x-x)**2+(eye.z-z)**2+eye.y**2<630**2)visible=true;
      }
      mesh.count=count;
      mesh.visible=count>0;
      mesh.instanceMatrix.needsUpdate=count>0;
    }
    for(const m of [headlights,rear,doors,bridges]){
      m.visible=m.count>0;
      if(m.visible)m.instanceMatrix.needsUpdate=true;
    }
    return visible;
  };
}
