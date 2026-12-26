// Market groups in local metres. Leave the Halle axis and the paths
// beside the gardens open, and alternate which edge of the walk is used.
const limits=[[-221,-201],[-177,-135],[-121,-86],[-73,-53],
  [53,76],[89,124],[137,176],[187,195]];
export const canopyWidth=5.6,canopyDepth=4.4,marketAisle=281;
export const marketGroups=limits.map(([left,right],index)=>{
  const side=index%2 ? 1 : -1;
  const count=Math.floor((right-left)/6.4);
  const x=(left+right)/2,z=marketAisle+side*5.9;
  const bays=Array.from({length:count},(_,i)=>x+(i-(count-1)/2)*6.4);
  return {x,z,side,bays};
});
export const marketBays=marketGroups.flatMap(({z,side,bays})=>bays.map(x=>({x,z,side})));
export const marketPosts=[-2.55,2.55].flatMap(x=>[-1.8,1.8].map(z=>[x,z]));
export const marketBarriers=marketBays.flatMap(({x,z,side})=>[
  {x,z:z+side*.45,w:4.8,d:1.05},
  ...marketPosts.map(([dx,dz])=>({x:x+dx,z:z+dz,w:.14,d:.14})),
]);
