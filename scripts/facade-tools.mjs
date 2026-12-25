// Bake the approved preview's sRGB mix into the asset. The broad differences
// in the photographed glass come from reflected sky and neighbouring buildings.
// Compress just that component about its mean, leaving fine mullions intact.
async function gradeFacade(sharp,name,data,width,height){
  const entrance=name.endsWith('-lobby') || name.endsWith('-portico');
  const bias=entrance ? [64,66,69] : name.startsWith('Kollhoff') ? [94,90,87]
    : name==='BahnTower' ? [67,69,69] : [78,79,81];
  const reduction=name==='Piano-glass' ? .40 : name==='BahnTower' ? .25 : name.endsWith('-lobby') ? .18 : 0;
  let broad,mean=0;
  if(reduction){
    broad=await sharp(data,{raw:{width,height,channels:3}}).greyscale()
      .blur(Math.max(4,width/32)).raw().toBuffer();
    mean=broad.reduce((sum,value)=>sum+value,0)/broad.length;
  }
  for(let i=0;i<data.length;i+=3){
    const reflection=broad ? (broad[i/3]-mean)*reduction : 0;
    for(let k=0;k<3;k++){
      data[i+k]=Math.round(bias[k]+.45*(data[i+k]-reflection));
    }
  }
}

export function photoMaterial(doc,sharp,root){
  return async function material(name,source,width,height,project,gain=1,grade=name){
    const data=Buffer.alloc(width*height*3),stride=source.info.width*3;
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const [x,y]=project((i+.5)/width,(j+.5)/height);
      const a=Math.floor(x),b=Math.floor(y),s=x-a,t=y-b;
      for(let k=0;k<3;k++){
        const p=b*stride+a*3+k,q=p+stride,im=source.data;
        const color=((1-s)*im[p]+s*im[p+3])*(1-t)+((1-s)*im[q]+s*im[q+3])*t;
        data[3*(j*width+i)+k]=Math.min(255,Math.round(color*gain));
      }
    }
    await gradeFacade(sharp,grade,data,width,height);
    const jpeg=await sharp(data,{raw:{width,height,channels:3}}).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer();
    if(process.env.PREVIEW)await sharp(jpeg).toFile(root+name+'.jpg');
    const tex=doc.createTexture(name).setImage(jpeg).setMimeType('image/jpeg');
    return doc.createMaterial(name).setDoubleSided(true).setBaseColorTexture(tex);
  };
}
// Perspective quadrilaterals in the two reference photographs.
export function quad(x,y,tl,tr,bl,br){
  const dx=tr[0]-br[0],dy=tr[1]-br[1],ex=bl[0]-br[0],ey=bl[1]-br[1];
  const sx=tl[0]-tr[0]-bl[0]+br[0],sy=tl[1]-tr[1]-bl[1]+br[1];
  const g=(sx*ey-sy*ex)/(dx*ey-dy*ex),h=(dx*sy-dy*sx)/(dx*ey-dy*ex);
  return (u,v)=>[x,y].map((o,i)=>o+(tl[i]*(1-u-v)+tr[i]*u*(1+g)+bl[i]*v*(1+h))/(1+g*u+h*v));
}
export function clip(points,height,above){
  const out=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(above?a.y>=height:a.y<=height)out.push(a);
    if((a.y-height)*(b.y-height)<0)out.push(a.clone().lerp(b,(height-a.y)/(b.y-a.y)));
  }
  return out;
}
