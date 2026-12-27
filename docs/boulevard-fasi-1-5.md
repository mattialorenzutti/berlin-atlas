# Boulevard sud · esito delle fasi 1–5

[Confronto con 23 inquadrature](../raw/boulevard/fasi-1-5/Confronto.html) · [Inventario dei 34 corpi](boulevard-inventario.csv) · [Carta con impronte](boulevard-1942.html) · [Piano operativo](boulevard-piano-notte.md)

## 1 · Base di confronto

La base di febbraio rimane di 34 corpi e 78 corti. Il CSV si rigenera con `node scripts/boulevard-inventory.mjs`. I rettangoli in pixel corrispondono agli estremi dei poligoni adattati. Le altezze sono valori di scena. Le 16 inquadrature iniziali diurne in WebGPU a 1300 × 820 sono in [n5pre](../raw/boulevard/fasi-1-5/n5pre/). I registri [prima](../raw/boulevard/fasi-1-5/n5prelog) e [dopo](../raw/boulevard/fasi-1-5/n5postlog) riportano l’intervallo RAF del browser a vista ferma, circa 16,7 ms. Questo controllo di cadenza non misura il costo GPU in movimento.

## 2 · Registrazione

Due letture indipendenti dal Runder Platz e dall’arco sul [foglio HistoMap 4233 del 1939](../raw/boulevard/canale/histomap-4233_1939.png) e sulla [carta del febbraio 1942](../raw/boulevard/1940-42/piante/Schaeche-GBI-Nord-Sued-Achse-1942-02.jpg). Pixel sull’intero foglio con origine in alto a sinistra. Dal file PGW si ottengono est e nord in EPSG:3068 con 22400,5 + x e 21999,5 − y. Dopo conversione in EPSG:25833 si usa il riferimento dell’[atlante](alignment.md). Lo scarto indica la posizione sul disegno del 1942 rispetto alla base del 1939, positivo a est e sud.

| Lettura approssimata | K4 in px | GBI in px | Trasversale | Longitudinale |
| --- | --- | --- | --- | --- |
| Centro della Potsdamer Brücke | 183, 2092 | 536, 1526 | ≈ 0 m | +3 m |
| Centro indicativo dell’Askanischer Platz | 1040, 2250 | 852, 1565 | +37 m | −21 m |

Il secondo riferimento è uno slargo ridisegnato. Il suo centro è meno affidabile di quello del ponte. Un pixel del GBI vale circa 2,84 m, perciò il primo scarto è dell’ordine di un pixel. I risultati locali non giustificano uno spostamento rigido. All’estremità sud resta aperta la [registrazione delle fondazioni del 1941](boulevard-arco-studio.md). Le stime degli scarti presso arco e stazione non sono capisaldi indipendenti.

## 3 · Due piazze e accesso nord

- [Achteckplatz](http://localhost:5197/?view=rimpl-front&year=1942&sun=day). Il fronte di Rimpl occupa due segmenti di W10. L’asse trasversale rimane libero. [Verso est](http://localhost:5197/?view=cross-east&year=1942) e [verso ovest](http://localhost:5197/?view=rimpl&year=1942).
- [E11 in febbraio](http://localhost:5197/?view=tamms&year=1942) e [studio Tamms in giugno–luglio](http://localhost:5197/?view=tamms&variant=tamms&year=1942). Il parametro variant=tamms sostituisce E11 solo nella sessione di confronto. Rimuoverlo per tornare all’impianto base. Il corpo quadrato è ridotto a circa 135 m rispetto ai circa 165 m letti sulla tavola per entrare nel lotto di febbraio. L’adattamento vale anche per le altezze stimate. Nessuna attribuzione definitiva al dicastero. [Scheda delle piazze](boulevard-piazze-studio.md).
- [Ritorno dal canale](http://localhost:5197/?view=runder-back&year=1942). Controllati fontana, raggi, portici e visuale verso nord.

## 4 · Passaggi, palazzi privati e amministrazioni

Ripristinata la continuità del suolo sotto i portici e fino alle banchine. Il [ponte](http://localhost:5197/?view=canal-deck&year=1942) ha parapetti provvisori e limiti di cammino. Vedi [rilievo delle rive e confronto dei quattro palazzi privati](boulevard-canale-studio.md). La sezione di progetto e i raccordi ferroviari restano da reperire. Nessun nuovo attraversamento ferroviario dedotto dalla sola planimetria.

Le aperture A, B e C hanno tre fondali distinti, rispettivamente ET1, ET2 ed ET3. Gli ingressi di W04, W05 e W06 seguono gli assi opposti. Campate, ordini e profili sono interpretazioni di studio. Il corpo poligonale resta privo di cupola. I passaggi ai lati di ET4 e il fronte di ET5 mantengono gli ingombri della carta. Il [programma del 1941](boulevard-ministeri.md) e le varianti dei plastici Sep. 392 e 427 non consentono di fissare le destinazioni. Manca la verifica diretta dei richiami del fascicolo KS 3575 (2).

## 5 · Arco e piazzale

Il [nuovo arco](http://localhost:5197/?view=archSouth&year=1942&sun=day) unifica involucro e dettaglio in un solo sistema di coordinate. L’ingombro è 170 × 119 × 117 m. La luce di 88 m e la chiave a 85 m sono stime parametriche. Verificati W13, E16, gli 800 m fino alla stazione e la [vista dall’intradosso](http://localhost:5197/?view=archVault&year=1942). [Fonti e misure](boulevard-arco-studio.md).

## Verifiche del lotto di lavoro

213 test riusciti e build completata, con avviso sulla dimensione dei pacchetti. Nessuna intersezione significativa delle 34 impronte con gli altri lotti, le pavimentazioni delle piazze o le strade rilevate. Verificati in entrambe le epoche i percorsi trasversali, il passaggio sotto l’arco verso la stazione e, ogni 2 m fra le progressive 1747 e 4090, il suolo e le collisioni di progetto a ±76 m dall’asse. Il collaudo generale, i materiali e il lavoro notturno delle fasi 6–8 rimangono in programma.
