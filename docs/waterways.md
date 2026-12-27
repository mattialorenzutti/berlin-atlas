# Acqua dell’atlante

Per confrontare le epoche mantenendo la stessa camera, aprire una delle viste e cambiare anno. I collegamenti accettano anche `&engine=webgl` o `&engine=webgpu`.

| Vista | Dettaglio da controllare |
| --- | --- |
| `?view=spree-water&year=2026&sun=day` | Imbocco orientale della deviazione e riflesso del Reichstag |
| `?view=spree-bend&year=1942&sun=night` | Ansa ovest, banchina e finestre illuminate |
| `?view=canal-water&year=1942&sun=late` | Landwehrkanal e ponti della mappa di base |
| `?view=basin-water&year=1942&sun=day` | Sagoma della Halle e attenuazione verso la sponda opposta |
| `?view=basin-quay&year=2026&sun=late` | Gradinate e approdo laterale |

## Geometria e moto

Le linee centrali del medesimo estratto OpenStreetMap usato per le superfici danno una direzione locale indicativa. Dopo la rigenerazione di `public/data/water.bin`, eseguire `python3 scripts/prepare_water_flow.py` con l’estratto in `raw/berlin.osm.pbf`. Lo script produce `public/data/water-flow.bin`, un byte per vertice, distribuito con la stessa licenza ODbL della mappa. In assenza del file o con una lunghezza incompatibile viene usata una direzione uniforme verso ovest.

I tratti di progetto della Sprea seguono invece le sezioni disegnate nell’atlante. Nel bacino il vento segue l’asse lungo e l’ampiezza si riduce in prossimità delle banchine. La direzione e la velocità visualizzate sono illustrative. Il modello conserva le quote della scena e modifica la luce riflessa sulla superficie. Non calcola portate, livelli o maree.

## Riflessi e prestazioni

WebGL e WebGPU usano una vista speculare per le acque vicine. La vista è riutilizzata durante il solo moto delle onde. In lontananza il riflesso sfuma verso il cielo. Il passaggio al cielo termina a 360 m sui fiumi e 720 m sul bacino, ridotti a 200 e 440 m su schermi compatti. Le vasche del padiglione conservano il proprio sistema.

La mappa è a −0,07 m, le anse a +0,24 m e il bacino a +0,36 m. Quando sono visibili più quote si usa la più alta per la vista speculare condivisa. Il riflesso può quindi discostarsi leggermente dalla riva sulle superfici più basse. I ponti della mappa sono rappresentati da superfici quasi piane, con ombre semplificate.

La preferenza di sistema per il movimento ridotto congela le onde e mantiene i riflessi. Il calcolo di prossimità usa il rettangolo orientato del bacino e riquadri della mappa di circa 200 m. È un controllo approssimato sul campo visivo e sulla distanza. Un edificio che nasconde l’acqua può lasciare attivo il calcolo. La modalità grafica originale conserva la resa statica.

## Verifiche

In Chrome desktop, con WebGPU e WebGL, sono state confrontate coppie di fotogrammi sulla Sprea e sul bacino. Con movimento ridotto i due fotogrammi della Sprea erano identici per entrambi i motori. Il controllo verticale in WebGPU è stato eseguito in emulazione touch a 412 × 834 pixel. Restano da misurare le prestazioni su telefono fisico.
