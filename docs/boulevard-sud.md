# Dal Großer Platz all’arco

Prima delle prossime fasi di modellazione, ricostruire la sequenza dei luoghi e controllare entrambe le estremità del viale. La stazione sud serve come riferimento visivo oltre l’arco. La sua ricostruzione è rinviata.

## Terza campagna · il modello e i singoli edifici

[Riallineamento e scarti](boulevard-realignment.md) · [Carta con impronte attivabili](boulevard-1942.html) · [Galleria BLDAM](../raw/boulevard/palazzi-3/pubblici/Galleria.html) · [Palazzi pubblici](boulevard-prospetti-pubblici.md) · [Palazzi privati](boulevard-prospetti-privati.md)

## Seconda campagna · programma 1941 e pianta 1942

[Esplora la pianta del 1942](boulevard-1942.html) · [Fascicolo di 18 tavole con segnalibri](../raw/boulevard/1940-42/Boulevard-1940-1942.pdf) · [Registro dei ministeri](../raw/boulevard/1940-42/Ministeri.csv)

**La base di lavoro proposta per la scena del 1942 è la pianta del febbraio 1942.** Il foglio di circa il 1938 rimane una variante distinta. Per riconoscere le destinazioni usiamo la trascrizione dell’8 settembre 1941, senza assumere che il programma sia rimasto invariato nei mesi seguenti.

- [Piante tarde](boulevard-piante-tarde.md). La tavola del fondo Schäche mostra una piazza ottagonale occidentale sulla stessa trasversale di un piazzale rettangolare orientale. Va conservata la piazza del modello in attesa di registrarne il perimetro. Il foglio non conferma le dimensioni della scena.
- [Dieci ministeri e Auswärtiges Amt](boulevard-ministeri.md). Il registro segue l’ordine delle sole amministrazioni, separatamente per lato. I numeri di riga non sono numeri di lotto. Il Ministero dell’Economia è distinto dal gruppo Wirtschaftsgruppen.
- [Slarghi e relazioni trasversali](boulevard-slarghi.md). Le aperture A, B, C del visore seguono il gruppo centrale. Nel 1942 si distinguono tre allineamenti e un rientro più a nord. Non trasferire automaticamente i punti 04–05 del foglio precedente. La nota di Speer sostiene due rapporti fra edifici contrapposti. Per attribuire loro A e B occorre ancora verificare i richiami della pianta nominativa.

### Fonti del fascicolo e verifiche successive

I primi due fogli provengono dalla [mostra Immer Modern](https://immermodern.de/strassen-von-heute/westachse). Le successive sedici pagine sono estratti integrali della [tesi di Hsiu-Ling Kuo, Edimburgo, 2004](https://hdl.handle.net/1842/24796). L’ordine e il numero di pagina del PDF originale sono nei segnalibri. La raccolta e le immagini sono copie locali di studio, escluse dai materiali pubblici dell’atlante.

1. Verificare in archivio la segnatura **KS 3575 (2)**, la data e le linee di richiamo ai lotti. La fig. 29 cita R 4604, mentre altre carte GBI sono citate sotto R 4606. Il [deposito digitale](https://era.ed.ac.uk/server/api/core/bundles/c4f763e3-bf69-4386-91e7-4ead36695be3/bitstreams) elenca un solo PDF, che termina all’indice dell’appendice 2. Non contiene tavole pieghevoli aggiuntive dopo tale indice.
2. Confrontare la versione integrale della cronaca con le due coppie riportate nella nota 3 di Speer. Verificare il programma della sala da concerti citata fra AEG e Agfa, distinta come evidenza dalla voce Philharmonie dell’elenco.
3. Registrare la carta 1942 sulle basi K4 usando punti indipendenti. Misurare lo scarto della piazza ottagonale a ovest, dei tre assi centrali e dei quattro appoggi candidati dell’arco. Cercare la sezione **KS 3573 (6)**, indicata con scala orizzontale 1:1.000 e verticale 1:500 a p. PDF 264. Correggere il rapporto fra scale prima di ricavarne altezze.

## Risultati della ricerca

[Apri il confronto interattivo](../raw/boulevard/analisi/Confronto.html) · [Sette riferimenti in pixel e progressive indicative](../raw/boulevard/analisi/riferimenti.csv) · [Fascicolo integrativo](../raw/boulevard/analisi/Fonti-integrative.pdf)

| Scheda | Evidenza | Decisione per la ricostruzione |
| --- | --- | --- |
| [Carta di progetto](boulevard-carte.md) | KART 152-012, circa 1938, intero asse, scala indicata 1:4.000 | Usare i fronti neri per confrontare la sequenza dei pieni e dei vuoti. Verificare le deformazioni della scansione. |
| [Palazzi e piazze](boulevard-palazzi.md) | Due slarghi verso est e un isolato triangolare a ovest | Sospendere l’attribuzione di nomi ai lotti. La relazione fra coppie di edifici descritta per il 1941 non basta per identificarli sul foglio precedente. |
| [Canale e ferrovia](boulevard-canale.md) | Cinque fogli K4, fonti sui trasporti e confronto con il plastico | Ricostruire per primi i margini urbani esistenti. Mancano profilo e appoggi dell’attraversamento progettato. |
| [Arco e varianti](boulevard-arco.md) | Plastici, fondazioni e segnature dei progetti del febbraio 1941 | Usare le fondazioni per il controllo della posizione. Verificare separatamente il volume dell’arco. |

### Come leggere la sovrapposizione

Il file HTML si apre in locale con la cartella delle fonti presente. Lo sfondo è la scansione originale. In azzurro sono riportate le ali schematiche di `src/precincts.js`, incluse quelle della piazza ovest. I modelli speciali, le strade e i dettagli di facciata sono esclusi. Rigenerare dopo modifiche con `node scripts/boulevard-study.mjs`.

La trasformazione di similitudine vincola due punti nel JPEG, con origine in alto a sinistra. Il centro della fontana (2676, 6850) equivale alla progressiva 1530 e il centro candidato dell’arco (2673, 10334) a circa 4159. Il fattore risultante di circa 0,755 m per pixel deriva dalle distanze della scena. Nessuno dei due punti può quindi validare la posizione della scena. Le progressive nel CSV sono arrotondate al metro per orientarsi, senza implicare tale precisione. Il punto 02 è un riferimento nell’area dell’attraversamento. I punti 04–05 sono interni agli spazi aperti.

1. Lo slargo 05 appare parzialmente occupato dalle ali della scena. Controllare le testate di entrambi gli spazi sugli stati del progetto successivi.
2. Il punto 06 è la proiezione della piazza ovest ipotizzata, a circa 287 m dall’asse. Sul foglio non si riconosce lo stesso recinto. Conservare l’ipotesi attuale separatamente.
3. Un confronto metrico richiede almeno tre punti di appoggio non allineati più punti indipendenti per misurare lo scarto. Cercarli sulle rive del canale e presso le strade superstiti della Kolonnenbrücke. Riportare i residui per settore prima di modificare gli isolati.

## Tavole di studio

Il [fascicolo locale](../raw/boulevard/Tavole-asse-sud.pdf) riunisce otto pagine intere con segnalibri. I numeri tra parentesi nei segnalibri rimandano ai PDF originali in `raw/`. Materiale di consultazione locale, escluso dalla pubblicazione del sito. I rimandi alle edizioni online e i parametri cartografici sono nella [scheda di allineamento](alignment.md).

| Tavola | Fonte consultata | Cosa permette di verificare | Limite |
| --- | --- | --- | --- |
| 1 | speer1939.pdf, p. 1 | Rete urbana e orientamento dell’asse | Scala insufficiente per i singoli edifici |
| 2 | schwarzplan.pdf, p. 1 | Isolati del centro e punti di controllo settentrionali | Copertura parziale verso sud |
| 3 | msa.pdf, p. 7, riproduzione da Werner Durth, fig. 50 | Sequenza dei volumi e viste lungo il viale | Le due immagini riprendono la stessa fonte |
| 4–5 | t4.pdf, pp. 42–43, figg. 22–24 | Tiergarten meridionale, Runder Platz, OKH e Soldatenhalle | Separare le date delle tavole e distinguere prospettiva e pianta |
| 6 | msa.pdf, p. 8, riproduzione da Reichhardt e Schäche | Inquadratura ravvicinata dell’arco del 1939 | Non trasferire il dettaglio al 1941 senza riscontro |
| 7–8 | pape.pdf, pp. PDF 29–30, pp. stampate 54–57 | Fondazioni del 17 marzo 1941 e plastici del 1939 e del 1941 | La posizione del centro va ricavata registrando il disegno |

## Piani di lavoro per tratto

I limiti sono riferimenti di ricerca. La progressiva del codice parte da AXIS_ORIGIN, 200 m a sud del centro della Halle. Runder Platz a 1.530 m e arco a circa 4.159 m sono valori della scena, non quote archivistiche. I circa 2.629 m fra i due centri sono il tratto prioritario.

### A · Varco sud e Tiergarten
- [ ] Sovrapporre [viabilità](south-approach.md), tavole 1–2 e carta del 1938. Verificare sezione del viale, incroci, dislivelli, camminamenti e limite del parco.
- [ ] Consegnare una sezione per ogni incrocio e una vista da terra verso sud. Tenere distinti gli attraversamenti documentati dalle soluzioni già adottate nell’atlante.

### B · OKH, Soldatenhalle e Runder Platz
- [ ] Confrontare tavole 4–5 con [OKH e Soldatenhalle](army-command.md), [Allianz](allianz.md) e [foto del plastico del 1939](https://commons.wikimedia.org/wiki/File:Berlin_Tiergarten_Runder_Platz_Modell_015680.jpg).
- [ ] Inventariare per quadrante Haus des Fremdenverkehrs, Allianz, fronti minori, fontana e uscite. Verificare assi dei portali, portici, cortili e raggi delle facciate. Distinguere OKH e OKW.
- [ ] Restituire una pianta delle varianti e due prospetti continui del viale.

### C · Runder Platz e Landwehrkanal
- [ ] Individuare il punto di attraversamento del canale per ogni variante. Cercare piante delle spalle, profilo longitudinale, sezione delle rive e quote della viabilità. Non presumere che coincida con un ponte odierno.
- [ ] Numerare gli isolati per lato e progressiva, confrontare gli arretramenti con la tavola 3 e identificare la piazza minore a ovest, oggi incerta. Produrre pianta delle sponde e inventario delle facciate.

### D · Landwehrkanal, area ferroviaria e Kolonnenbrücke
- [ ] Confrontare le carte ferroviarie coeve con i piani di trasformazione. Separare ciò che esisteva dalle demolizioni e deviazioni previste. Documentare espropri e conseguenze sui quartieri interessati.
- [ ] Controllare gli isolati schematici di [precincts.js](../src/precincts.js) sulla carta completa. Per ogni fronte registrare ingombro, corti, altezza, uso e fonte. Lasciare senza attribuzione gli edifici ignoti.
- [ ] Consegnare un profilo dei due lati e una verifica della prima comparsa dell’arco a quota pedonale.

### E · Kolonnenbrücke e Bauwerk T
- [ ] Registrare la tavola 7 su punti superstiti indipendenti. Il [cilindro di prova](https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09055087) è un riferimento di contesto. Evitare di usarlo come centro dell’arco.
- [ ] Separare le due configurazioni della tavola 8. Controllare ingombro indicato di 170 × 119 m e altezza di 117 m nel testo di Papestraße. Cercare prospetti ortogonali, sezione del fornice, spessore dei piedritti e apparati scultorei.
- [ ] Produrre due schede distinte. Valutare il 1941 per la posizione nell’atlante e mantenere il 1939 come variante confrontabile. Verificare la vista verso la stazione senza estendere il cantiere oltre l’arco.

## Registro delle acquisizioni

1. [Bundesarchiv, KART 152-012](archive-requests.md). Scansione integrale acquisita per studio locale. La vecchia bozza di richiesta è superata per questa carta. Confrontarlo con una pianta indipendente più tarda. Nessun messaggio inviato.
2. [Der Umbau der Reichshauptstadt, 1938, fig. 4](https://sbc.org.pl/Content/1034499/PDF/B%C5%9A-So52-1938-12-0001.pdf?handler=pdf#page=16). Figura 4 consultata nella scansione indicizzata. Download integrale scaduto.
3. Cercare in R 4606 piante di lotto e sezioni usando Nord-Süd-Achse, Landwehrkanal, Gleisdreieck, Kolonnenbrücke e Bauwerk T. Annotare segnatura, data, versione, scala, provenienza delle riproduzioni e diritti.

## Quando passare al 3D

Per ogni tratto consegnare una pianta sovrapposta alla scena, scarti in metri su punti di controllo indipendenti e una lista di correzioni. Classificare ogni misura come documentata, dedotta o ipotetica. Con la sola fotografia mantenere un volume provvisorio. Per il 1942 dichiarare da quale variante proviene ciascun elemento. Progettare il riuso civile del 2026 separatamente, conservando le stesse inquadrature. Il prossimo lavoro riguarda C e D in parallelo con la registrazione dell’arco.
