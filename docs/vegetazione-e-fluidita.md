# Tiergarten e Sprea · Vegetazione e fluidità

27 dicembre 2026 · Prova locale del [piano di due ore](piano-due-ore.md). Il riferimento A comprende già il [primo intervento di 421 m](prossimo-ciclo.md). B aggiunge le chiome, il trattamento della riva, i raccordi e le ottimizzazioni descritte qui.

## Cosa cresce nei due tratti

Il catasto [Baumbestand Berlin](https://daten.berlin.de/datensaetze/baumbestand-berlin-wfs-48ad3a23) distingue gli alberi stradali da quelli delle aree verdi. Il campione comprende i punti entro 60 m dai due segmenti, estremità comprese. I numeri descrivono i due intorni della città attuale. La copertura dei parchi è parziale. L'allineamento di Germania con Berlino è [approssimativo](alignment.md).

| Tratto nel sistema del viale | Dati comunali | Osservazioni |
| --- | --- | --- |
| Tiergarten · X 40, Z 477–898 | 144 alberi di parco e 15 stradali | 44 faggi, 42 querce, 32 aceri, 22 carpini, 15 tigli, 2 betulle e 2 pini |
| Sprea · X 342, Z −71–154 | 50 alberi stradali | 29 querce, 14 frassini, 4 platani e 3 olmi |

Nel primo campione 41 querce su 42 sono farnie (*Quercus robur*). I 15 tigli sono sulla Straße des 17. Juni. Sulla Sprea compaiono querce delle paludi, cerri e querce scarlatte, oltre a 13 frassini comuni sullo Schiffbauerdamm e uno a Friedrich-Ebert-Platz. La mediana delle altezze rilevate è 20 m nel primo campione e 6 m nel secondo. Il diametro mediano della chioma è rispettivamente 8 m su 106 misure disponibili e 3 m su 50. La differenza fra parco e filare è più significativa di un unico assortimento valido per tutta la città.

### Tre livelli di attendibilità

1. **Berlino rilevata**. Il pacchetto esistente conserva posizione, altezza e diametro con valori sostitutivi per misure mancanti. Prima il programma sceglieva uno di quattro profili dalla posizione. Adesso 209 coordinate coincidono al decimetro con un genere univoco del catasto. Il profilo e il colore seguono quel genere. Restano in vigore le esclusioni per sovrapposizione con strade ed edifici. I 209 record non sono 209 alberi aggiunti alla scena.
2. **Progetto nel 2026**. Gli alberi disegnati per il viale occupano posizioni diverse da quelle del catasto. Sul lato est del Tiergarten i tigli vicino all'incrocio lasciano spazio alle querce e a gruppi di faggi, carpini e aceri. Sulla riva orientale il filare di 225 m conserva i 13 tronchi distanti 18,75 m. I primi quattro a nord sono frassini, gli altri nove querce. Le proporzioni sono una scelta per il modello, ispirata agli alberi vicini.
3. **Progetto nel 1942**. Il filare di tigli sulla Sprea è un'ipotesi illustrativa. Le fonti contemporanee non documentano la piantumazione storica. Il percorso del Tiergarten conserva la propria composizione e i passaggi senza segnaletica contemporanea.

Il generatore distingue dieci generi tramite ramificazione, apertura, densità, profilo della chioma, tinta e corteccia. Gli esemplari dello stesso genere condividono la geometria. Rotazione, proporzioni e tono per esemplare restano stabili al cambio di dettaglio. Nei gruppi di progetto si passa dai rametti ai ciuffi semplificati a 80 e 300 m. Sulla mappa urbana lontana si conserva la sagoma economica comune con le dimensioni del singolo record e la sua tinta. Per gli alberi comunali entro 80 m i profili dettagliati sono riservati agli esemplari più vicini, entro il limite preesistente su ciascun dispositivo. Le foglie non sono riproduzioni botaniche per specie. In questa prima prova gli altri nove filari dei giardini della Sprea conservavano la geometria precedente. La [prova successiva](filari-sprea.md) estende il lavoro alla sponda occidentale e introduce l’ippocastano come undicesimo genere.

### Aggiornare i dati

```sh
python3 scripts/prepare_pilot_trees.py --refresh
node --test tests/pilot-trees.test.js tests/river-row.test.js
```

Lo script usa il [servizio WFS](https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&request=GetCapabilities), livelli `anlagenbaeume` e `strassenbaeume`, licenza dl-de-zero-2.0. Calcola i due segmenti con `pointOnAxis` ed esegue il filtro in metri prima di arrotondare. In EPSG 25833, X mondo vale Est meno 391000 e Z mondo vale 5820000 meno Nord. La funzione `pointOnAxis` ruota e trasla le coordinate del viale in quelle del mondo. La tabella statica `src/pilot-trees.js` evita richieste di rete in esecuzione. Senza `--refresh` vengono riutilizzati i CSV nella cartella di lavoro `raw/pilot-trees`. Un aggiornamento del catasto richiede di ricontrollare i conteggi e le coordinate contro `public/data/trees.bin`.

## Suolo e percorso

- Sul lato est il prato scende da 42 a 6 cm in 7 m, fra X 55 e 62. Le due rampe verso i sentieri a Z 772 e 898 hanno sponde raccordate alla ghiaia. I cordoli e i bordi delle rampe ora hanno estremità chiuse. La geometria e la quota di camminata seguono gli stessi piani.
- Sulla Sprea il prato e il camminamento orientali riusano le finiture del parco in due superfici unite per materiale, escluse dagli oggetti che proiettano ombre. Il secondo tronco cadeva nelle lastre del vialetto diagonale. Un'apertura di 2 × 2 m lascia emergere il prato sotto il frassino. Il controllo con raggi verticali verifica la superficie alla base dei 13 tronchi.
- Le posizioni delle collisioni restano invariate. L'erba e la pavimentazione si possono vedere anche con le finiture disattivate.

## Da cosa dipendevano gli scatti

Nelle prime tre corse diagnostiche la camera ha attraversato 568 cambi di dettaglio delle piante e tre cambi di settori attivi per corsa. Le richieste di maggior dettaglio urbano sono arrivate all'arresto. Le posizioni inizialmente sospette a Z 882, 710, 664, 548 e 487 non hanno mostrato uno scatto ripetibile. A Z 841, invece, si sono misurati intervalli di 33,4, 33,4 e 50,0 ms.

**Acqua.** Nella corsa sul viale la scatola che racchiude l'acqua entrava nell'inquadratura anche con il tratto riflettente fuori vista. La nuova verifica ritaglia i triangoli candidati sulle sei facce del volume di vista e controlla la distanza sulla parte visibile. Nella prova isolata le catture dei riflessi sono passate da 1.024, 1.030 e 1.028 a zero. La media delle mediane GPU è scesa da 12,10 a 10,96 ms. Sono rimasti gli scatti a Z 841 e sono comparsi altri picchi sporadici. Il solo risparmio GPU non spiegava la pausa.

**Visitatori.** Quando la piazza compariva dal parco, il primo calcolo del volume dei visitatori esaminava 841.458 vertici. Ora usa gli ingombri già disponibili delle singole persone, con un margine per i vestiti, e amplia la sfera mentre camminano. In due prove brevi isolate sullo stesso passaggio nessun intervallo ha superato 20 ms. Restano invariati il numero dei visitatori, le soglie delle chiome e la qualità generale.

**Svolta di 180°.** Un controllo aggiuntivo dopo la prima serie di 42 prove ha mostrato un rallentamento al primo sguardo verso sud, anche dopo le ottimizzazioni di acqua e visitatori. Il profilo CPU mostrava il lavoro di Three.js per la preparazione dei materiali delle finestre. La facciata del viale era suddivisa in molti gruppi, ciascuno con un proprio materiale per codificare la posizione delle stanze. Ora i gruppi dello stesso materiale condividono lo shader. Un attributo legge il centro di ogni campata direttamente dalla matrice esistente. Le viste di dettaglio e a distanza riutilizzano le coordinate e gli stessi vertici. Non occorre preparare in anticipo l’intero quartiere. Quattro coppie di immagini tra tramonto e notte, dalla mappa e a piedi, hanno prodotto file JPEG identici con e senza questa ottimizzazione.

## Confronto WebGPU

Apple M4 Pro, macOS 27.0, Chrome 159, alimentazione di rete. Finestra di 1680 × 1050 pixel CSS con fattore 2. Buffer effettivo di 3360 × 2100 a piedi e 3360 × 1816 sulla mappa. Due copie locali Vite, con gli stessi dati e la stessa regolazione automatica della risoluzione. Il confronto usa tre coppie per percorso nell'ordine AB, BA, AB. Dopo la modifica alle finestre abbiamo ripetuto l’intera serie includendo anche le due inversioni. Le 54 misure includono il normale ciclo di disegno, caricamento dei settori, ombre e animazione. La camera percorre una traiettoria ripetibile. Le prove di camminata con collisioni sono separate.

| Movimento | FPS A → B | p95 A → B (ms) | GPU A → B (ms) | Intervalli oltre 20 ms A → B |
| --- | ---: | ---: | ---: | ---: |
| Tiergarten 2026 a piedi, tramonto | 59,97 → 59,97 | 16,77 → 16,80 | 10,86 → 10,77 | 1 → 1 |
| Incrocio 2026, mappa al tramonto | 60,00 → 60,00 | 16,73 → 16,70 | 7,68 → 7,31 | 0 → 0 |
| Tiergarten 1942 a piedi, giorno | 60,00 → 60,00 | 16,77 → 16,77 | 9,80 → 9,81 | 0 → 0 |
| Incrocio 1942, mappa di giorno | 60,00 → 60,00 | 16,77 → 16,77 | 7,63 → 7,29 | 0 → 0 |
| Sprea 2026 a piedi, giorno | 60,00 → 60,00 | 16,70 → 16,77 | 9,84 → 10,91 | 0 → 0 |
| Sprea 2026, mappa di giorno | 60,00 → 60,00 | 16,77 → 16,80 | 10,07 → 9,92 | 0 → 0 |
| Tiergarten 2026, corsa di 421 m | 59,98 → 60,00 | 16,70 → 16,70 | 11,22 → 10,30 | 3 → 0 |
| Inversione a piedi, tramonto 2026 | 58,40 → 59,97 | 16,80 → 16,80 | 11,96 → 10,73 | 12 → 1 |
| Orbita inversa, tramonto 2026 | 60,00 → 60,00 | 16,70 → 16,77 | 7,63 → 8,28 | 0 → 0 |

FPS e percentili sono medie di tre prove. Per la GPU si usa la media delle mediane dei tempi filtrati del motore. Le differenze si calcolano sui valori non arrotondati. I conteggi sommano le tre prove. In ogni misura il p99 è 16,8 ms. Con la versione B la scala è 100% anche al minimo, nessun intervallo raggiunge i 50 ms e la prova più lenta registra 59,90 FPS.

- **421 metri.** In A si ripete la pausa a Z 841 in due prove su tre. In B nessun intervallo supera 20 ms. Le catture dei riflessi fuori vista scendono da 1.028–1.031 per corsa a zero. La GPU risparmia mediamente 0,92 ms. Il numero di cambi di dettaglio delle piante per corsa resta 568.
- **Inversione a piedi.** Il massimo si riduce da 166,6 a 33,4 ms. Si passa da sette pause di almeno 50 ms a zero. La scala minima sale dal 90% al 100%. La camminata breve del 2026 registra un altro intervallo di 33,4 ms, a Z 680,4. In totale gli intervalli oltre 20 ms passano da 16 su 23.797 a 2 su 23.847 e quelli da almeno 50 ms da otto a zero. I picchi della versione B restano isolati.
- **Sprea.** Si mantengono le catture in ogni fotogramma di movimento in entrambe le versioni. La risoluzione del riflesso resta il 46% per asse su desktop. La distanza utile è 107,2 m nella vista a terra e 360 m dall'alto. A piedi il costo GPU sale di 1,07 ms, dalla mappa scende di 0,15 ms. Entrambe le viste restano a 60 FPS.
- **Mappa.** Le due orbite dirette all'incrocio e quella sulla Sprea hanno tempi GPU leggermente inferiori in questa serie, mentre l'orbita inversa richiede 0,65 ms in più. Le differenze più piccole cambiano anche di segno fra serie. Il risultato stabile è la fluidità a scala piena.
- **Avvio e arresto.** Una pagina nuova per prova, con attesa di 4,5 s dopo la disponibilità iniziale e altri 2 s di movimento esclusi dalle misure. Il primo fotogramma segnalato come fermo arriva in circa 156–200 ms. La scala finale è 100%.
- **Ripetibilità.** I valori in tabella e nel CSV riguardano la serie completa successiva alla semplificazione della canaletta. Nella precedente serie di 54 prove, prima di quella sola correzione, si erano misurati 18 e 0 intervalli oltre 20 ms. In entrambe le serie la svolta mantiene un ampio miglioramento. Non è possibile attribuire le differenze fra serie alla canaletta.

### Ripetere il confronto

Il [CSV delle 54 prove](vegetazione-misure.csv) contiene un record per prova in ordine di esecuzione. `n` conta gli intervalli fra fotogrammi. `ready`, `settled`, `gpu`, percentili e massimo sono in millisecondi. `scale` e `min` sono percentuali per asse, `idleScale` è una frazione. Le quote sono in metri, `stalls` indica Z del viale e durata in ms separate da @. I tempi di caricamento precedono la finestra di misura.

Con Chrome e `playwright-core` disponibili, indicare due copie complete del progetto con dipendenze installate e una directory di risultati nuova. Lo script inserisce gli strumenti di misura in memoria soltanto nel server locale. A era lo stato di lavoro precedente alle modifiche di questo ciclo, già diverso dal commit pubblicato.

```sh
node scripts/compare-walk.cjs --reference "$PRIMA" --candidate "$DOPO" --profile \
  --routes return,mapBack,walk26,map26,walk42,map42,bank,river,run --rounds 3 --out risultati
```

Le misure brevi durano 10 s. Le camminate partono da X 40, Z 712 e X 362, Z 166 prima del riscaldamento e procedono a 3,2 m/s. Le orbite hanno centro X 38, Z 565 e X 350, Z 77, raggio di 105 e 146 m e quota di 86 e 65 m. La corsa misura 52,625 s da Z 898 a Z 477 a 8 m/s. La svolta ruota di 180° in due secondi rallentando a X 40, Z 568. L’orbita inversa ripercorre quella del 2026 al contrario.

## Verifiche funzionali

- `npm test` ha superato 423 test. La prima prova aveva rilevato 10.800 indici nel lotto dei cordoli del 2026, oltre il limite di 10.000. Sul tratto circolare di Runder Platz un campione della canaletta distava 0,9 mm dalla retta fra quelli adiacenti. Unendoli il conteggio è sceso a 9.846 nel 2026 e a 8.676 nel 1942. Il profilo del Tiergarten rimane completo. Ho ripetuto le 12 inquadrature e il dettaglio dell'aiuola. Tutti i file JPEG sono rimasti identici.
- `npm run build -- --base=/berlin-atlas/` è riuscito, con avviso di Vite per i pacchetti sopra 500 kB. La build è stata provata in locale su WebGPU e WebGL. Verificati passaggio da passeggiata a mappa e ritorno, cambio di epoca, illuminazione diurna, tramonto, notte e colori piatti, alberi, occlusione e finiture attivati e disattivati. Nessun errore degli shader o cambio imprevisto del motore nelle scene provate.
- Con il contesto urbano caricato, per ciascun motore e ciascuna epoca sono stati verificati 3.370 campioni sui 421 m in entrambe le direzioni, 678 sulla deviazione e 194 per ciascun accesso a Z 772 e 898. Nessun ostacolo. Il cambio massimo di quota fra campioni a 25 cm è 1,2 cm sul tratto diretto e 0,75 cm sulla deviazione del 2026. Nel 1942 la deviazione attraversa volutamente un cordolo di 7 cm. Il passaggio in asse resta accessibile. I raggi verticali dei test confermano lo scarto inferiore a 1 mm fra quota di camminata e piano del modello nei punti campionati del Tiergarten, esclusi i rilievi tattili.
- La clip di 24 secondi riprende la scena WebGPU in quattro movimenti a passo fisso a 30 fotogrammi al secondo. Le prestazioni nella tabella vengono dalla misura in tempo reale separata.
- **Limiti**. Le misure riguardano il Mac di prova. La simulazione del formato telefonico verifica comandi e layout. Restano da misurare le prestazioni su telefono fisico a freddo e dopo dieci minuti. Le modifiche sono locali e la pubblicazione precedente resta invariata.
