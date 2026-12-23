"""Run from root with osmium, pyproj, shapely, numpy and mapbox-earcut.
Input: https://download.geofabrik.de/europe/germany/berlin-latest.osm.pbf
Output: independent OpenStreetMap derivative under ODbL 1.0.
"""
from pathlib import Path
import osmium
import shapely as shp
import numpy as np
from pyproj import Transformer
import mapbox_earcut as ear

project=Transformer.from_crs(4326,25833,always_xy=True)
factory=osmium.geom.WKBFactory()
layers={k:bytearray() for k in ['green','water','roads','bridges']}
def add(layer,points):
    xy=(points-[391000,5820000])*[1,-1]
    if abs(xy).max()<32767:
        layers[layer].extend(xy.round().astype('<i2').tobytes())

def draw(layer,geom):
    for polygon in shp.get_parts(geom):
        if polygon.area<300: continue
        rings=[np.asarray(r.coords)[:-1] for r in shp.get_rings(polygon)]
        points=np.concatenate(rings)
        ends=np.cumsum(list(map(len,rings)),dtype=np.uint32)
        add(layer,points[ear.triangulate_float64(points,ends)])

class Land(osmium.SimpleHandler):
    def area(self,a):
        t=a.tags
        if t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse')=='reservoir':
            layer='water'
        elif (t.get('leisure') in ('park','garden','nature_reserve') or
              t.get('natural') in ('wood','grassland','heath','scrub') or
              t.get('landuse') in ('forest','meadow','grass','recreation_ground','cemetery','allotments')):
            layer='green'
        else: return
        try:
            geom=shp.from_wkb(factory.create_multipolygon(a))
        except RuntimeError: return
        geom=shp.transform(geom,project.transform,interleaved=False)
        draw(layer,geom.simplify(1.5))
    def way(self,w):
        t=w.tags
        h=t.get('highway')
        if h not in ('motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street') or t.get('tunnel')=='yes':return
        try:
            line=shp.from_wkb(factory.create_linestring(w))
        except RuntimeError:return
        v=np.asarray(shp.transform(line,project.transform,interleaved=False).simplify(1.5).coords)
        d=np.diff(v,axis=0)
        width=3 if h in ('residential','living_street','unclassified') else 6
        n=d[:,::-1]*[-width,width]/np.maximum(np.linalg.norm(d,axis=1,keepdims=True),.001)
        a,b=v[:-1],v[1:]
        tris=np.stack([a+n,b+n,b-n,a+n,b-n,a-n],axis=1)
        add('bridges' if t.get('bridge') not in (None,'no') else 'roads',tris)

Land().apply_file('raw/berlin.osm.pbf',locations=True)
for name,data in layers.items():
    print(name,len(data))
    Path('public/data',name+'.bin').write_bytes(data)
