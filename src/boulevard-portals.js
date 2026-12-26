import * as T from 'three';
import {boulevardBlocks} from './boulevard-plan.js';
import {boulevardFronts,boulevardProfile} from './boulevard-fronts.js';

// Analogy only. These are motif families, not tenant or author assignments.
// 296: square-headed portals, 386: high archivolts, 397: projecting entrance.
// Avoid rebuilding the dedicated Rimpl, cultural and cross-axis frontages.
export const portals={
  W01:['296',3],W02:['397',5],W03:['386',3],W07:['296',5],W08:['397',3],
  W09:['386',5],W11:['397',3],W12:['296',3],W13:['386',3],
  E01:['296',3],E02:['397',5],E03:['386',5],E04:['296',3],E05:['296',5],
  E06:['397',3],E07:['386',3],E08:['386',5],E09:['296',3],E10:['397',5],
  E11:['296',5],E12:['296',3],E13:['397',3],E14:['386',5],E15:['296',3],E16:['397',5]
};
export function buildPortals({add,metal,tamms,detail={add,metal}}){
  for(const block of boulevardBlocks){
    if(!portals[block.name] || (tamms && block.name==='E11'))continue;
    const [family,bays]=portals[block.name];
    const {x,z,angle,length,h}=boulevardFronts(block).find(face=>face.entry);
    const c=Math.cos(angle),s=Math.sin(angle);
    const nominal={west:6,public:6.6}[boulevardProfile(block)]??5.7;
    const count=Math.round((length-3)/nominal)|1,step=(length-3)/count;
    const scale=h/(10+5*Math.max(3,Math.round((h-10)/5)));
    const place=(g,u,y,v,t,sink=add)=>sink(g.rotateY(angle),x+c*u+s*v,y*scale,z-s*u+c*v,t);
    const bar=(u,y,v,w,b,d,t,sink)=>place(new T.BoxGeometry(w,b*scale,d),u,y,v,t,sink);
    const span=bays*step;
    const top=family==='397'?9.44:9.09;
    bar(0,top,1.06,span+1.2,.68,2.1,1.09);
    bar(0,top+.41,1.08,span+1.58,.19,2.32,1.21);
    for(let k=0;k<=bays;k++){
      const u=(k-bays/2)*step;
      const edge=k===0 || k===bays;
      if(family==='386'||edge){
        bar(u,4.68,.76,edge?1.38:.77,8.31,1.28,1.04);
        bar(u,.96,.81,edge?1.66:1,.89,1.52,.91,detail.add);
        bar(u,8.33,.8,edge?1.74:1.09,.62,1.6,1.14,detail.add);
      }else if(family==='296'){
        bar(u,4.66,.62,.62,8.34,1.18,1.07);
      }
      if(k===bays)continue;
      const mid=u+step/2;
      if(family==='386'){
        const radius=step*.322;
        place(new T.TorusGeometry(radius,.23,5,16,Math.PI),mid,6.35,1.08,1.13);
        bar(mid,6.35+radius,1.14,.59,.84,.46,1.11,detail.add);
      }else if(family==='397'){
        bar(mid,8.28,1.34,step-.4,.22,2.67,.72,metal);
        bar(mid,8.12,2.63,step-.4,.25,.19,.79,metal);
      }else{
        bar(mid,8.09,1,step*.74,.47,.61,.94);
      }
    }
    for(const t of [-1,1]){
      bar(t*step*.23,2.55,.22,.09,4.1,.15,.84,detail.metal);
      bar(t*step*.065,2.37,.27,.12,1.47,.21,1.14,detail.metal);
    }
  }
}
