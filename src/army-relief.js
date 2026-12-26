import {BufferGeometry,Float32BufferAttribute} from 'three';

// Interpretive procession. Each convex facet slopes back into the stone.
// The panel faces +X and u measures distance along the wing.
function reliefGeometry(direction){
  const vertices=[],uv=[];
  function point(u,v,h){
    vertices.push(h,v,u*direction);
    uv.push((u*direction+9)/18,(v+3)/6);
  }
  function facet(outline,x,y,peak,edge=-.01){
    for(let i=0;i<outline.length;i++){
      const [a,b]=outline[i],[c,d]=outline[(i+1)%outline.length];
      const area=((c-a)*(y-b)-(d-b)*(x-a))*direction;
      if(Math.abs(area)<1e-7)continue;
      if(area>0){point(c,d,edge);point(a,b,edge);}
      else {point(a,b,edge);point(c,d,edge);}
      point(x,y,peak);
    }
  }
  function oval(x,y,w,h,peak,edge){
    facet(Array.from({length:20},(_,i)=>{
      const angle=i*Math.PI/10;
      return [x+w*Math.cos(angle),y+h*Math.sin(angle)];
    }),x,y,peak,edge);
  }
  function stroke(a,b,c,d,r,t,depth){
    const k=Math.hypot(c-a,d-b),u=(b-d)/k,v=(c-a)/k;
    facet([[a+r*u,b+r*v],[c+t*u,d+t*v],[c-t*u,d-t*v],[a-r*u,b-r*v]],
      (a+c)/2,(b+d)/2,depth);
  }
  for(let i=-3;i<=3;i++){
    const x=i*2.44,y=1.49+.075*Math.cos(3*i),stride=i%2?.61:.82;
    // Shaft, leaf-shaped tip and the hand above the rim of the shield.
    stroke(x+.73,-2.45,x+1.02,2.36,.055,.046,.19);
    facet([[x+.94,2.24],[x+1.05,2.86],[x+1.14,2.25],[x+1.03,2.13]],x+1.04,2.32,.27);
    stroke(x+.19,.92,x+.57,.4,.26,.18,.29);
    stroke(x+.55,.42,x+.93,1.04,.18,.12,.34);
    oval(x+.94,1.03,.14,.18,.41);
    // Alternating strides, bent knees, greaves and sandals.
    for(const sign of [-1,1]){
      const knee=x+sign*stride*.67+.19,heel=x+sign*stride;
      stroke(x+.15*sign,-.43,knee,-1.48,.3,.19,.32);
      stroke(knee,-1.42,heel,-2.49,.2,.1,.28);
      oval(knee,-1.44,.17,.19,.34);
      facet([[heel-.14,-2.38],[heel+.12,-2.38],[heel+.41,-2.59],[heel+.4,-2.7],[heel-.18,-2.7]],heel,-2.56,.27);
    }
    // Mantle folds, tunic, neck and helmet in profile.
    for(let j=0;j<4;j++)stroke(x-.32,1.15,x-1.18+j*.39,-.84+.07*j,.11,.24,.22+j*.025);
    facet([[x-.52,1.13],[x+.32,1.2],[x+.39,.11],[x+.64,-.72],[x-.62,-.81]],x,.36,.42);
    stroke(x,1.03,x+.08,y,.25,.18,.28);
    facet([[x-.23,y+.21],[x+.32,y+.22],[x+.45,y-.03],[x+.33,y-.07],[x+.29,y-.28],[x-.15,y-.24]],x+.14,y,.39);
    facet([[x-.36,y-.16],[x-.41,y+.27],[x-.29,y+.5],[x+.06,y+.58],[x+.33,y+.43],[x+.49,y+.19],[x+.01,y+.09]],x-.04,y+.3,.45);
    stroke(x-.28,y+.12,x-.15,y-.25,.15,.06,.43);
    // Raised rim, recessed field and boss.
    const u=x-.22,v=.26+.12*Math.sin(i*2);
    oval(u,v,.95,1.04,.44,.14);
    oval(u,v,.86,.95,.53,.28);
    oval(u,v,.22,.24,.69,.5);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function wingPanel({box,add},v){
  box(-47.8,38,v,.8,6,18,.68);
  add(reliefGeometry(v<1261?1:-1),-47.4,38,v,1.19);
  for(const s of [-1,1]){
    box(-47.2,38,v+s*9.36,1.16,6.02,.72,1.2);
    box(-47.2,38+s*3.36,v,1.16,.72,19.44,1.2);
    box(-47.35,38+s*3.86,v,.96,.32,20.1,.9);
  }
}
