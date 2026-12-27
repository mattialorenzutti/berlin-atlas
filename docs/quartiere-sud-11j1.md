# 11J.1 · Quartiere tra l’arco e la stazione sud

[Pianta sovrapposta e confronto prima/dopo](../raw/phase11j1/index.html) · [Piazzale](piazzale-sud-11.md) · [Stazione](suedbahnhof.md)

## A · Lettura delle fonti

Il modello precedente ricavava 21 isolati da uno schizzo ruotato. Una regola automatica sceglieva la distribuzione dei cortili e assegnava 26 o 36 m in funzione della distanza dall’asse. Questo metodo lasciava visibili frammenti della città contemporanea fra gli isolati.

- **Impronte.** Il riferimento principale è la [pianta GBI del febbraio 1942, raccolta Wolfgang Schäche](https://immermodern.de/sites/default/files/Images/2024-08/g5_2_h-1.JPG). Nella [riproduzione di studio](../raw/boulevard/1940-42/piante/Schaeche-GBI-Nord-Sued-Achse-1942-02.jpg) le campiture nere descrivono masse e i vuoti bianchi suggeriscono corti e passaggi. Il numero di unità edilizie o amministrative non si ricava dal solo colore.
- **Confronto.** La [pianta BLDAM Sep. 368.3](../raw/boulevard/11-stazioni/BLDAM-48-b-15_Sep-368_3.jpg) conferma l’organizzazione asimmetrica dei due margini, la grande corte orientale e lo slargo trasversale. A ovest i volumi e le corti variano. Per esempio, il grande vuoto circolare è leggibile sul foglio del 1942. La [Sep. 369.3](../raw/boulevard/11-stazioni/BLDAM-48-b-25_Sep-369_3.jpg) aiuta a distinguere la testata della stazione e il piazzale a sud dei binari. Le [vedute Sep. 392.3](../raw/boulevard/11-stazioni/BLDAM-48-e-29_Sep-392_3.jpg) e [392.4](../raw/boulevard/11-stazioni/BLDAM-48-e-30_Sep-392_4.jpg) mostrano una fase del plastico. Non forniscono prospetti quotati delle singole ali. [Inventario e crediti](../raw/boulevard/11-stazioni/Fonti.md).
- **Dimensioni.** Il [Deutsches Historisches Museum](https://www.dhm.de/archiv/magazine/berlin-mitte/Docu/in02_gener.htm) indica 800 × 300 m. Il [Geschichtsparcours Papestraße, p. 56](https://www.nachhaltige-erneuerung.berlin.de/fileadmin/_migrated/content_uploads/geschichtsparcours_papestrasse.pdf#page=30) confronta le soluzioni del 1939 e del 1941. Manteniamo gli 800 m già adottati tra le facciate e i due raccordi di 8 m sui fianchi. Le varianti con misure diverse rimangono distinte.

## B · Registrazione locale

Il [tracciato](../src/south-district-plan.js) usa pixel locali del ritaglio da (230, 2310) a (970, 2830) sulla riproduzione 1200 × 3141. Nord in alto. L’ascissa 369 corrisponde all’asse, con 2,80 m per pixel. Le ordinate 88 e 377 corrispondono al centro dell’arco e al fronte nord della stazione, distanti 859,5 m. La scala longitudinale è quindi circa 2,97 m per pixel. Il centro di lavoro è a y 2398 sul foglio intero, cinque pixel a nord del candidato indicativo della [prima lettura](boulevard-piante-tarde.md). Si tratta di un adattamento a due ancoraggi del modello, senza precisione catastale.

Il margine nord è tagliato alla fine degli isolati già modellati accanto all’arco. A est il fronte è arretrato localmente fino a x 204,4 m per conservare la strada di servizio e i marciapiedi dell’atlante. La differenza è visibile sulla sovrapposizione e interessa entrambe le epoche. Lungo il limite ferroviario il modello si ferma prima dei raccordi esterni.

## C–D · Gruppi geometrici

| Sigle locali | Elementi ripresi dalla pianta |
| --- | --- |
| SW01–02 | Testate e corti dietro l’arco |
| SW03–05 | Corpi sfalsati, corti e fascia piantumata occidentale |
| SW06 | Corti minori, corte circolare aperta verso est e fronte sul piazzale |
| SW07–10 | Ali a pettine, sequenze di cortili e arretramento verso la stazione |
| SE01–03 | Fronte orientale, grande corte aperta e ali longitudinali |
| SE04–05 | Piccolo piazzale, corti e ritorni presso la stazione |

I 15 gruppi suddividono 186 corpi rettilinei. La parete interna della corte SW06 segue 36 campate curve approssimate da corde, con apertura verso l’asse. Il raggio e il dettaglio delle campate sono scelte di modellazione. Le sigle sono identificativi di lavoro. Mancano prove per assegnare funzioni e progettisti ai singoli edifici.

## E–G · Spazio pubblico, architettura e trasformazione

Le [superfici del quartiere](../src/south-district-realm.js) collegano le corti alle strade, alle fasce laterali e alla testata trasversale. L’impronta di progetto intercetta 4.324 record catastali su 641.813, con una variazione netta di 328 rispetto alla 11J. I record restano nel livello Berlino.

I [prospetti](../src/south-district-elevations.js), le altezze, i tetti, le finiture, le fontane, gli arredi e le luci sono interpretazioni. Nel 1942 la corte ovest ha un ritmo ad archi e i fronti orientali un basamento con portali e lesene. Nel 2026 si aggiungono vetrine, interventi sulle coperture, mercato, sedute, verde, visitatori, rastrelliere, attraversamenti e una fascia ciclabile. Gli autobus mantengono il circuito precedente. Le strade secondarie non hanno un nuovo traffico simulato.

## H · Verifica

- [Studio interattivo locale](../raw/phase11j1/index.html) con impronte sovrapposte, sigle disattivabili e 13 inquadrature per epoca in WebGL. Lo script `node scripts/south-district-study.mjs` rigenera la pagina dai dati geometrici e richiede il JPEG di studio e le catture locali per la consultazione.
- Le viste dirette sono `district-plan`, `district-west`, `district-court`, `district-east`, `district-entry`, `district-lane` e `district-gallery`. Aggiungere `&year=1942` o `&year=2026` dopo il parametro `?view=`.
- I [test di integrazione](../tests/south-district-integration.test.js) percorrono cinque segmenti con campionamento a un metro nelle due epoche, verificano l’accesso alla corte e controllano la maschera urbana. Gli altri test del quartiere verificano impronte, ostacoli, terreno, luci e dettaglio a distanza.
