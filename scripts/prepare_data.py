#!/usr/bin/env python3
"""Stream the official 2019 Berlin LoD1 CityGML ZIP into compact bbox instances.
Requires Python 3, lxml, NumPy and Info-ZIP unzip (Deflate64 support).
"""
import argparse, concurrent.futures, json, math, os, struct, subprocess, tempfile, zipfile
from pathlib import Path
import numpy as np
from lxml import etree

SOURCE='https://gdi.berlin.de/data/a_lod1/atom/LoD1.zip'
ORIGIN=(391000,5820000)
GML='{http://www.opengis.net/gml}'
CORE='{http://www.opengis.net/citygml/1.0}'

def process(args):
    archive, member, dest = args
    p=subprocess.Popen(['unzip','-p',archive,member],stdout=subprocess.PIPE)
    result=[]; count=0
    try:
        for _, elem in etree.iterparse(p.stdout, events=('end',), tag=CORE+'cityObjectMember', huge_tree=True):
            lo=np.array([np.inf]*3); hi=-lo
            for pos in elem.iter(GML+'posList'):
                if not pos.text: continue
                a=np.fromstring(pos.text,sep=' ')
                if len(a)<9 or len(a)%3: continue
                a=a.reshape(-1,3); lo=np.minimum(lo,a.min(0)); hi=np.maximum(hi,a.max(0))
            if np.isfinite(lo).all() and np.isfinite(hi).all():
                w,d,h=hi-lo
                if 0<w<2000 and 0<d<2000 and 0<h<500:
                    x=(lo[0]+hi[0])/2-ORIGIN[0]; z=ORIGIN[1]-(lo[1]+hi[1])/2
                    result.extend((x,z,w,d,h));count+=1
            elem.clear()
            while elem.getprevious() is not None: del elem.getparent()[0]
    finally:
        p.stdout.close()
        status=p.wait()
        if status: raise RuntimeError(f'unzip failed: {member}: {status}')
    Path(dest).write_bytes(np.asarray(result,dtype='<f4').tobytes()); return count

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('archive',type=Path);ap.add_argument('--output',type=Path,default=Path('public/data'));ap.add_argument('--workers',type=int,default=6);ap.add_argument('--central-only',action='store_true'); args=ap.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(args.archive) as z: members=sorted(n for n in z.namelist() if n.lower().endswith('.xml'))
    if args.central_only: members=[n for n in members if any(n.startswith(f'LoD1_{x}_{y}') for x in range(387,397) for y in range(5815,5825))]
    with tempfile.TemporaryDirectory() as temp:
        tasks=[(str(args.archive.resolve()),n,str(Path(temp)/f'{i}.bin')) for i,n in enumerate(members)]
        with concurrent.futures.ProcessPoolExecutor(max_workers=args.workers) as pool:
            counts=[]
            for i,n in enumerate(pool.map(process,tasks)):
                counts.append(n)
                if i%25==0: print(f'{i+1}/{len(tasks)} tiles; {sum(counts):,} buildings',flush=True)
        with (args.output/'berlin.bin').open('wb') as out:
            for _,_,p in tasks: out.write(Path(p).read_bytes())
    meta=dict(count=sum(counts),tiles=len(members),origin=list(ORIGIN),crs='EPSG:25833',stride=5,fields=['x','z','width','depth','height'],source=SOURCE,sourceYear=2019,coverage='central sample' if args.central_only else 'citywide',representation='axis-aligned bounding volumes, flat terrain')
    (args.output/'berlin.json').write_text(json.dumps(meta,indent=2)+'\n'); print(meta)
if __name__=='__main__': main()
