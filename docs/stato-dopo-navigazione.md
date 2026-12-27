# Berlin Atlas · Stato dopo la navigazione desktop

Il riferimento è la [versione e4cf087](https://github.com/mattialorenzutti/berlin-atlas/commit/e4cf087). Le priorità qui sotto sono una proposta per il lavoro successivo. Il [piano generale](roadmap.md) contiene il dettaglio storico delle attività.

## Cosa comprende il rilascio

- Desktop WebGL e WebGPU con trascinamento sul piano della mappa, zoom sul puntatore, rotazione e inclinazione con il tasto destro o Ctrl, bussola e cambio 2D/3D. Le viste architettoniche quasi orizzontali limitano lo spostamento vicino all’orizzonte. Da provare ancora con un trackpad fisico.
- Il rilascio precedente comprende le finiture dell’arco, il [piazzale sud](piazzale-sud-11.md), il fronte nord e l’atrio del Südbahnhof. Il viale con alberi, traffico e rampe a cielo aperto era già online.

## 1 · Portare online il lavoro locale

| Ordine proposto | Modifiche già presenti in locale | Controllo prima della pubblicazione |
| --- | --- | --- |
| 1 | [Caricamento mobile per zone](mobile-performance.md) di terreno ed edifici | Misurare separatamente prima interazione, scena illuminata e distretto. Provare rete lenta, mancato caricamento di una zona, spostamenti veloci e ritorno alla vista iniziale su iPhone e Android. |
| 2 | [Großer Platz](civic-square.md), [Große Halle](hall-exterior.md), Reichstag, [Cancelleria, Führerpalast e OKW](phase-11-south-west.md) | Verificare facciate secondarie, gallerie simmetriche, tetti, materiali e luci notturne a camera fissa nelle due epoche. Controllare i due ingressi del museo. |
| 3 | [Runder Platz](phase-11-runder.md), Apollo, Allianz, Soldatenhalle, cordoli e raccordi | Verificare fontana, passaggi pedonali e giunti fra pietra e asfalto. Controllare le geometrie curve da vicino. |
| 4 | [Palazzi della Prachtallee](phase-11-prachtallee.md) | Confrontare fronti, corti e coperture con il viale già online. Verificare i cambi di dettaglio negli spostamenti. |

Le modifiche condividono materiali, illuminazione e codice di visualizzazione. Per ogni gruppo serve una build isolata con test e confronto WebGL/WebGPU nelle due epoche. La pubblicazione dei gruppi successivi resta separata da quella della navigazione.

### Riscontro sulle prestazioni

Due aperture per versione con Chrome in emulazione mobile WebGL, 393 × 790, DPR 3, rete simulata 10 Mbit/s in download e 3 Mbit/s in upload, latenza 70 ms. Valori in secondi nelle due esecuzioni di `scripts/mobile-startup.cjs` contro le anteprime locali di produzione.

| Versione | Mappa interattiva | Scena illuminata | Distretto pronto |
| --- | --- | --- | --- |
| Rilascio e4cf087 | 1,90 / 1,88 | 11,86 / 11,66 | 12,15 / 11,97 |
| Locale con pacchetti geografici | 1,27 / 1,28 | 3,00 / 2,85 | 3,37 / 3,18 |

La versione locale comprende anche le revisioni grafiche in corso. Il confronto misura le due versioni nel loro insieme. Restano da misurare rete pubblica e dispositivi fisici.

## 2 · Completare i settori aperti

1. **Settore nord.** Allineare le rive del [Großes Becken](bacino-11.md), le due torri e le banchine. Scegliere una variante coerente del Rathaus. Verificare i lotti di marina e polizia prima di spostare gli edifici. Poi impostare il [Nordbahnhof](stazioni-11.md) con quote e raccordi ferroviari espliciti.
2. **Südbahnhof.** Chiarire quota e ampiezza della scalinata prima di modellarla. Verificare le sezioni dei binari, le ali, gli isolati laterali e il raccordo sud. Tenere distinte le misure del piazzale riportate dalle diverse tavole.
3. **Tiergarten e percorso pedonale.** Verificare gli otto percorsi e i collegamenti agli attraversamenti. Controllare recinzioni, alberi sovrapposti, lampioni e collocazione storica degli stendardi. Nel 2026 migliorare precedenze, svolte, continuità ciclabile e interazioni alle fermate.
4. **Verifica documentaria.** Completare le attribuzioni dei [34 lotti](prachtallee-10.md). Cercare copie leggibili di KS 3575 (2), KS 3573 (6) e LAB 449. Confrontare OKH, Soldatenhalle, Reichsmarschallamt e Reichstag con le [nuove fonti](altre-fonti-11.md). Separare dettagli documentati, ricostruzioni per analogia e proposte 2026.
5. **Controlli finali.** Percorrere tutto l’asse nelle due epoche, con luce diurna, tramonto e notte. Verificare collisioni, sfarfallii, passaggi fra livelli di dettaglio, riflessi e memoria su telefoni reali.

Gli interni del museo sotto il padiglione restano rinviati come concordato.
