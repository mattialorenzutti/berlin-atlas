# Runder Platz e Landwehrkanal · verifica di raccordo

Il Runder Platz conserva il centro a progressiva 1530 m e il raggio di 105 m. I portici concavi dell’Allianz e della Haus des Fremdenverkehrs seguono il raggio di 110 m del modello. La pavimentazione ai piedi dei portici prosegue ora sotto entrambe le arcate. L’apertura meridionale conserva la svolta obliqua verso Potsdamer Straße. A progressiva 1750 m il bordo del marciapiede allargato incontra quello del viale a 92 m dall’asse. L’intervallo di 1 m nel raccordo è stato chiuso. [Piazza e accessi](south-approach.md) · [Pianta e prospetto Allianz](allianz.md)

## Rive e impalcato

Ho riportato tre sezioni parallele all’asse del modello sul foglio 4233 (1939) di HistoMap. La conversione parte da `pointOnAxis(progressiva, scostamento)` e trasforma `(391000 + x, 5820000 − z)` da EPSG:25833 a EPSG:3068. Con `cs2cs` la coppia in uscita è nord, est. Il punto d’immagine è `(E − 22400,5, 21999,5 − N)`. La lettura delle rive è arrotondata a circa 5 m. I valori del fondo odierno derivano dalle intersezioni con il triangolato `water.bin` e sono arrotondati al metro. [Foglio 4233 e world file](boulevard-canale.md#carte-catastali-coeve)

| Scostamento dall’asse | Foglio 1939, progressive approssimative | Acqua del fondo attuale, progressive |
| --- | --- | --- |
| 92 m a ovest | 1705–1735 m | 1707–1731 m |
| Sull’asse | 1760–1790 m | 1762–1789 m |
| 60 m a est | 1795–1825 m | 1805–1836 m nel ramo meridionale |

La confluenza presso la Königgrätzer Brücke rende meno diretto il confronto a est. Le due rive del catasto inquadrano la posizione e l’obliquità del passaggio. Per le texture e per le sponde immediatamente a lato del ponte la scena usa il perimetro dell’acqua attuale, in modo che le brevi banchine si fermino al pelo d’acqua. I parapetti seguono lo sbieco e il raccordo allargato. Le quote di calpestio restano quelle del viale (0,40 m su carreggiata, 0,46 m sui marciapiedi). L’impalcato e le banchine sono uno studio volumetrico condiviso dalle due epoche. Servono il profilo di progetto, la sezione di sponda e le quote di appoggio per stabilire pendenza, franchi, campate e spalle. [Studio del passaggio](boulevard-canale.md)

I fogli catastali e la documentazione ferroviaria attestano infrastrutture a livelli distinti, fra cui il sottopasso S-Bahn e il viadotto Hochbahn. La geometria disponibile basta per conservare le visuali, le rive e la continuità pedonale. Per raccordare i nuovi tracciati ferroviari occorrono le tavole longitudinali e i fascicoli GBI del tratto. [Gleisdreieck e Kolonnenbrücke](boulevard-canale.md#gleisdreieck-e-kolonnenbrücke)

## Edifici privati

| Edificio | Confronto per il 1942 | Stato nel modello |
| --- | --- | --- |
| Allianz | La fig. 69 mostra due corti laterali e un invaso posteriore minore. La fig. 70 mostra nove arcate per lato e tre sotto il balcone centrale. Kuo distingue la proposta del portico del 1937 e la sospensione dei lavori a interrato e corte nel gennaio 1942. | La sagoma urbana e le tre corti esistenti sono compatibili a questa scala. Raggi e profondità sono stime. |
| AEG | La pianta del 1939, fig. 62, ha una barra continua sul viale e corpi trasversali di diversa lunghezza fra tre corti principali. Le figg. 63–64 mostrano un corpo d’ingresso emergente, con zoccolo alto e scansione serrata. Nel confronto con gli isolati W il tracciato delle corti da solo ammette più accostamenti. | Il dislivello interno di 4 m e l’atrio di 7 m valgono per il progetto pubblicato. Per trasferirli serve la rispondenza dimostrata fra KS 3735 e l’impronta di febbraio. |
| Agfa | Il progetto del 1940 indica un fronte di 115 m, piano terra alto 8,5 m, cornice a 28 m e attico a 34 m. Il fronte rettilineo del lotto schematico all’angolo sud-ovest misura circa 59 m. Anche il fronte di W01 ha lunghezza diversa. | La facciata pubblicata richiede una pianta d’insieme o una sezione quotata per distinguere sviluppo del fronte, lotto e variante. Il retro e il dislivello restano provvisori. |
| Grand Hotel | Le figg. 73–74 mostrano la relazione con il gruppo Pinnau, le due parti attorno al corpo centrale e la sporgenza absidata sul retro. La pianta del 30º piano e il programma di 31 piani aiutano a identificare la torre arretrata. | Il ricalco della fig. 73 ha contrasto troppo basso per una corrispondenza univoca dei bordi. La posizione esatta nel tracciato tardo e l’altezza della torre rimangono in studio. |

[Disegni, segnature e date degli edifici privati](boulevard-prospetti-privati.md)
