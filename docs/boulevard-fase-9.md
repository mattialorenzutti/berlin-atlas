# Dal Runder Platz all’arco · fase 9

[Confronto interattivo](boulevard-9.html) · [Inquadratura dall’arco](http://localhost:5197/?view=boulevard-survey&year=1942&sun=day) · [Vista notturna del 2026](http://localhost:5197/?view=boulevard-cross&year=2026&sun=night)

La [pianta di febbraio](boulevard-1942.html) guida il tracciato dei 34 lotti e dei 78 vuoti interni. Il modello conserva i due punti di controllo sull’asse. La registrazione e gli scarti della scansione sono descritti nel [rilievo](boulevard-realignment.md). Il 1942 rappresenta il progetto irrealizzato. Il 2026 esplora un possibile riuso.

| Fase | Intervento e limiti |
| --- | --- |
| 9.1 | Finestre semplificate visibili fino a 4,4 km per i gruppi del boulevard. Verifica dalla vista sopra l’arco e dall’estremo opposto. |
| 9.2 | Schede per [13 lotti ovest](boulevard-9-ovest.md), [16 est](boulevard-9-est.md) e [5 culturali](boulevard-9-cultura.md). Ogni inquadratura ha un ricalco con corti sul foglio del 1942. |
| 9.3 | Studi individuali dei fronti longitudinali, risvolti e testate. E05 e E06 esplorano due soluzioni per gli edifici pubblici. Le attribuzioni a Interno e Istruzione restano [ipotesi](boulevard-ministeri.md). |
| 9.4 | Sala a falde, padiglione ottagonale, torre scenica, galleria e palazzo a due testate. I nomi descrivono la composizione. Restano aperte le corrispondenze fra le tre sale e il programma del 1941. |
| 9.5 | Achteckplatz con struttura su quattro pilastri e figure ai lati del varco. È una proposta di studio, dato che il centro è poco leggibile nelle vedute. Il Rechteckplatz ha giardini longitudinali. La [variante Tamms](http://localhost:5197/?view=tamms&variant=tamms&year=1942) resta separata. |
| 9.6 | Attici, shed, lucernari e falde adatti alle singole impronte. Quattro tonalità delle coperture, giardini e disegni minerali nelle corti. Altezze, colori, dettagli scolpiti e sistemazione dei cortili sono interpretativi. |
| 9.7 | Fasce in pietra e quattro attraversamenti. Arredi distanziati dagli imbocchi, finiture metalliche per epoca e vetri con luce serale. |
| 9.8 | Dodici raccordi locali sugli intervalli tra gli isolati, interruzioni dei cordoli e aggiornamento delle superfici percorribili. La continuità della viabilità oltre il margine del progetto richiede una verifica cartografica autonoma. |

## Verifica

231 test superati e build Vite completata. Il [controllo della fase 9](../tests/boulevard-phase9.test.js) verifica visibilità e distanze dagli arredi. Le prove di settore controllano le geometrie della ricostruzione. Le immagini locali in `raw/boulevard/fase-9/` includono 51 inquadrature finali WebGPU e tre controlli WebGL. La galleria presenta 34 confronti individuali e otto generali, con identica camera e luce diurna. Per rigenerarla dopo una modifica alle schede eseguire `node scripts/boulevard-nine.mjs`. Le catture e la scansione devono restare nella cartella locale raw.

Per un controllo successivo, confrontare gli alzati con tavole quotate per lotto e verificare le corrispondenze archivistiche prima di adottare denominazioni ufficiali. Il confronto tra le viste misura le modifiche al modello, senza attestare l’esattezza storica degli alzati.
