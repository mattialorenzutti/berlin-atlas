import {TorusGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {bronzeHead,workshop} from './pylon-sculpture.js';

// Fig. 307 shows the corner plinths. Their original figures are unresolved.
// These draped figures set the scale of the plinths with two conjectural poses.
function atticFigure(hand,garden){
  const {pieces,loft,limb,oval,stroke}=workshop();
  const hem=hand*.39;
  oval(0,.085,0,1.37,.105,1.06);
  oval(-hand*.46,.17,.5,.29,.17,.55);
  oval(hand*.71,.22,.14,.3,.18,.54);
  loft([[.17,hem,-.05,1.02,.72],[.38,hem,.03,1.15,.71],
    [1.29,hand*.32,.06,.94,.61],[2.13,hand*.11,.19,.81,.63],
    [2.75,-hand*.14,.12,.72,.57],[3.38,-hand*.22,.03,.58,.44],
    [3.88,-hand*.18,.01,.7,.47],[4.36,-hand*.05,.06,.87,.51],
    [4.62,0,.02,.74,.42],[4.79,.03,0,.38,.31]],40,
  (a,j)=>1+(.139-.01*j)*Math.cos(9*a+hand*j*.47)+.036*Math.sin(15*a-j));
  loft([[.23,hem,-.58,.54,.39],[1.52,.39*hand,-.56,.79,.41],
    [2.49,.18*hand,-.45,.82,.46],[3.49,-.1*hand,-.42,.74,.39],
    [4.61,-.28*hand,-.21,.6,.41]],32,(a,j)=>1+.11*Math.cos(8*a+j*.62));
  for(let j=0;j<4;j++){
    stroke([[-hand*.73,4.57-j*.088,.35],[-hand*.26,4.22-j*.17,.5],
      [hand*.31,3.91-j*.18,.5],[hand*.53,3.59-j*.08,.31]],.052);
  }
  const elbow=[-hand*1.08,3.56,.33],waist=[-hand*.46,3.25,.65];
  const shoulder=[hand*.78,4.38,.02];
  const lifted=garden?[hand*1.07,3.6,.24]:[hand*1.33,4.18,.16];
  const wrist=garden?[hand*.53,3.8,.54]:[hand*1.4,4.89,.35];
  for(const [a,b,c] of [[[-hand*.74,4.41,0],elbow,waist],[shoulder,lifted,wrist]]){
    oval(...a,.291,.286,.3);
    limb(a,b,.261,.175);
    oval(...b,.179,.189,.185);
    limb(b,c,.168,.106);
    oval(...c,.142,.205,.13);
  }
  if(garden){
    limb([hand*.18,3.63,.67],[hand*.88,4.08,.67],.139,.139);
    for(const j of [.18,.88])oval(hand*j,j===.18?3.63:4.08,.67,.135,.135,.139);
  }else{
    pieces.push({g:new TorusGeometry(.54,.082,7,29).rotateZ(hand*.14).translate(hand*1.4,5.43,.36)});
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      oval(hand*1.4+.54*Math.cos(a),5.43+.54*Math.sin(a),.37,.13,.059,.07,a+Math.PI/3);
    }
  }
  const cast=pieces.map(({g})=>g.toNonIndexed());
  bronzeHead(hand,g=>cast.push(g.scale(.83,.83,.83).rotateY(hand*.19).translate(.04,4.64,.02)));
  return mergeGeometries(cast);
}

export function palaceSummit(add,x,z){
  if(!add)return;
  const plinthTop=54.395;
  for(const face of [-1,1])for(const hand of [-1,1]){
    const figure=atticFigure(hand,face<0);
    add(figure.rotateY(face*Math.PI/2-hand*.13),x-4+face*10,plinthTop,z+hand*20.5,1.15);
  }
}
