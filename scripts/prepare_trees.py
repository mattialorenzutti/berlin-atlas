"""Berlin WFS Baumbestand (dl-de/zero-2-0). Run from the repository root."""
import csv, subprocess, struct
from collections import defaultdict
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

def page(job):
    layer,start=job
    path=Path('raw',f'{layer}-{start}.csv')
    if not path.exists():
        url=('https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&request=GetFeature'
             f'&version=2.0.0&typeNames=baumbestand:{layer}&count=25000&startIndex={start}'
             '&propertyName=geom,baumhoehe,kronedurch&sortBy=gisid&outputFormat=csv&srsName=EPSG:25833')
        data=subprocess.check_output(['curl','--compressed','-fsSL','--retry','4',url])
        if not data.startswith(b'FID,'): raise ValueError(data[:200])
        path.write_bytes(data)
    print(path,flush=True)
    return path

def run():
    Path('raw').mkdir(exist_ok=True)
    layers={'anlagenbaeume':527780,'strassenbaeume':434765}
    jobs=[(layer,i) for layer,total in layers.items() for i in range(0,total,25000)]
    groups=defaultdict(bytearray)
    with ThreadPoolExecutor(3) as pool:
        for path in pool.map(page,jobs):
            with path.open() as f:
                for row in csv.DictReader(f):
                    if not row['geom'].startswith('POINT ('): continue
                    east,north=map(float,row['geom'][7:-1].split())
                    x,z=round((east-391000)*10),round((5820000-north)*10)
                    if abs(x)>300000 or abs(z)>300000: continue
                    h=float(row['baumhoehe'] or 0)
                    d=float(row['kronedurch'] or 0)
                    h=h if 2<=h<=50 else 10
                    d=d if 1<=d<=32 else min(h*.6,10)
                    groups[x//2500,z//2500].extend(struct.pack('<HHBB',x%2500,z%2500,round(h*4),round(d*4)))
    with Path('public/data/trees.bin').open('wb') as out:
        for (x,z),data in sorted(groups.items()):
            out.write(struct.pack('<hhH',x,z,len(data)//6))
            out.write(data)
    print(len(groups),sum(len(v)//6 for v in groups.values()))
if __name__=='__main__': run()
