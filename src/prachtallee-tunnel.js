import * as T from 'three';
import {turn,exit,motorHeight,openLength,rampCentre,rampHalf} from './prachtallee-plan.js';

// Open ramps meet a buried slab beneath the pedestrian forecourt.
export function underpass(parent){
  const group=new T.Group();
  group.name='Prachtallee · underpass';
  parent.add(group);
  const faces=[],colors=[],lights=[];
  function face(a,b,c,d,hex){
    const color=new T.Color(hex);
    for(const v of [a,b,c,a,c,d]){
      faces.push(...v);colors.push(color.r,color.g,color.b);
    }
  }
  function box(x,y,z,w,h,d,tint){
    const a=x-w/2,b=x+w/2,u=y-h/2,v=y+h/2,l=z-d/2,r=z+d/2;
    face([a,v,l],[a,v,r],[b,v,r],[b,v,l],tint);
    face([a,u,r],[a,u,l],[b,u,l],[b,u,r],tint);
    face([a,u,l],[a,v,l],[b,v,l],[b,u,l],tint);
    face([a,u,r],[b,u,r],[b,v,r],[a,v,r],tint);
    face([a,u,l],[a,u,r],[a,v,r],[a,v,l],tint);
    face([b,u,l],[b,v,l],[b,v,r],[b,u,r],tint);
  }
  for(const sign of [-1,1]){
    const x=sign*rampCentre;
    for(let z=turn;z<exit;z+=3){
      const end=Math.min(z+3,exit),a=motorHeight(z),b=motorHeight(end);
      const strip=(left,right,y,h,tint)=>face(
        [x+left,a+y,z],[x+left,b+y,end],[x+right,b+h,end],[x+right,a+h,z],tint);
      const depth=Math.min(z-turn,exit-end);
      const open=depth<openLength;
      const soffit=-.32;
      const step=Math.round((z-turn)/3);
      strip(-rampHalf,rampHalf,-.042,-.042,open?0x616266:0x36393d);
      strip(sign*.11,sign*3.39,-.028,-.028,open?0x825e52:0x493735);
      if(step%3===1)strip(-.075,.075,-.012,-.012,0xe9e4ce);
      if(!open)strip(-rampHalf,rampHalf,soffit-a,soffit-b,0x303538);
      for(const s of [-1,1]){
        const edge=s*rampHalf,top=open?.54:soffit;
        face([x+edge,a-.04,z],[x+edge,b-.04,end],[x+edge,top,end],[x+edge,top,z],0xb8b09f);
        strip(s*3.28,s*3.41,-.008,-.008,0xe9e4ce);
        strip(s*3.51,edge,.11,.11,0x9c9688);
        strip(s*3.51,s*3.51,-.04,.11,0x55595c);
        if(open){
          const rail=x+s*(rampHalf+.18);
          box(rail,.59,z+1.5,.41,.2,3,0xbfb6a2);
          box(rail,1.02,z+1.5,.065,.81,.065,0x464d4e);
          for(const h of [.96,1.42])box(rail,h,z+1.5,.085,.075,3,0x484e4c);
          if(depth>=48 && step%3===0)lights.push([x+s*4.04,a+.68,z+1,.08,.1,1.65]);
        }else if(step%3===0)lights.push([x+s*2.6,soffit-.08,z+1,.16,.09,1.85]);
      }
    }
    for(const z of [turn+openLength,exit-openLength]){
      face([x-rampHalf,-.32,z],[x+rampHalf,-.32,z],[x+rampHalf,.5,z],[x-rampHalf,.5,z],0x79776d);
      box(x,.58,z,2*rampHalf+.8,.16,.36,0xbfb6a2);
      for(let j=-4;j<=4;j+=2)box(x+j,1.02,z,.065,.81,.065,0x464d4e);
      for(const h of [.96,1.42])box(x,h,z,2*rampHalf+.4,.075,.085,0x484e4c);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(faces,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const shell=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  shell.name='Open ramps and buried carriageways';
  group.add(shell);
  const light=new T.MeshBasicMaterial({color:0xffe8c2});
  light.sunlit=new T.MeshStandardMaterial({color:0xffe4bd,emissive:0xffdc9d,emissiveIntensity:1.45});
  const lines=new T.InstancedMesh(new T.BoxGeometry(),light,lights.length);
  const matrix=new T.Matrix4();
  lights.forEach(([x,y,z,w,h,d],i)=>lines.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z)));
  group.add(lines);
}
