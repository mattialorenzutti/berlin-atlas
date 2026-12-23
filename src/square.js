// Distances in the Great Hall frame, with +Z towards the avenue.
// See docs/alignment.md for the 1942 overlay and the elevation references.
export const square={x:0,z:281.5,w:420,d:247};
export const entrance=44; // half the south opening
export const governmentSites=[
  {name:'Palace',x:-407,z:283,w:394,d:244},
  {name:'Chancellery',x:-202,z:441,w:316,d:72},
  {name:'OKW',x:176,z:441,w:264,d:72},
  {name:'Reichstag extension',x:260,z:54,w:164,d:252}
];

export function squareBuildings({box,drum,addPanel}){
  // West side. The three wings surround a garden open towards the west.
  // No regular window grid on the paired-column elevation facing the square.
  box(-238,21,282,56,42,246);
  for(const y of [3,35,42])box(-238,y,282,59,1.8,247,1.15);
  box(-237,46,282,51,8,86);
  box(-237,50,282,55,1.5,90,1.17);
  box(-209,18,282,2,29,224,.34);
  for(let j=-10;j<=10;j++){
    if(!j)continue;
    for(const delta of [-1.75,1.75]){
      const z=282+j*10.4+delta;
      drum(-204,18,z,1.25,29,1.14,10);
      box(-204,3.8,z,3.3,1.5,3.3);
      box(-204,32,z,3.3,1.4,3.3);
    }
  }
  box(-206,34,282,12,3,232,1.13);
  box(-207,9,282,5,17,15,.22);
  box(-207,21,282,5,14,7,.18);
  box(-201,14,282,13,1.3,22,1.21);
  box(-195,15.5,282,1,2,22);
  for(const sign of [-1,1]){
    const z=282+sign*115;
    box(-210,21,z,22,42,17);
    box(-210,43,z,24,2,19,1.18);
    box(-199,21,z,2,30,10,.56);
  }
  // Recessed garden paths and a central reflecting pool behind the palace.
  addPanel(-432,1,291,324,1,142,'#536951');
  addPanel(-432,1.7,291,324,.5,10,'#c4bfb1');
  addPanel(-432,1.7,291,11,.5,142,'#c4bfb1');
  addPanel(-432,2,291,86,.7,30,'#d6cdb8');
  addPanel(-432,2.4,291,81,.3,25,'#376875');

  for(const side of [-1,1]){
    // Arcaded links across the shoulders of the hall.
    const x=side*181;
    for(let j=-3;j<=3;j++)drum(x+j*6,10,152,1,20,1.15,8);
    box(x,21,152,49,3,11);
    box(side*197,14,152,14,28,17);
    box(side*197,29,152,16,2,19,1.18);
    // Raised end bays flanking the principal entrance to the avenue.
    const pier=side*(entrance+21);
    box(pier,25,440,42,50,74);
    box(pier,51,440,45,2,77,1.18);
    box(pier,54,440,34,5,66,.86);
    for(const face of [-1,1]){
      const z=440+face*37;
      box(pier,23,z,30,35,2,.28);
      for(let i=-2;i<=2;i++)drum(pier+i*6,23,z+face*2,1.45,35,1.15,10);
      box(pier,42,z,36,3,10);
    }
    for(const y of [4,45])box(pier,y,440,44,2,76,1.14);
    for(let i=-3;i<=3;i++){
      box(side*(entrance-.3),25,440+i*8,1,30,3.5,.44);
      box(side*(entrance-1),40,440+i*8,2,1.4,5,1.14);
    }
  }
  // East edge. Leave the existing Reichstag steps and its two courts clear.
  for(const z of [186,349]){
    box(256,10,z,86,20,10);
    for(let j=0;j<10;j++)drum(216+j*8,10,z-6,1,20,1.12,8);
    box(256,21,z-2,90,2,20);
  }
  // Extend the paving up to the west steps without covering the building.
  box(220,.25,269,20,.5,180,.59);
  box(260,.25,180,100,.5,12,.59);
  box(260,.25,351,100,.5,16,.59);
  // Low paving border leaves an unobstructed sightline through the centre.
  for(const sign of [-1,1]){
    box(sign*198,.58,281,4,.14,235,.81);
    box(sign*126,.58,395,140,.14,4,.81);
  }
}
