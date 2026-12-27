# Allianz am Runden Platz

L’edificio di Karl Wach e Heinrich Rosskotten occupa il lato est del Runder Platz. Il fronte concavo guarda a ovest verso la fontana. La sede della Mohrenstraße è un altro progetto.

## Documenti e lettura

- Hsiu-Ling Kuo, [Monumentality and Modernity in National Socialist Architecture](https://hdl.handle.net/1842/24796), Università di Edimburgo, 2004, § 5.4. Nella [pianta a p. 207, fig. 69](https://era.ed.ac.uk/server/api/core/bitstreams/b08a6726-36e1-4fd7-bc1e-511e1db54391/content#page=218) si distinguono due corti laterali e una corte minore dietro il corpo centrale. Nel [prospetto a p. 208, fig. 70](https://era.ed.ac.uk/server/api/core/bitstreams/b08a6726-36e1-4fd7-bc1e-511e1db54391/content#page=219) conto nove archi per lato e tre sotto il balcone centrale, escludendo le svolte agli angoli. Entrambe le tavole sono attribuite al Bundesarchiv, KS 3721. Le quote fini delle scansioni restano incerte.
- Il disegno mostra aperture alte sotto una fila di finestre più piccole, una cornice sporgente e un coronamento ritmato. La scelta degli 8 m per il portico si riferisce alla proposta del 1937 descritta da Kuo. Arco e rivestimenti erano ancora in discussione nel 1940.
- Il [plastico fotografato da Willy Pragher nel 1939](https://commons.wikimedia.org/wiki/File%3ABerlin-_Modell_vom_Runden_Platz%3B_mit_Allianz-Neubau%3B_von_oben_-_LABW_-_Staatsarchiv_Freiburg_W_134_Nr._015680.jpeg) è un riferimento complementare per la collocazione sulla piazza.

## Inserimento in Berlin Atlas

Il lotto orientale della [planimetria urbana](south-approach.md) mantiene la sagoma esterna di riferimento. Il fronte è campionato in 46 segmenti a raggio 110 m, sull’intervallo ±26°. Ne risultano circa 99,83 m di sviluppo e 96,44 m di corda. La scansione non permette di trattare queste misure come quote d’archivio. La proiezione delle 21 campate sul fronte riserva due intervalli aggiuntivi alle spalle d’angolo e ai pilastri ai lati del balcone. Il passo di 4,34 m, il vano largo 3,10 m, l’arretramento di 4,80 m e la quota di copertura di 32 m sono stime.

Il lotto urbano presenta una rientranza sul lato nord che limita la prima corte. Le tre corti sono adattate al perimetro e restano aperte fino a terra. La loro forma esatta, i risvolti angolari, la copertura piana e i dettagli dei fronti secondari hanno attendibilità inferiore al fronte sulla piazza. Il modello rappresenta l’esterno e permette di camminare sotto il portico nelle due ambientazioni.

I [test](../tests/allianz.test.js) verificano il raggio, le corti, il passaggio sotto tutte le arcate, gli ostacoli e la sostituzione degli edifici contemporanei.

## Facciate laterali e corti dei due edifici curvi

Le tavole consultate descrivono meglio i prospetti sulla piazza rispetto ai lati secondari. Il [modulo dei fronti secondari](../src/crescent-wings.js) usa il bordo dei lotti per collocare finestre con davanzali e traversi, portali di servizio, pluviali, basamenti e mensole sotto i cornicioni. All’Allianz il fregio prosegue sopra la seconda fila di finestre. Alla Haus des Fremdenverkehrs continua invece la terza fila di aperture più piccole. Il portale di servizio è un rilievo di facciata e non dà accesso all’interno.

Le sette corti dei due edifici rimangono scoperte. I davanzali e le finestre seguono il verso interno di ogni parete, con quattro registri sopra il piano terra. Il coronamento alto 64 cm, la scossalina perimetrale, il tono più scuro della copertura e le aggraffature radiali sopra la sala occidentale sono scelte interpretative. I [test](../tests/allianz.test.js) controllano la presenza di vetri rivolti verso le corti e verso strada, la continuità delle aperture a cielo libero al centro di tutte le corti e la presenza del coronamento.
