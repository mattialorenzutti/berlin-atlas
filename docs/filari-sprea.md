# Giardini della Sprea · I dieci filari

27 dicembre 2026 · Estensione locale del [filare pilota sulla riva est](vegetazione-e-fluidita.md). I nove filari a ovest occupano gli stessi 63 punti di progetto. Le viste iniziali si raggiungono con `?view=spree-gardens&year=2026&sun=day` e `?view=spree-walk&year=2026&sun=day`. Per la seconda epoca sostituire `2026` con `1942`. A piedi la voce è **Spree · west gardens**. Uscendo dalla passeggiata aperta dal link si torna alla mappa dei giardini.

## Scelte per il modello

Il [catasto arboreo di Berlino](https://daten.berlin.de/datensaetze/baumbestand-berlin-wfs-48ad3a23) copre le strade e parte delle aree verdi. Entro 60 m dai nove segmenti occidentali abbiamo contato **310 alberi distinti di 17 generi**. Gli stessi alberi possono rientrare nelle fasce di due filari. Per ciascun tratto abbiamo preso come riferimento il genere più frequente e le dimensioni locali delle chiome. La scelta spiega le differenze fra i lati del giardino. Le posizioni provengono dal tracciato ipotetico di Germania. [Metodo e limiti](fonti-filari-sprea.md) · [Campioni per tratto](filari-sprea.csv).

| Luogo | Filari | Alberi del modello nel 2026 |
| --- | --- | --- |
| Ansa occidentale | 1 e 2 | 10 querce giovani |
| Riva nord | 3 e 4 | 12 ippocastani |
| Giardino centrale | 5 e 8 | 19 platani, più alti sul lato nord |
| Giardino centrale | 6 e 7 | 17 querce |
| Terrazza orientale | 9 | 4 frassini e 9 querce |
| Ala sud | 10 | 5 ippocastani |

Per il **1942** si mantengono 76 tigli, con proporzioni, rotazioni e tonalità distinte. È un’interpretazione del filare formale. Il catasto attuale non permette di stabilire quali alberi fossero previsti nel progetto storico.

## Camminata e vista dall’alto

- Alle chiome di forma regolare subentrano rami e ciuffi. L’ippocastano ha una chioma più piena e ramifica più in basso del platano. Una serie di istanze per riva mantiene posizione, orientamento, scala e tinta di ogni pianta alle soglie di 80 e 300 m. La geometria del tronco e quella della chioma condividono la trasformazione. La vegetazione usa il sistema di ombre e riflessi esistente.
- Prati e pietra occupano in totale due superfici unite per materiale. Sei aiuole a ovest si aggiungono a quella sulla terrazza orientale. Le aperture sono larghe 2 m e si raccordano al prato dove il tronco è vicino al bordo. Il piano di camminata legge gli stessi poligoni delle superfici visibili. Sui percorsi di prova sale da 0 a 19 cm. All’innesto del passaggio orientale sale da 12 a 19 cm.
- [I controlli geometrici](../tests/river-row.test.js) lanciano raggi alla base di ogni albero, a 60 cm in otto direzioni e ogni 25 cm sui due vialetti. Tolleranza verticale di 1 mm. Verificano anche gli ostacoli a vegetazione visibile e nascosta, le due epoche, il ritorno dallo zoom e le finiture.

## Confronto WebGPU

A comprende il primo filare orientale. B aggiunge le alberature, i prati e i percorsi a ovest. Le otto coppie di immagini usano la stessa camera in entrambe le versioni. Le quattro viste a piedi sono riprese a quota 1 m per osservare gli appoggi. Il confronto prestazionale a piedi usa quota 1,67 m in entrambe le versioni, prima della correzione del piano di camminata. La passeggiata finale, a quota 1,86 m, viene misurata a parte.

Apple M4 Pro, Chrome 159, WebGPU, luce diurna. Ogni percorso comprende tre coppie di prove, in ordine AB, BA, AB. Dopo l’avvio, 4,5 s di attesa e 2 s di movimento iniziale precedono i 10 s misurati. Le medie dei percentili e dei tempi GPU sono calcolate sulle tre prove. Il tempo GPU di ogni prova è la mediana dei campioni del misuratore interno.

- A piedi, 3360 × 2100. Partenza a X −434 e Z 103, 3,2 m/s verso nord. La finestra di misura copre 32 m.
- Mappa, 3360 × 1816. Orbita attorno a X −390 e Z 28. Il raggio varia da 173 a 50 m e torna verso 173 m. La quota varia da 100 a 44 m e risale. L’orientamento cambia durante lo zoom.

| Movimento | FPS A → B | p95 in ms A → B | GPU in ms A → B | Intervalli oltre 20 ms A → B |
| --- | ---: | ---: | ---: | ---: |
| A piedi 2026 | 60,00 → 60,00 | 16,80 → 16,70 | 10,29 → 10,65 | 0 → 0 |
| Mappa 2026 | 60,00 → 59,64 | 16,77 → 16,73 | 7,92 → 7,82 | 0 → 1 |
| A piedi 1942 | 59,97 → 59,97 | 16,77 → 16,77 | 10,08 → 10,58 | 1 → 1 |
| Mappa 1942 | 60,00 → 60,00 | 16,77 → 16,70 | 8,53 → 8,22 | 0 → 0 |

**Lettura delle [24 prove](filari-sprea-misure.csv)** — La scala resta al 100% e il p99 a 16,8 ms in tutte le prove. Il costo GPU medio aumenta a piedi di 0,36 ms nel 2026 e di 0,50 ms nel 1942. Sulla mappa si riduce rispettivamente di 0,11 e 0,32 ms, calcolati prima di arrotondare. Le variazioni fra singole prove sono maggiori di alcune differenze fra medie. I riflessi mantengono la stessa distanza di calcolo a parità di camera. Una cattura per fotogramma in entrambe le versioni. Nessun caricamento di maggiore dettaglio urbano durante la finestra di misura.

**Picchi** — In A si osserva un intervallo superiore a 20 ms su 7.190, in B due su 7.181. La prima prova di zoom del 2026 in B scende a 58,90 FPS per un intervallo di 200 ms fra 2,78 e 2,98 s dalla partenza. Nelle due ripetizioni successive il massimo è 16,8 ms. Il campione non dimostra una causa precisa. L’altro picco in B è di 33,4 ms a piedi nel 1942, con una pausa della stessa durata in A in una posizione diversa.

## Controllo alla quota definitiva

Con gli occhi a 1,67 m sopra le lastre, la quota nel modello è **1,86 m**. Nelle [sei camminate aggiuntive](filari-sprea-quota.csv) la media è 60,00 FPS per entrambe le epoche. Su 3.595 intervalli nessuno supera 20 ms. Il p99 è 16,8 ms e la scala resta al 100%. Tempo GPU medio di 10,36 ms nel 2026 e 10,09 ms nel 1942. La distanza di calcolo dei riflessi segue automaticamente la camera e passa da 107,2 a 118,9 m. Queste sei misure riguardano la sola versione finale. La lettera A nel secondo CSV indica l’unica copia eseguita.

### Ripetere le prove

Con Chrome e Playwright disponibili si possono ripetere i movimenti di [compare-walk.cjs](../scripts/compare-walk.cjs) su due copie locali del progetto, con le stesse risorse e directory di risultati nuove. L’opzione `--eye-y` fissa la quota assoluta a piedi. Senza l’opzione, la camera segue il terreno.

```sh
node scripts/compare-walk.cjs --reference "$PRIMA" --candidate "$DOPO" --profile \
  --routes west,mapWest,west42,mapWest42 --rounds 3 --eye-y 1.67 --out confronto-sprea
node scripts/compare-walk.cjs --reference "$DOPO" --profile \
  --routes west,west42 --rounds 3 --out quota-sprea
```

Nel CSV i tempi sono in millisecondi e le quote in metri. `scale` e `min` indicano la percentuale di risoluzione per asse in movimento. `idleScale` esprime la frazione dopo l’arresto. `stalls` riporta la coordinata Z del percorso o del centro dell’orbita e la durata dell’intervallo, separate da @. `mirrors` conta le catture dei riflessi e `lod` i cambi di dettaglio nella scena.

## Verifica visiva e compatibilità

Lungo il sentiero dell’ansa, a 16,5 s nella registrazione, un gruppo di foglie di quercia sembrava staccato dalla chioma contro il cielo. Da vicino il rametto diventava più sottile di un pixel. Ora la lunghezza dei getti terminali delle querce è limitata al 40% della larghezza del relativo ciuffo. La forma cambia solo nella geometria di dettaglio, preparata una volta. La correzione mantiene invariati materiali, numero di triangoli e sequenza delle variazioni casuali.

Il confronto interattivo locale comprende otto coppie di immagini con la stessa inquadratura, i conteggi del catasto e le 24 prove iniziali. L’ultima registrazione include la correzione ai ciuffi, con due passeggiate, uno zoom e un’orbita. Dura 24 s a 1280 × 720 e 30 fotogrammi al secondo. I fotogrammi sono stati acquisiti a passo costante per il confronto visivo. La fluidità è misurata separatamente nel browser.

La build con base `/berlin-atlas/` e i 423 test sono passati. Chrome ha aperto i due accessi nelle prove di WebGPU e WebGL. Verificati anche cambio d’epoca, illuminazione, alberi nascosti e visibili, finiture, occlusione e passaggio a piedi → mappa → a piedi. L’emulazione touch non misura la temperatura o la fluidità di un telefono fisico. Restano da provare su telefono una partenza a freddo e lo stesso percorso dopo dieci minuti, prima di estendere il dettaglio a Potsdamer Platz.

**Ultimo controllo dopo il ritocco alle querce** — [Una prova per ciascuno dei quattro percorsi](filari-sprea-finale.csv), sulla versione finale con quota automatica. 60,00 FPS, scala del 100% e p99 di 16,8 ms in tutti i casi. Nessuno dei 2.397 intervalli supera 20 ms. Sono verifiche singole aggiuntive, separate dal confronto alternato.
