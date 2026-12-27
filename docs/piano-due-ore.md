# Berlin Atlas · Le prossime due ore

**Obiettivo** — Rendere più stabile il percorso nel Tiergarten e provare una sola estensione del dettaglio alla riva della Sprea. Alla fine delle due ore tenere solo i cambiamenti che migliorano la vista da terra e dalla mappa senza perdere fluidità.

[Esito della prova locale, dati sugli alberi e confronto WebGPU](vegetazione-e-fluidita.md) · [Misure per ripetizione](vegetazione-misure.csv)

Dopo il filare pilota abbiamo ripreso il punto 02 del [piano generale](prossimo-ciclo.md). Il [confronto sui nove filari occidentali](filari-sprea.md) tiene separate le prove di zoom e di camminata dal primo ciclo.

## Punto di partenza

Il riferimento è il [tratto est già aggiornato](prossimo-ciclo.md), da Z 477 a Z 898. Nelle prove brevi WebGPU sul Mac M4 Pro la nuova versione mantiene 59,6–60 FPS e la scala al 100%. Si contano però 9 intervalli oltre 20 ms su 7.174, contro 1 su 7.179 in precedenza. In una corsa completa nel 2026 la scala media è stata del 98,7%, con un minimo dell’82,5%. Serve capire quali rallentamenti si ripetono.

| Minuti | Lavoro | Risultato atteso |
| --- | --- | --- |
| 00–15 | Registrare un percorso ripetibile | Due movimenti di camera e un riferimento salvato |
| 15–45 | Isolare gli scatti del Tiergarten | Una causa verificata oppure un elenco di ipotesi escluse |
| 45–70 | Rifinire i raccordi da vicino e dall’alto | Un confronto ravvicinato e uno in pianta |
| 70–95 | Provare un filare lungo la Sprea | Una variante reversibile o un secondo controllo del Tiergarten |
| 95–120 | Ripetere le misure e scegliere cosa tenere | Risultati, immagini, breve video e stato dei test |

## 00–15 · Fissare le condizioni

- Salvare una copia di confronto dello stato locale e rendere riutilizzabili i movimenti di prova. Mantenere il codice di misura fuori dal percorso di rendering della versione pubblica.
- Riprendere il viale verso nord a X 40 da Z 898 a Z 477 a 8 m/s. Far ruotare la mappa attorno all’incrocio a X 38, Z 565. Usare tre ripetizioni intervallando riferimento e variante, con stessa luce, risoluzione e inquadratura.
- Annotare il primo caricamento a parte. Registrare tempo tra fotogrammi, quota della camera, scala effettiva e tempo GPU durante movimento e arresto.

## 15–45 · Cercare gli scatti

Nel 2026 controllare le zone intorno a Z 882, 664, 548 e 487. I punti sono candidati emersi da una corsa. Confrontarli con Z 710, dove la versione precedente ha ridotto la risoluzione. Ripetere anche la camminata a luce diurna del 1942, che ha mostrato la maggiore oscillazione dei tempi GPU.

1. Verificare se lo stesso evento compare in almeno due corse su tre. Annotare i cambi di dettaglio delle chiome, i caricamenti dei settori urbani e le variazioni di scala in quel momento.
2. Provare una variabile alla volta, iniziando da quella che coincide con il rallentamento. Se uno scatto segue il caricamento di un settore, provare a distribuire quel lavoro su più fotogrammi. Se segue un cambio delle chiome, verificare le soglie di distanza durante un’inversione.
3. Se la causa resta incerta, conservare le misure e lasciare invariate le impostazioni generali di qualità.

## 45–70 · Raccordi del Tiergarten

- Seguire il passaggio in asse a X 40 nelle due epoche e la deviazione a X 54 nel 2026. Osservare da un metro di altezza i bordi delle rampe, la fine dei cordoli e la fascia fra prato e pavimentazione. Provare anche le entrate del parco a Z 772 e 898.
- Verificare i punti di contatto in luce radente e i rilievi delle fasce tattili durante lo zoom. Correggere soltanto difetti visibili e riproducibili. Tenere libero il percorso e conservare la differenza fra il 1942 e il 2026.
- Passare dalla prima persona alla mappa e ripetere il movimento al contrario. Il lato ovest resta il confronto visivo.

## 70–95 · Un solo filare sulla Sprea

Se persistono scatti da 50 ms nello stesso punto o si trova una discontinuità del suolo, dedicare questi 25 minuti al Tiergarten. Altrimenti scegliere il filare più visibile dalla riva e dalla mappa.

Provare variazioni deterministiche di altezza, silhouette e tonalità con le istanze già disponibili. Conservare il ritmo del filare e le posizioni dei tronchi. Controllare a piedi le basi degli alberi e dalla mappa i profili delle chiome. Ripetere con riflessi attivi e a parità di risoluzione dell’acqua. Scartare la variante se introduce sfarfallio, chiome duplicate o una nuova passata di rendering.

## 95–120 · Confrontare e chiudere

- Ripetere i quattro movimenti brevi di riferimento, tre volte per versione. Sul Mac di riferimento puntare ad almeno 59 FPS, p95 entro 18 ms e perdita di scala media entro 2 punti percentuali. Confrontare anche p99, intervalli oltre 20 ms e pause ripetute da 50 ms. Evitare di compensare abbassando la qualità generale.
- Eseguire `npm test` e `npm run build -- --base=/berlin-atlas/`. Provare WebGPU e WebGL, cambio di epoca e modalità senza finiture. Verificare la soglia di 1 mm fra piano visibile e piano di camminata nei punti campionati e l’assenza di ostacoli.
- Conservare immagini affiancate, una clip e una tabella con i risultati. Indicare cosa resta in locale e cosa è stato scartato. La tenuta termica su telefono va verificata separatamente su hardware fisico, a freddo e dopo dieci minuti.
