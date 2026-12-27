# Potsdamer Platz · La passeggiata fra le torri

27 dicembre 2026 · Modello locale di Germania 2026

Dal menu delle viste scegli **Potsdamer Platz · tower promenade**. Nell’app in esecuzione usa `?view=platz-plan&year=2026&sun=day` per la mappa e `?view=platz-walk&year=2026&sun=day` per la passeggiata. Per la luce serale usa `sun=late` o `sun=night`.

## Dalla mappa alla strada

Il tratto segue sette fronti ai due lati della passeggiata, per **170 m di facciate complessivi**. Le coordinate provengono dai muri del modello di Berlino. I negozi, le insegne e i portici sono una proposta illustrativa per Germania 2026. I modelli dedicati delle torri e del Sony Center restano invariati.

- **Dall’alto** le 52 lastre metalliche delle pensiline seguono le campate delle vetrine. La pavimentazione distingue il passaggio coperto, la zona libera e il filare centrale. Le fasce si stringono ai raccordi e seguono i cambi di direzione del tracciato esistente.
- **A piedi** le porte del caffè hanno stipiti in legno e maniglie in ottone. Quelle della galleria hanno spalle in pietra e due sottili tagli di luce. In entrambi gli ingressi il vetro arretra di circa 73 cm rispetto al portale. La soglia ha un rilievo visivo di 2 cm. Le porte restano chiuse.
- **Di sera** le luci sotto le coperture e i nove lampioni lungo il percorso illuminano il suolo. Le trenta zone di luce sotto le pensiline usano la stessa geometria aggregata delle altre luci del parco. Nessuna sorgente dinamica aggiuntiva.
- **In movimento** l’inserto di rame, che prima sporgeva di 11 mm, è a filo delle lastre. Il piano di camminata resta a quota 0,39 m. Le ombre di contatto dei 29 pilastri, delle fioriere e degli arredi sono calcolate sui vertici al momento di costruire la superficie. La sfumatura del vetro è simulata con i colori dei vertici.

## Costo della geometria e continuità

La passeggiata ha una sola geometria indicizzata di 12.040 triangoli e riusa il materiale delle lastre. L’area coperta è 10.431,95 m², con uno scarto inferiore a 0,01 m² rispetto al poligono di partenza. Il disegno delle fasce sostituisce l’inserto disegnato separatamente.

Sul tassello `389_5818`, i cinque gruppi di istanze dei negozi passano complessivamente da 41.280 a 44.820 triangoli, escluse le insegne. I 240 cespugli delle fioriere scendono da 8.640 a 1.440 triangoli grazie a tre piani incrociati con la stessa texture di foglie degli alberi. Questo recupera parte del costo delle vetrine e degli ingressi. Nessun nuovo passaggio di rendering.

I test usano il tassello reale, con sagome degli edifici, alberi e arredi attivi. Le tre linee a 1,8, 6,5 e 9 m dalla facciata sono libere lungo 90,5 m, con **1.089 campioni** distanziati di 25 cm. In 273 punti un raggio verticale conferma che il pavimento visibile coincide con la quota della camera al netto dell’altezza degli occhi, entro 1 mm. Altri raggi verificano profondità, soglie, coperture e ingombri degli stipiti. Lo scaricamento del tassello conserva la texture condivisa delle foglie.

File principali — [Pavimentazione](../src/potsdamer-paving.js), [portici](../src/potsdamer-shops.js), [illuminazione](../src/park-lights.js), [test del suolo](../tests/potsdamer-paving.test.js) e [test degli ingressi](../tests/potsdamer-doors.test.js).

## Confronto WebGPU

Il riferimento A è la versione locale subito prima dell’intervento, inclusi i filari della Sprea. B aggiunge il lavoro su Potsdamer Platz. Tutte le prove sono state eseguite su Apple M4 Pro con Chrome 159 e WebGPU, con risoluzione adattiva attiva. Ogni confronto usa tre coppie in ordine A/B, B/A e A/B. Dopo 2 s di movimento iniziale si misurano 10 s per i percorsi brevi e 28,28 s per il portico intero. Il browser usa una finestra di 1680 × 1050 pixel CSS con fattore 2.

- A piedi, 3360 × 2100 pixel. Si percorrono 32 m a 3,2 m/s, a 6,5 m dalle vetrine, guardando verso il portico. La camera segue il suolo.
- Mappa, 3360 × 1816 pixel. La camera si avvicina e si allontana dalla passeggiata attorno a X 225,09 e Z 1354,23. L’intera traiettoria parte da 93 m di quota, scende a 36 m e risale. I primi due secondi sono esclusi dalle statistiche.

Le colonne riportano le medie delle tre prove, la media delle mediane del tempo GPU filtrato, la scala media per asse e il totale degli intervalli oltre 20 ms. I [dati per singola prova](potsdamer-misure.csv) includono anche p99, picco, scala minima e memoria JavaScript stimata da Chrome a riposo, in byte. La memoria della GPU è esclusa. Nel CSV, la colonna `stalls` riporta la coordinata locale Z in metri seguita da `@` e dalla durata dell’intervallo in ms.

| Percorso | FPS A → B | p95 (ms) | GPU (ms) | Scala media | Oltre 20 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| A piedi, giorno | 59,37 → 60,00 | 16,80 → 16,77 | 10,80 → 11,53 | 98,20% → 100,00% | 15 → 0 |
| Mappa, giorno | 59,97 → 60,00 | 16,80 → 16,77 | 8,90 → 7,62 | 100,00% → 100,00% | 1 → 0 |
| A piedi, tramonto | 59,94 → 59,74 | 16,70 → 16,80 | 11,05 → 11,09 | 100,00% → 98,45% | 1 → 5 |
| Mappa, tramonto | 60,00 → 60,00 | 16,70 → 16,70 | 9,11 → 8,76 | 100,00% → 100,00% | 0 → 0 |
| Portico intero, tramonto | 57,05 → 57,76 | 22,27 → 16,80 | 8,83 → 10,45 | 86,83% → 87,65% | 163 → 126 |

Il percorso intero aggiunge tre coppie alle 24 prove brevi. La camera passa sotto la pensilina al tramonto, a 1,8 m dalla facciata.

Nelle **24 prove brevi** gli intervalli oltre 20 ms passano da 17 su 7.172 a 5 su 7.182. Quelli da 50 ms in su passano da due a uno. Il p95 di ciascuna prova resta tra 16,7 e 16,8 ms.

- Con B tutti e sei gli zoom si mantengono alla risoluzione piena. Il tempo GPU sulla mappa scende in media di 1,27 ms di giorno e 0,35 ms al tramonto. Le differenze sono calcolate prima dell’arrotondamento. Le letture variano tra ripetizioni, specialmente al tramonto.
- A piedi di giorno il tempo GPU sale di 0,73 ms. Nella seconda prova B la mediana è 12,62 ms, nelle altre due 11,01 e 10,96 ms. Tutte e tre mantengono la risoluzione piena. Il rallentamento di A nella seconda prova diurna, con un picco di 100,1 ms, pesa sulla differenza di FPS.
- A piedi al tramonto la seconda prova B registra una pausa di 83,4 ms e, più avanti, quattro intervalli di circa 33 ms. La scala scende fino all’82,5%. Nelle altre due prove B rimane al 100%. Anche A scende una volta all’82,5%, di giorno. In entrambe le versioni la zona intorno a Z 1357 merita un altro controllo. Nessun caricamento di tasselli di dettaglio è iniziato durante le finestre misurate. A riposo tutte le prove tornano alla scala piena.

Le medie descrivono questa sessione. Tre ripetizioni non bastano per attribuire i picchi a un singolo materiale o per stimare la velocità su altri dispositivi.

### Sotto il portico per 90,5 m

Sul percorso intero gli FPS passano da 57,05 a 57,76. La scala media passa dall’86,83% all’87,65%. Nella prima coppia la versione A registra 60 FPS a piena risoluzione e B 59,68 FPS al 96,28%. Durante le altre due coppie il carico del Mac è molto più alto. Il tempo per arrivare ad `atlas-ready` sale da circa 3,5 s nella prima coppia a 6,3–10,9 s nelle successive.

Entrambe le versioni scendono fino al 60% di scala nella terza coppia. Le pause massime sono 500 ms per A nella terza prova e 566,7 ms per B nella seconda. Gli intervalli da 50 ms in su scendono da 26 a 18. Questi picchi sono visibili anche con un buon p95. La risoluzione e il carico variano troppo per considerare la differenza di tempo GPU fra le medie una misura del solo costo degli interventi. Restano da ricontrollare le pause lunghe in condizioni stabili.

## Controlli sulla build

Superati tutti i 427 test e la build di produzione con base `/berlin-atlas/`. Vite segnala ancora alcuni pacchetti oltre 500 kB dopo la minificazione. Provati gli accessi diretti, il cambio di epoca, le quattro luci, i comandi per alberi, materiali e occlusione ambientale, il trascinamento e il ritorno dalla camminata alla mappa con WebGPU e WebGL.

La vista touch predefinita metteva una torre davanti al viale. Per questa destinazione la mappa conserva la direzione della passeggiata e con la lente touch porta la camera a 106 m. Controllate le inquadrature a 393 × 852 e 852 × 393 pixel CSS, oltre al rientro a 393 × 852. L’immagine desktop prima e dopo questa correzione coincide. Le prove touch sono emulazioni con Chrome su Mac. Restano da misurare prestazioni e riscaldamento dopo dieci minuti su telefono fisico.

Dalla mappa iniziale sono stati confrontati A e la build di produzione a parità di camera in sette stati. Le immagini 1942, Berlin, Compare, ritorno al 1942, Original e ripristino di Daylight coincidono. Nel 2026 cambiano 391 pixel su 1592 × 860, nel riquadro tra (443,581) e (590,604). Nessuna nuova risorsa sotto `/data/` nella sequenza. I 42 percorsi e i conteggi sono gli stessi nelle due versioni.

## Ripetere la prova

Usare due copie locali dell’app con i dati e le dipendenze disponibili, Node, Chrome e `playwright-core` risolvibile da Node. Ogni cartella di uscita deve essere nuova. Il confronto strumenta i moduli serviti da Vite in memoria.

```sh
node scripts/compare-walk.cjs --reference "$PRIMA" --candidate "$DOPO" --profile \
  --routes platz,mapPlatz,platzLate,mapPlatzLate --rounds 3 --out misure-platz
node scripts/compare-walk.cjs --reference "$PRIMA" --candidate "$DOPO" --profile \
  --routes arcade --rounds 3 --out misure-portico
```

## Esperimento distinto sul contesto di Germania 1942

Abbiamo confrontato due viste diurne senza etichette, quella iniziale e quella lungo il viale (`?view=boulevard-survey&year=1942&sun=day`), con Chrome e WebGPU. Ogni immagine misura 1592 × 860 px. Il confronto usa la stessa camera, con movimento ridotto.

Nelle sole varianti sperimentali lo shader diurno degli edifici calcola la distanza da tre rettangoli di riferimento orientati come la Halle, il viale e il bacino. I rettangoli approssimano i margini del progetto. Fra 300 e 500 m oltre i margini, una curva graduale attenua la riflessione diffusa degli edifici circostanti e la sostituisce con una tinta uniforme. Oltre 500 m il peso resta costante. Il calcolo è per vertice e riguarda sia i volumi schematici sia le superfici di dettaglio. Nessun passaggio di rendering o materiale per edificio aggiunto. Il trattamento non riguarda parchi, strade o acqua.

La variante B con tinta fredda al 38% rende percepibile una fascia sul lato sinistro del viale. La C con tinta neutra al 26% riduce questa discontinuità. La differenza resta modesta per il riconoscimento del progetto. Entrambe le varianti sono state scartate. Le lettere A, B e C in questa sezione si riferiscono soltanto a questo esperimento.

| Deviazione standard della luminosità nei ritagli | Prima | B | C |
| --- | ---: | ---: | ---: |
| Vista iniziale, edifici in primo piano | 23,41 | 19,11 | 20,71 |
| Vista iniziale, margine destro | 22,21 | 18,89 | 20,12 |
| Vista iniziale, cupola | 33,02 | 33,02 | 33,02 |
| Viale, lato sinistro | 18,43 | 14,01 | 15,48 |
| Viale, lato destro | 20,84 | 16,83 | 18,02 |
| Viale, centro | 40,12 | 40,12 | 40,12 |

I dati si riferiscono al valore 0,2126 R + 0,7152 G + 0,0722 B dei pixel a 8 bit. Le finestre in pixel, origine in alto a sinistra ed estremo finale escluso, sono nell’ordine (730,730)–(1440,835), (1240,495)–(1500,767), (798,278)–(1030,399), (5,302)–(240,515), (1330,255)–(1580,498) e (628,284)–(963,706). I ritagli centrali rimangono identici pixel per pixel.

Nella vista iniziale abbiamo alternato 1942, 2026, Berlin, Compare e 1942. I conteggi sono rispettivamente 637.568, 637.650, 641.813, 641.892 e 637.568 volumi. Le immagini della variante C e del riferimento coincidono pixel per pixel nel 2026, in Berlin, in Compare e con illuminazione Original. Tornando al 1942 e alla luce diurna si ripristina l’immagine iniziale di ciascuna versione. Si osservano gli stessi percorsi di rete distinti per le risorse della cartella dati in tutte le versioni, 42 per la vista iniziale e 41 per la vista del viale.

Ultima verifica esplorativa in Chrome WebGPU a 1680 × 1050 pixel CSS, fattore 2. Un movimento laterale per inquadratura e versione, A poi C sulla vista iniziale e C poi A sul viale. Misurati 6 s dopo 2 s di movimento di riscaldamento.

| Inquadratura | FPS A → C | p95 in ms A → C | Mediana GPU in ms A → C |
| --- | ---: | ---: | ---: |
| Iniziale | 59,84 → 60,00 | 16,8 → 16,7 | 7,48 → 8,64 |
| Viale | 60,00 → 60,00 | 16,8 → 16,8 | 8,43 → 9,24 |

La scala resta al 100%. Le due osservazioni suggeriscono un costo superiore per la variante C. Un solo passaggio per inquadratura e versione non basta a quantificarne il costo con precisione.
