"""Generate the offline, read-only index alongside the local reproductions."""
from pathlib import Path
import csv,json
root=Path(__file__).resolve().parents[1]
base=root/'raw/boulevard'
def records(path):
    with (base/path).open(encoding='utf-8-sig',newline='') as f:
        yield from csv.DictReader(f)
images={}
for folder in ('11-bacino','11-stazioni','11-extra','11-atlante','10-bldam','palazzi-3/pubblici'):
    for path in (base/folder).iterdir():
        if path.name.startswith('BLDAM-') and path.is_file():
            images[path.name[6:]]='../'+str(path.relative_to(root))
rows={}
for x in records('10-bldam/Indice-fondo.csv'):
    inv=x['inventario']
    rows[x['scheda']]=['BLDAM '+inv,x['descrizione_catalogo_de'],x['data_ripresa_catalogo'],x['scheda'],images.get(x['jpeg_pubblico'].split('=')[-1],'')]
for file in ['10-barch/LAB-107-cartelle.csv','11-extra/LAB-107-disegni.csv']:
    for x in records(file):
        n=x['segnatura'].split(':')[-1].strip()
        photo='../raw/boulevard/10-barch/LAB-107-120-Nemec-19a.jpg' if n=='120' else ''
        rows[x['scheda']]=['LAB '+n,' · '.join(filter(bool,[x['titolo'],x['scala'],x['autore'],x['contenuto']])),x['data'],x['scheda'],photo]
data=sorted(rows.values(),key=lambda r:not r[4])
print(len(data),'records,',sum(bool(r[4]) for r in data),'with local images')
template=(root/'scripts/archivio-asse.html').read_text()
(root/'docs/archivio-asse.html').write_text(template.replace('/*DATA*/',json.dumps(data,ensure_ascii=False).replace('</','<\\/')))
