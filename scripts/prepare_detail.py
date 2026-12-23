"""Build citywide Berlin mesh from official Berlin LoD2 CityGML, EPSG:25833.
Install numpy, lxml and mapbox-earcut. Run from repository root.
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import subprocess, re, zipfile
import numpy as np
import mapbox_earcut as ear
from lxml import etree

def triangulate(poly):
    rings = [np.fromstring(p.text,sep=' ').reshape(-1,3)[:-1]
             for p in poly.iter('{*}posList')]
    if not rings or len(rings[0]) < 3:
        return None
    v = np.concatenate(rings)
    if len(v)==3:
        return v
    # Project to the dominant plane, including vertical walls.
    a = rings[0]
    n = np.cross(a[1:-1]-a[0],a[2:]-a[0]).sum(axis=0)
    flat = np.delete(v,abs(n).argmax(),axis=1)
    return v[ear.triangulate_float64(flat,np.cumsum(list(map(len,rings)),dtype=np.uint32))]

def tile(key):
    archive = Path('raw') / (key+'.zip')
    if not zipfile.is_zipfile(archive):
        subprocess.run(['curl','-fsSL','--retry','4','--max-time','120',
            'https://gdi.berlin.de/data/a_lod2/atom/LoD2_'+key+'.zip','-o',archive],check=True)
    data = bytearray()
    members = 0
    with subprocess.Popen(['unzip','-p',archive],stdout=subprocess.PIPE) as stream:
        for _,obj in etree.iterparse(stream.stdout,events=('end',),tag='{*}cityObjectMember',huge_tree=True):
            members += 1
            faces = []
            for surface in obj.iter('{*}RoofSurface','{*}WallSurface'):
                for poly in surface.iter('{*}Polygon'):
                    t = triangulate(poly)
                    if t is not None and len(t):
                        faces.append(t)
            if faces:
                v=np.concatenate(faces)
                # Local decimetres, relative to flat ground. One uint32 vertex count per building.
                v = (v-[391000,5820000,v[:,2].min()]) * [10,-10,10]
                x,y=map(int,key.split('_'))
                v[:,0]-=(x-391)*10000
                v[:,1]+=(y-5820)*10000
                assert abs(v).max()<32767
                data.extend(len(v).to_bytes(4,'little'))
                data.extend(v[:,[0,2,1]].round().astype('<i2').tobytes())
            obj.clear()
            while obj.getprevious() is not None:
                del obj.getparent()[0]
        if stream.wait() or (members and not data):
            raise ValueError(key)
    if not members:
        Path('raw',key+'.empty').touch()
        return
    dest = Path('public/data/detail',key+'.bin')
    temp = dest.with_suffix('.tmp')
    temp.write_bytes(data)
    temp.replace(dest)
    print(key,len(data),flush=True)

if __name__=='__main__':
    Path('public/data/detail').mkdir(exist_ok=True)
    Path('raw').mkdir(exist_ok=True)
    if not Path('raw/lod2.atom').exists():
        subprocess.run(['curl','-fsSL','https://gdi.berlin.de/data/a_lod2/atom/0.atom','-o','raw/lod2.atom'],check=True)
    keys=sorted(set(re.findall(r'LoD2_(\d+_\d+)\.zip',Path('raw/lod2.atom').read_text())))
    assert keys
    with ProcessPoolExecutor(8) as pool:
        tasks={key:pool.submit(tile,key) for key in keys if not Path('public/data/detail',key+'.bin').exists()}
        failed=[]
        for key,task in tasks.items():
            try: task.result()
            except Exception as error:
                print('FAIL',key,error,flush=True)
                failed.append(key)
        if failed: raise SystemExit(str(failed))
