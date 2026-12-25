"""Export the restored Potsdamer cluster as individual municipal solids.
uv run --with numpy --with mapbox-earcut --with lxml --with trimesh scripts/export_potsdamer.py
Run at repository root after prepare_detail.py. No design geometry is exported.
"""
from pathlib import Path
import json
import subprocess
import zipfile

import numpy as np
import trimesh
from lxml import etree
from prepare_detail import triangulate

# Local East, up, south in metres. Preserve the surveyed vertical offsets.
origin = np.array([389700, 5818900, 34])
scene = trimesh.Scene()
candidates = []
for key in ['389_5818', '389_5819']:
    with zipfile.ZipFile('raw/'+key+'.zip') as archive, archive.open(archive.namelist()[0]) as stream:
        for _, obj in etree.iterparse(stream, events=('end',), tag='{*}cityObjectMember'):
            rings = [np.fromstring(p.text,sep=' ').reshape(-1,3)
                     for part in obj.iter('{*}RoofSurface','{*}WallSurface')
                     for p in part.iter('{*}posList')]
            if rings:
                a = np.concatenate(rings)[:,:2].round(1)
                x,y = ((a.min(0)+a.max(0))/2-[391000,5820000])
                if -1500 < x < -1070 and 720 < -y < 1300:
                    w,d = np.ptp(a,axis=0)
                    candidates.append(([x,-y,w,d],obj[0]))
            obj.clear()

# Use the atlas selection rather than a second hand-drawn boundary.
pick = """
import {conflicts,potsdamerRecord} from './src/scenario.js';
import {customBuilding} from './src/landmarks.js';
import {readFileSync} from 'node:fs';
console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(p=>
  !customBuilding(...p) && conflicts(...p) && potsdamerRecord(...p))));
"""
keep = json.loads(subprocess.check_output(['node','--input-type=module','-e',pick],
                  input=json.dumps([p for p,_ in candidates]).encode()))
for (_,building), include in zip(candidates,keep):
    if not include:
        continue
    key = building.get('{http://www.opengis.net/gml}id')
    faces = []
    for part in building.iter('{*}RoofSurface','{*}WallSurface','{*}GroundSurface'):
        for poly in part.iter('{*}Polygon'):
            t = triangulate(poly)
            if t is None or not len(t):
                continue
            # Earcut chooses its own winding in projection. Restore the GML normal.
            ring = np.fromstring(next(poly.iter('{*}posList')).text,sep=' ').reshape(-1,3)
            normal = np.cross(ring[1:-1]-ring[0],ring[2:]-ring[0]).sum(0)
            if np.dot(normal,np.cross(t[1]-t[0],t[2]-t[0])) < 0:
                t = t[::-1]
            faces.append(t)
    xyz = (np.concatenate(faces)-origin)[:,[0,2,1]]*[1,1,-1]
    mesh = trimesh.Trimesh(xyz,np.arange(len(xyz)).reshape(-1,3),process=False)
    scene.add_geometry(mesh,node_name=key,geom_name=key)
scene.metadata.update(source='Berlin LoD2 CityGML, dl-de/zero-2-0',origin_ENH=origin.tolist(),
                      crs='EPSG:25833, DHHN2016',axes='east, up, south')
dest = Path('raw/potsdamer-lod2.glb')
scene.export(dest)
print(dest,len(scene.geometry),'CityGML records',dest.stat().st_size,'bytes')
