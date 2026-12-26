import * as T from 'three';

// Units are relative, each frontage is normalised for photographic comparison.
// Facing the front from the avenue, left corresponds to south.
export const studies={
  aeg:{name:'AEG',author:'Peter Behrens e sviluppi successivi',width:220,top:47,
    evidence:'Tre corti, tre ingressi centrali, ali scandite da grandi aperture al piano terra. Pianta pubblicata nel 1939 e plastico rielaborato in momenti diversi.',
    limit:'Profondità dei corpi, raccordi di quota e facciate interne sono semplificati.',
    photos:[['47-n-24_Sep-296_1','Fronte est','01030047'],['47-n-28_Sep-296_4','Portale','01030051'],['47-n-30_Sep-296_6','Corte ovest','01030053'],['47-n-29_Sep-296_5','Lato sud','01030052']]},
  hotel:{name:'Hotel II',author:'Cäsar Pinnau · 1941',width:240,top:110,
    evidence:'Haus Bremen a sinistra, albergo al centro, Feuersozietät a destra. Torre arretrata, corti gemelle e sala absidata sul retro.',
    limit:'La torre segue il plastico. Numero dei livelli, retro e sistemazione delle corti sono approssimativi.',
    photos:[['48-f-17_Sep-397_1','Fronte','01030366'],['48-f-18_Sep-397_2','Vista obliqua','01030367'],['49-e-24_Sep-575_2','Piano terreno','01030914'],['49-e-23_Sep-575_1','Pianta I','01030913'],['49-e-25_Sep-575_3','Pianta III','01030915'],['49-e-26_Sep-575_4','Pianta IV','01030916']]},
  rva:{name:'Reichsversicherungsamt',author:'Helmut Hentrich e Hans Heuser',width:160,top:49,
    evidence:'Blocco a sud dell’AEG. Ingresso tripartito, arcate lungo la strada, quattro registri superiori e attico arretrato.',
    limit:'Studio del fronte e dei risvolti. Il volume si interrompe dopo la prima ala perché manca il riscontro della pianta.',
    photos:[['48-e-9_Sep-386_1','Fronte est','01030321'],['48-e-10_Sep-386_2','Angolo sud-est','01030322']]}
};

export function palace(id){
  const {width:w}=studies[id],root=new T.Group(),stock=new Map();
  const stone=0xe3d8c4,trim=0xfff4df,base=0xbab09e,shade=0x434343,glass=0x364650,roof=0x736e67;
  function piece(g,color,x,y,z,angle=0){
    if(!stock.has(color))stock.set(color,new Map());
    const batch=stock.get(color);
    if(!batch.has(g))batch.set(g,[]);
    batch.get(g).push(new T.Matrix4().makeRotationY(angle).setPosition(x,y,z));
  }
  const cube=new T.BoxGeometry(),arc=new T.CylinderGeometry(1,1,1,24);
  function box(x,y,z,a,b,c,color=stone){
    piece(cube,color,x,y,z);
    stock.get(color).get(cube).at(-1).scale(new T.Vector3(a,b,c));
  }
  function face(x,z,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle);
    const panel=(u,y,v,a,b,d,k)=>box(x+u*c+v*s,y,z-u*s+v*c,Math.abs(c)>.5?a:d,b,Math.abs(c)>.5?d:a,k);
    function pane(u,y,b,h,arched=false,k=glass){
      const r=b/2;
      if(arched){
        // Half-round arch head projects from the same plane as the jambs.
        for(let i=0;i<12;i++){
          const dy=r/12,dx=Math.sqrt(r*r-((i+.5)*dy)**2);
          panel(u,y+h-r+(i+.5)*dy,.15,dx*2,dy+.01,.36,k);
        }
        h-=r;
      }
      panel(u,y+h/2,.15,b,h,.36,k);
      panel(u,y-.09,.27,b+.46,.21,.65,trim);
      for(const t of [-1,1])panel(u+t*(r+.12),y+h/2,.25,.22,h,.51,trim);
      if(!arched)panel(u,y+h,.24,b+.58,.32,.61,trim);
      if(k===glass){
        panel(u,y+h*.64,.37,b,.1,.13,base);
        panel(u,y+h*.5,.37,.1,h,.13,base);
      }
    }
    return {panel,pane};
  }
  function range(x,z,width,depth,h){
    box(x,h/2,z,width,h,depth);
    box(x,h,z,width+1,.66,depth+1,trim);
    box(x,h+.4,z,width-1,.19,depth-1,roof);
  }
  function windows(f,width,n,rows,bottom,step){
    for(let i=0;i<n;i++)for(let j=0;j<rows;j++)f.pane((i+.5-n/2)*width/n,bottom+j*step,1.7,step*.57);
  }
  const hotel=id==='hotel',aeg=id==='aeg';
  const h=hotel?35:aeg?39:42,d=hotel?18:22;
  range(0,-d/2,w,d,h);
  const front=face(0,0);
  for(const [y,b,v] of [[.65,1.3,.6],[9,.89,1.1],[h-6,1.12,1.65],[h-5,.28,1.35],[h,.65,1.1]]){
    front.panel(0,y,v/2,w+.6,b,v,y<1?base:trim);
  }
  for(const side of [-1,1]){
    const lateral=face(side*w/2,-d/2,side*Math.PI/2);
    windows(lateral,d-1,5,4,10,(h-16)/4);
    for(let i=-2;i<=2;i++)lateral.pane(i*(d-1)/5,.2,2.82,7.7,!aeg,shade);
    const n=hotel?24:aeg?22:11,half=hotel?13:aeg?12:11;
    const pitch=(w/2-half-2)/n;
    for(let i=0;i<n;i++){
      const u=side*(half+pitch*(i+.5));
      if(!aeg||i%2===0)front.pane(aeg?u+side*pitch/2:u,.25,aeg?6.3:pitch*.68,7.5,!aeg,shade);
      const rows=hotel?3:4,step=(h-16)/rows;
      for(let j=0;j<rows;j++)front.pane(u,10+j*step,pitch*.45,step*.59);
      if(!aeg||i<21)front.pane(u,h-4.42,pitch*.46,3,hotel);
      if(id==='rva'||hotel&&i%2===0)front.panel(u-side*pitch/2,(h+3)/2,.58,.58,h-15,.89,trim);
    }
    if(!aeg){
      const p=side*(w/2-6);
      front.panel(p,h+4,.3,.23,8,.23,shade);
      for(const u of hotel?[side*69,side*73]:[side*68])
        front.panel(u,(h-6)/2,.92,2.4,h-6,1.78,stone);
    }
  }
  const core=aeg?28:hotel?26:24;
  const crown=aeg?46:10;
  box(0,crown/2,1,core,crown,2.3);
  box(0,crown,1,core+2,1,4,trim);
  const entry=face(0,2.22);
  for(const side of [-1,0,1]){
    entry.pane(side*6,.1,4.1,8,!aeg,shade);
    if(aeg)entry.pane(side*6,12,3.3,11);
  }
  if(aeg){
    for(let i=-3;i<=3;i++)for(const y of [26,33])entry.pane(i*3.25,y,1.87,5.45);
    for(const y of [10,24,39])entry.panel(0,y,.3,24,.82,1.45,trim);
  }else {
    windows(front,20,hotel?5:3,hotel?3:4,10,(h-16)/(hotel?3:4));
    for(let i=-2;i<=2;i++)front.pane(i*4,h-4.42,1.93,3,hotel);
  }
  if(id!=='rva'){
    const posts=hotel?[-83,-53,0,55]:[-90,-31,33,92];
    for(const [i,u] of posts.entries()){
      const len=aeg?[130,50,50,34][i]:54;
      range(u,-d-len/2,12,len,h-4);
      for(const t of [-1,1])windows(face(u+t*6,-d-len/2,t*Math.PI/2),len-2,Math.round(len/5),5,2,5.5);
    }
    for(let i=1;i<posts.length;i++){
      const left=posts[i-1],right=posts[i],mid=(right+left)/2,run=right-left-12;
      const back=aeg?(i===3?34:50):54;
      range(mid,-d-back+6,run,12,h-5);
      windows(face(mid,-d-back+12),run-2,Math.floor(run/5),4,4,6);
      windows(face(mid,-d,Math.PI),run-2,Math.floor(run/5),5,2,6);
      if(hotel&&i>=2)box(mid,.16,-d-21,run-6,.3,30,0x879072);
    }
  }
  if(hotel){
    range(0,-63,50,29,82);
    range(0,-63,39,24,100);
    range(0,-95,27,35,21);
    piece(arc,stone,0,10.5,-112);stock.get(stone).get(arc).at(-1).scale(new T.Vector3(13.5,21,13.5));
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2,s=Math.sin(a),c=Math.cos(a),off=j%2?25:14.5;
      windows(face(s*off,-63+c*off,a),j%2?25:46,j%2?6:11,10,36,4.28);
      windows(face(s*(j%2?19.5:12),-63+c*(j%2?19.5:12),a),j%2?20:36,j%2?6:11,1,85,20);
    }
    for(const s of [-1,1])for(const t of [-1,1])box(s*19.4,104,-63+t*11.8,.36,9,.36,shade);
  }
  for(const [color,batch] of stock)for(const [g,matrices] of batch){
    const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({color}),matrices.length);
    matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));
    m.castShadow=m.receiveShadow=true;root.add(m);
  }
  return root;
}
