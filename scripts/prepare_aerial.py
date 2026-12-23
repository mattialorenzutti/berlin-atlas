"""Fetch Berlin TrueDOP summer 2025 RGB in EPSG:25833 (dl-de/zero-2-0)."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
import subprocess

root = Path('public/data/aerial')
root.mkdir(parents=True,exist_ok=True)
service = 'https://gdi.berlin.de/services/wms/truedop_2025_sommer'

def fetch(tile):
    x,y,step = tile
    dest = root / f'{x}_{y}_{step}.jpg'
    if dest.is_file(): return
    width = 1024 if step==8 else 2048
    bbox = ','.join(str(k*1000) for k in (x,y,x+step,y+step))
    query = urlencode(dict(service='WMS',version='1.3.0',request='GetMap',
        layers='truedop_2025_sommer_rgb',styles='',crs='EPSG:25833',bbox=bbox,
        width=width,height=width,format='image/jpeg',bgcolor='0x19191b'))
    data=subprocess.check_output(['curl','-fsSL','--retry','3','--max-time','70',service+'?'+query])
    if not data.startswith(b'\xff\xd8') or not data.endswith(b'\xff\xd9'):
        if b'Unable to create this mosaic' not in data:
            raise ValueError((tile,data[:200]))
        print('Outside mosaic',tile,flush=True)
        return
    dest.write_bytes(data)
    print(tile,len(data),flush=True)

if __name__=='__main__':
    # Include water, parks and unbuilt land within the published WMS extent.
    tiles = [(x,y,step) for step in (8,2) for x in range(368,416,step) for y in range(5798,5838,step)]
    tiles.sort(key=lambda t:(-t[2],abs(t[0]-388)+abs(t[1]-5818)))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch,tiles))
