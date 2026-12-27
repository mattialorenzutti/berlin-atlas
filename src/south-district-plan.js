// GBI February 1942, Fotobestand W. Schäche. Coordinates are local to the
// north-up crop from (230, 2310) to (970, 2830) in the 1200 × 3141 image.
import {districtPoint,districtRect} from './south-district-pads.js';
export {districtPoint};

export const districtWings=[],districtLots=[];

// Each rectangle is [west, north, east, south]. IDs identify traced groups.
// Heights and the simplification of small cuts and curved walls are studies.
function lot(name,h,rects){
  const bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const [west,north,east,south] of rects){
    districtWings.push({...districtRect(west,north,east,south),h,lot:name});
    bounds[0]=Math.min(bounds[0],west);
    bounds[1]=Math.min(bounds[1],north);
    bounds[2]=Math.max(bounds[2],east);
    bounds[3]=Math.max(bounds[3],south);
  }
  districtLots.push({...districtRect(...bounds),name});
}

// West row behind the arch. The two large courts on either side of the
// divided interior range stay open. The existing avenue ends north of y109.
lot('SW01',28,[
  [177,109,218,118],[177,118,184,144],[205,118,218,145],
  [195,124,205,140],[218,125,221,136],[221,109,227,153],
  [177,144,205,153],[205,145,221,153]
]);
lot('SW02',34,[
  [227,145,242,153],[240,109,251,145],
  [242,145,307,154],[251,109,285,117],[251,117,266,145],
  [266,120,289,145],[285,109,295,120],[289,126,294,145],
  [295,109,307,121],[303,121,307,145]
]);

// West of the long forecourt. The outlying bars follow the curving street.
// SW03 is a continuous spine with short, staggered transverse pieces.
lot('SW03',26,[
  [88,165,138,170],[102,170,123,238],[98,175,102,184],[123,172,127,183],
  [97,192,102,201],[123,190,128,199],[98,209,102,220],[123,208,127,219],
  [97,228,102,238],[123,225,126,235],[51,238,138,243],
  [80,177,87,199],[80,207,87,230],[61,195,65,230],
  [12,224,61,229],[37,229,42,238],[61,230,65,238]
]);
lot('SW04',31,[
  [145,165,185,171],[145,171,151,185],[179,171,185,185],
  [145,185,185,192],[152,192,180,213],
  [145,213,156,243],[175,213,185,243]
]);
// Small buildings at opposite ends of the planted strip.
lot('SW05',18,[
  [193,165,215,170],[193,170,198,174],[210,170,215,174],[193,174,215,179],
  [193,227,215,231],[193,231,198,238],[210,231,215,238],[193,238,215,243]
]);

// Rectangular courts to the west and an open circular court to the east.
// The stepped inner rim follows the round void and keeps the east breach.
lot('SW06',35,[
  [226,165,265,173],[226,173,231,239],[241,173,248,239],
  [260,173,265,239],[231,193,241,200],[231,209,241,216],
  [248,192,260,200],[248,209,260,216],[226,239,265,244],
  [265,165,306,173],[276,173,286,184],[301,173,306,184],
  [265,184,308,190],[265,190,276,193],[294,190,308,194],
  [265,193,273,197],[298,194,308,199],[265,197,270,211],
  [301,207,308,212],[265,211,273,215],[298,212,308,217],
  [265,215,277,219],[293,217,308,219],[265,219,308,225],
  [276,225,286,238],[302,225,306,238],[265,238,306,244]
]);

// The western end of the transverse station approach. The range follows
// the plan's stepped frontage beside the rail area.
lot('SW07',25,[
  [106,252,129,260],[106,260,112,307],[122,260,129,396],
  [112,270,122,275],[112,287,122,292],[20,274,106,289],
  [25,271,40,274],[48,270,65,274],[75,270,90,274],
  [25,289,41,292],[49,289,66,292],[76,289,94,292],
  [15,307,122,314]
]);
lot('SW08',30,[
  [141,258,190,265],[141,265,149,311],[182,265,190,311],
  [138,311,193,317],[145,317,154,386],[177,317,186,386],
  [154,334,177,340],[154,360,177,366],[142,386,190,393]
]);
lot('SW09',33,[
  [198,253,255,262],[198,262,206,314],[246,262,255,314],
  [220,262,229,274],[206,288,246,296],[220,296,228,310],
  [195,310,198,317],[206,310,246,314],[198,314,255,317],
  [209,317,216,388],[231,317,241,388],
  [198,334,209,342],[216,334,231,342],[241,334,255,342],
  [198,358,209,365],[216,358,231,365],[241,358,255,365],
  [198,385,209,388],[241,385,255,388],[198,388,255,394],
  [247,394,255,400]
]);
lot('SW10',35,[
  [262,253,307,260],[262,260,270,396],[301,260,307,292],
  [270,269,301,275],[289,275,301,282],[270,282,301,287],
  [270,292,308,299],[270,299,278,308],[302,299,308,304],
  [257,322,262,335],[257,344,262,357],[258,367,262,373],
  [270,382,275,399],[262,396,270,399]
]);

// East frontages start at x442 to keep the existing service road clear.
// Variable-width light courts separate the upper wings and the two ranges
// on either side of the long narrow court farther south.
lot('SE01',36,[
  [442,109,469,116],[487,109,529,116],[544,109,563,141],
  [442,116,487,172],[502,116,529,157],[529,141,563,147],
  [529,147,535,173],[500,157,508,172],[508,157,529,164],
  [508,168,529,174],[487,162,500,172]
]);
lot('SE02',35,[
  [498,174,509,237],[527,174,535,237],[498,237,535,241],
  [442,232,487,237],[487,229,498,237]
]);
lot('SE03',34,[
  [442,237,484,248],[442,248,481,278],[481,253,489,268],
  [489,241,506,266],[506,251,535,261],[499,266,517,284],
  [499,284,515,306],[442,278,451,302],[479,278,483,298],
  [451,298,481,302],[442,302,481,309],[481,298,487,306],
  [481,306,499,312],[499,306,518,312]
]);
// Narrow south return to the small plaza. The round symbol in the plaza
// stays within the open area of the public realm.
lot('SE04',24,[
  [518,306,562,312],[557,269,562,306],[535,258,551,265]
]);
lot('SE05',28,[
  [455,309,481,319],[455,319,476,337],[455,337,479,377],
  [455,377,526,384],[450,384,459,393],[474,384,480,393],
  [450,393,526,398],[526,312,532,333],[540,312,546,333],
  [523,333,553,338],[523,338,530,350],[546,338,553,350],
  [523,350,553,356],[526,356,532,377],[540,356,546,377],
  [526,377,546,384],[526,384,532,396],[540,384,546,396],
  [526,396,546,400]
]);

// The circular white space in SW06 opens east. Finish the raster's stepped
// inner boundary with an annular lining, keeping the throat accessible.
export const courtRim={...districtPoint(285,204),inner:38.9,outer:49,gap:.29};
export function rimBlocked(x,z){
  const dx=x-courtRim.x,dz=z-courtRim.z;
  if(Math.abs(dx)>50 || Math.abs(dz)>50)return false;
  const r=Math.hypot(dx,dz);
  return r>=courtRim.inner-.5 && r<=courtRim.outer+.33 && Math.abs(Math.atan2(dz,dx))>=courtRim.gap-.008;
}
