import {readFileSync} from 'node:fs';
import {conflicts} from '../src/scenario.js';
import {customBuilding} from '../src/landmarks.js';

// First map for the fixed 1942 camera. Use the same cadastral masks and
// decimetre precision as loadCity. Include a margin for panning and tablets.
export function packMap(){
  const read=name=>readFileSync(new URL('../public/data/'+name,import.meta.url));
  const words=name=>new Int16Array(Uint8Array.from(read(name+'.bin')).buffer);
  const {tiles,count}=JSON.parse(read('city.json'));
  const buildings=[],records=words('overview');
  let offset=0,removed=0;
  for(const [x,y,n] of tiles){
    const east=(x-391)*1000,north=(5820-y)*1000;
    for(let j=0;j<n;j++,offset+=5){
      const l=east*10+records[offset],r=east*10+records[offset+2];
      const t=north*10+records[offset+1],b=north*10+records[offset+3];
      const cx=(l+r)/20,cz=(t+b)/20,w=(r-l)/10,d=(b-t)/10;
      if(customBuilding(cx,cz,w,d))continue;
      if(conflicts(cx,cz,w,d)){removed++;continue}
      if(r>=-46500 && l<=16500 && b>=-33000 && t<=26000)
        buildings.push(cx,cz,w,d,records[offset+4]/10);
    }
  }
  if(offset!==records.length || offset!==count*5)throw Error('Invalid city data');
  const layers=['green','roads','water','bridges'].map(name=>{
    const xy=words(name),result=[];
    for(let j=0;j<xy.length;j+=6){
      if(Math.max(xy[j],xy[j+2],xy[j+4])< -4650 || Math.min(xy[j],xy[j+2],xy[j+4])>1650 ||
         Math.max(xy[j+1],xy[j+3],xy[j+5])< -3300 || Math.min(xy[j+1],xy[j+3],xy[j+5])>2600)continue;
      result.push(...xy.subarray(j,j+6));
    }
    return new Int16Array(result);
  });
  const header=new Uint32Array([count-removed,buildings.length,...layers.map(a=>a.length)]);
  return Buffer.concat([header,new Float32Array(buildings),...layers].map(a=>Buffer.from(a.buffer)));
}
