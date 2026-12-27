# Atlante mobile · caricamento e dettaglio

La mappa costruisce la scena a tappe. Durante il trascinamento richiede da una a tre tessere urbane dettagliate. Quando la vista si stabilizza può arrivare a nove. Al massimo due richieste procedono in parallelo. Le tessere fuori campo vengono rimosse dalla cache se si superano quattro tessere inattive o il budget di 16 MiB. Le tessere visibili possono superare il budget.

La vegetazione viene letta per zone di 2 km. Per l’arco e il Südbahnhof si parte da un volume semplificato. Avvicinandosi, il motore prepara la geometria completa e la conserva per le visite successive. Una fascia di 300 m tra le soglie di ingresso e uscita evita cambi continui. Le sagome delle case lontane risultano più semplici.

## Confronto con 56dff25

Medie di due prove per versione in Chrome headless su Mac, emulazione touch 393 × 790, DPR 3, WebGL. Build Vite di produzione servite in locale, contesti nuovi, versioni alternate. I risultati descrivono questo percorso e dipendono dal dispositivo.

| Misura | Prima | Dopo |
| --- | ---: | ---: |
| Avvio fino a window.__atlasReady | 11,75 s | 9,53 s |
| Blocco più lungo del thread principale durante l’avvio | 5,32 s | 1,85 s |
| Risorse decodificate a 2,7 s dall’avvio completato | 35,35 MB | 24,41 MB |
| Triangoli inviati durante il gesto, tutti i passaggi | 177,8 milioni | 116,1 milioni |

## Come ripetere il controllo

1. Eseguire `npm run build -- --base=/berlin-atlas/` e servire con `npx vite preview --base=/berlin-atlas/`. Aprire `/berlin-atlas/?engine=webgl` sulla vista iniziale del 1942.
2. Installare prima della navigazione un PerformanceObserver per `longtask`. Al segnale `window.__atlasReady` leggere tempo e durata massima. Dopo altri 2700 ms sommare i valori `decodedBodySize` delle voci Resource Timing. Il dato misura il volume dopo decompressione.
3. Simulare con CDP un tocco da (100, 360) a (250, 450) in 30 spostamenti uguali. Contare i triangoli delle chiamate WebGL2 drawArrays e drawElements, incluse le varianti con istanze. Il totale varia anche con il numero di fotogrammi prodotti e non misura gli FPS.
4. Controllare `window.__atlasStats.performance()` durante la visita ad arco, stazione, boulevard, panoramica e modalità a piedi. Verificare il ritorno alla vista iniziale, il cambio anno e il passaggio da `envelope` a `detail` vicino ai monumenti. Ripetere in WebGPU.
5. Su iPhone fisico verificare ancora tempi a freddo, fluidità del gesto e memoria dopo più visite ai monumenti. Il controllo di Safari nel simulatore iOS è visivo.

## Seconda iterazione · prima mappa sotto i quattro secondi

Per l’apertura mobile standard la build prepara `data/startup.pack` (619.453 byte compressi, 1.089.240 byte decodificati). Contiene gli edifici attorno alla piazza filtrati con la maschera del progetto e i triangoli di parchi, strade, acqua e ponti. Il pacchetto sostituisce sul percorso iniziale i 12.603.860 byte dei sei file binari di base. La navigazione successiva usa ancora i dati completi. Il pacchetto aggiunge circa 619 kB al totale della sessione. La richiesta parte in parallelo con l’inizializzazione del motore. Il browser decodifica il contenuto gzip con DecompressionStream. L’estensione .pack evita la decompressione automatica del server di anteprima.

La prima vista usa direttamente le geometrie della Große Halle, del parlamento e degli edifici circostanti. Si può trascinare e zoomare. La mappa iniziale mostra un’area limitata attorno al centro. Le superfici hanno colori di base e i comandi per anno, illuminazione e camminata compaiono alla fine del passaggio alla vista illuminata. Durante un gesto il caricamento delle geometrie secondarie attende il rilascio. Il motore mantiene la stessa camera e smaltisce le risorse temporanee dopo l’uso. Se manca il pacchetto, l’applicazione ripiega sul caricamento ordinario.

### Misure da tenere separate

| Segnale Performance API | Evento |
| --- | --- |
| `atlas-map-interactive` | Primo rendering della mappa con input attivo, dopo un passaggio al browser per la presentazione. |
| `atlas-map-moved` | Primo ridisegno in risposta a una modifica della camera durante il caricamento. |
| `atlas-ready` | Fotogramma con illuminazione, comandi e città completa disponibile per lo streaming. Coincide con il precedente `window.__atlasReady`. |
| `atlas-district-ready` | Fine della costruzione differita del boulevard e delle sculture. Restano attivi i livelli di dettaglio in base alla distanza. |

I link diretti alle viste di studio mantengono il caricamento del distretto richiesto. Le misure della prima mappa vanno eseguite sulla build di produzione senza parametri di vista.

### Riproduzione in Chrome

Con Chrome installato e `playwright-core` disponibile per Node (anche tramite `NODE_PATH`), avviare la preview e lanciare i controlli da un secondo terminale.

```sh
npm run build -- --base=/berlin-atlas/
npm run preview -- --base=/berlin-atlas/ --host 127.0.0.1 --port 4173 --strictPort
```

```sh
node scripts/mobile-startup.cjs http://127.0.0.1:4173/berlin-atlas/ 3
node scripts/mobile-startup.cjs http://127.0.0.1:4173/berlin-atlas/ 1 touch
node scripts/mobile-startup.cjs http://127.0.0.1:4173/berlin-atlas/ 1 fallback
node scripts/mobile-startup.cjs http://127.0.0.1:4173/berlin-atlas/ 1 network webgl
node scripts/mobile-startup.cjs http://127.0.0.1:4173/berlin-atlas/ 1 network webgpu
```

Ogni prova avvia un nuovo processo. Il controllo touch richiede un ridisegno prima della fine del caricamento. Il controllo fallback blocca il pacchetto iniziale. Le durate includono il caricamento del modulo e l’inizializzazione del motore. Il tempo GPU e la latenza tattile su telefoni fisici richiedono misure dedicate.

### Risultati sulla build di produzione con pacchetto compresso

Tre avvii a freddo alternati per motore, Chrome headless su Mac, viewport 393 × 790 e DPR 3. Valori in secondi dalla navigazione. Le medie sono arrotondate al centesimo.

| Motore | Mappa navigabile nelle tre prove | Media mappa | Media atlas-ready | Media distretto |
| --- | --- | ---: | ---: | ---: |
| WebGL | 2,164 / 1,938 / 1,506 | 1,87 | 3,80 | 4,74 |
| WebGPU | 2,503 / 1,665 / 1,521 | 1,90 | 3,42 | 4,50 |

Le singole misure di atlas-ready sono 4,162 / 3,923 / 3,302 in WebGL e 4,111 / 3,115 / 3,040 in WebGPU. Il carico del computer e la compilazione degli shader introducono variabilità. Il controllo in Safari nel simulatore iOS è visivo.

Una prova aggiuntiva per motore con rete simulata a 10 Mbit/s in ricezione, 3 Mbit/s in invio e 70 ms di latenza ha dato questi tempi.

| Motore | Mappa navigabile | atlas-ready | Distretto |
| --- | ---: | ---: | ---: |
| WebGL | 2,75 | 12,04 | 12,41 |
| WebGPU | 2,84 | 11,78 | 12,25 |

Nella prova di trascinamento WebGL il primo ridisegno della camera è avvenuto a 1,774 s, prima del fotogramma illuminato a 3,534 s. Anche il test senza pacchetto iniziale ha raggiunto il segnale atlas-ready. Il prossimo intervento utile su reti lente è suddividere per zona anche i file completi di edifici e terreno.

## Terza iterazione · terreno ed edifici per zona

Il percorso mobile usa gli stessi pacchetti nel server di sviluppo e nella build statica. Vite li genera dai dati originali. Il precaricamento globale di `city.json` e `overview.bin` è riservato agli schermi larghi con puntatore preciso. Sui dispositivi senza DecompressionStream resta disponibile il caricamento tradizionale.

- Il terreno è diviso in 323 regioni da 2.048 m di lato. La selezione considera l’estensione effettiva dei triangoli per conservare strade, ponti e corsi d’acqua che attraversano il bordo. Le direzioni della corrente restano associate ai vertici. Per la panoramica lontana il motore richiede un pacchetto unico del terreno.
- I 641.813 edifici sono distribuiti in 130 regioni da 3 × 3 km. Il manifesto conserva il numero totale degli edifici e degli interventi per il confronto delle epoche. La selezione comprende anche la zona attorno alla camera per le collisioni durante la camminata.
- I dettagli usano 924 pacchetti compressi da 1 × 1 km. Se un dettaglio compresso è indisponibile, il client riprova con il corrispondente originale. Gli originali restano nel sito per le versioni precedenti. Le copie compresse dei dettagli occupano 140,4 MB aggiuntivi nella build.
- La cache conserva fino a due regioni inattive degli edifici e sei del terreno. Le richieste superate dagli spostamenti vengono annullate. I materiali dell’acqua e le geometrie dei settori rimossi vengono rilasciati. In caso di errore durante il primo caricamento, ogni livello può tornare al proprio archivio completo.

### Misure con rete simulata

Stessa preview locale, Chrome headless con viewport 393 × 790, DPR 3, 10 Mbit/s in download, 3 Mbit/s in upload, latenza 70 ms. Una prova per motore sul commit `fecf95d`, poi tre aperture a freddo alternate per motore sulla nuova build. Medie in secondi dalla navigazione.

| Motore | Vista illuminata precedente | Prima mappa attuale | Vista illuminata attuale | Distretto attuale |
| --- | ---: | ---: | ---: | ---: |
| WebGL | 11,66 | 1,25 | 2,88 | 3,22 |
| WebGPU | 11,56 | 1,66 | 2,97 | 3,29 |

La vista iniziale richiede 11 regioni di edifici (71.950 record) e 6 di terreno. Trasferimento dei due livelli, manifesti inclusi, circa 856 kB. Il pacchetto della prima mappa e i sei pacchetti di dettaglio sono separati. In una verifica aggiuntiva il download dell’ultimo dettaglio è terminato a 6,92 s in WebGL e 7,59 s in WebGPU. I controlli in Safari nel simulatore iOS sono visivi.

### Controlli

Eseguire i seguenti comandi con la stessa preview e lo stesso ambiente di Playwright descritti sopra. La prova senza limitazione di banda include la panoramica dell’intera città e il ritorno alla piazza.

```sh
node scripts/mobile-regions.cjs http://127.0.0.1:4173/berlin-atlas/ webgl
node scripts/mobile-regions.cjs http://127.0.0.1:4173/berlin-atlas/ webgpu
node scripts/mobile-regions.cjs http://127.0.0.1:4173/berlin-atlas/ webgl network
node scripts/mobile-regions.cjs http://127.0.0.1:4173/berlin-atlas/ webgpu network
```

In console, `window.__atlasStats.performance()` espone i record e le regioni residenti in `city` e il numero di settori visibili, in attesa e in cache in `terrain`.
