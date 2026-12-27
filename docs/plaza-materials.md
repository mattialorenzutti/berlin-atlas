# Großer Platz · inventario delle finiture

Inventario aggiornato per la [revisione della piazza](roadmap.md#großer-platz--revisione-completa-dei-materiali-e-della-luce). Si riferisce al codice in lavorazione del 25 dicembre 2026, dopo la prima verifica in WebGL e WebGPU su desktop. Entrambi gli anni in **Germania**, con **Materials** attivo, salvo indicazione diversa. Le finiture e il loro invecchiamento sono ipotesi illustrative.

**Verificata** indica che la procedura assegna il materiale alla geometria indicata. La verifica riguarda il codice e i file locali. Le prove visive desktop sono riassunte sotto. Resta da misurare la resa su telefono. **Mancante** indica la mancanza della specifica finitura prevista. I riferimenti visivi sono viste da ripetere, senza giudizi su immagini non esaminate.

## Come leggere le tabelle

- **Calcare** indica [limestone e stoneUV](../src/architectural-finishes.js). Nel gruppo della piazza la mappa procedurale da 512² pixel si ripete ogni 7,20 × 6,56 m, con conci di 1,80 × 0,82 m come nei pannelli delle facciate. La proiezione segue il piano dominante di ogni triangolo. [buildPrecincts](../src/germania.js) unisce i pezzi passati ad `add`, `box` e `drum`. Ne conseguono la stessa mappa e il medesimo rilievo anche su elementi scuriti tramite colore dei vertici. Nessuna soglia locale. Con Materials spento torna il plastico.
- **Bronzo** indica `bronzeMap` da 256² pixel, UV della singola geometria senza passo metrico comune, metallicità 0,48 e rugosità 0,42 per il gruppo Cast bronze nel 1942. Nel 2026 la tinta vira al verde, la metallicità scende a 0,32 e la rugosità sale a 0,58. I pannelli dipinti seguono un gruppo distinto senza questa mappa.
- **Campate** indica [addGermaniaFacades](../src/germania-facades.js). Le istanze hanno passo nominale 6 m, adattato alla lunghezza dell’ala. Entro 245 m dalla sfera del gruppo compare il dettaglio. Da 245 a 1.800 m la resa è **semplificata a distanza** con soli vetri per contenere la geometria. Nelle arcate della piazza e nelle ali meridionali e del giardino, il contorno delle aperture e la finitura dei vetri proseguono al cambio di dettaglio. Oltre questa distanza spariscono le campate, resta il volume. Solo gli affacci orientati verso la piazza a z = 405 m con centro entro ±360 m ricevono la variante `arcade`.
- **Rivestimento** indica [elevations](../src/elevations.js), con conci 1,80 × 0,82 m, rugosità 0,83 per pietra, da 0,17 a 0,24 per il vetro e da 0,38 a 0,59 per il bronzo tra 1942 e 2026. Le aggiunte del palazzo e del varco si attivano entro 320 m dal volume che le comprende. Le arcate seguono invece la soglia delle campate. Nel 2026 compaiono riparazioni, patina e protezioni. Controllare la continuità dei giunti sul calcare sottostante.
- Per ripetere le viste usare `?view=west-gallery&sun=day` e sostituire la vista e la luce con i valori di [main.js](../src/main.js), `late` e `night`. Cambiare anno conservando la camera. Partire dalla panoramica delle 20.29.21 citata nella roadmap, poi avvicinarsi a metà percorso e infine al livello del pedone.

## Nord · Große Halle

[Fonti e viste](hall-exterior.md) · [hallExterior](../src/hall-exterior.js) · [portico](../src/portico.js). Le finiture della Halle non hanno una soglia locale salvo il contributo del portico. Il rame passa dal bruno al verde, le pietre si scuriscono e le tende del 1942 lasciano posto agli accessori del 2026.

| Superficie | Finitura prevista ed effettiva | Stato e prova |
| --- | --- | --- |
| Fronte | Conci sulle pareti Ashlar walls con ripetizione 8 m. Cornici rettilinee con periodo 4 m, modanature curve con coordinate proprie. Rilievi e aquile in geometria, bronzo sulle aquile. | Verificata. In `eagle` e `capitals` controllare ombra e sporgenze. |
| Fianchi | Pietra, vetri laterali Glazing e infissi Metalwork distinti. Vetro procedurale, grana metallica su infissi e porte. | Verificata. Confrontare i riflessi dei due lati da `east-passage` e `west-gallery`. |
| Retro | Loggia sul bacino in lastre 1,50 × 0,75 m, con pareti, bronzi e vetri separati. | Verificata. In `basin-loggia` controllare il passaggio tra intradosso e parete. |
| Cortili | Il modello esterno non espone una corte della Halle. | Non applicabile. I vuoti delle gallerie sono trattati sotto. |
| Portico | 33 pedate da 0,36 m, alzata 5,5/33 m. Travertino e luce indiretta precalcolata su scala, fusti e plinti. In WebGL il contributo si attenua tra 300 e 650 m. | Corretto in WebGPU il passo a 9 m con fusti accoppiati a ±1,85 m, plinti da 6 a 8 m e campionamento dei fusti da 8 a 36 m. Confrontare piede, mezzeria e capitello in Great Hall portico. |
| Copertura | Rame procedurale 512 × 1.024 ripetuto in otto settori, 36 nervature geometriche con grana, rilievo e rugosità calcolati lungo l’arco, periodo 7 m. | Verificata. Da `dome`, `lantern` e `basin-front` distinguere riflesso radente, luce del tamburo e lanterna. |

## Nord · gallerie ovest ed est

[hallGallery](../src/hall-loggias.js) alimenta i gruppi West gallery ed East gallery. [pavingUV](../src/hall-exterior.js) proietta sui due lati lo stesso campo di 6 × 3 m con quattro corsi per direzione. I raccordi verso palazzo e Parlamento sono geometrie separate di [squareBuildings](../src/square.js).

| Superficie | Ovest · `west-gallery` | Est · `east-gallery` |
| --- | --- | --- |
| Fronte | Verificata. Lastre e scala laterale. | Verificata. Medesima proiezione, segno di x opposto. |
| Fianchi | Verificata. Il raccordo al palazzo riprende il modulo della galleria. | Verificata. Il raccordo al Parlamento usa lo stesso modulo anche sulla scala. |
| Retro | Verificata. Pareti confluite in Ashlar walls. | Verificata. Pareti nello stesso gruppo. |
| Cortili | Non applicabile. Galleria aperta. | Non applicabile. Galleria aperta. |
| Portici | Verificata. Suolo e intradosso lapideo proiettati in x e −z, bronzi separati. | Verificata. Stessa procedura. Confrontare dalla mezzeria in `colonnade`. |
| Coperture | Verificata. Lamiera aggraffata sulle campate, sul raccordo al palazzo e sul padiglione. | Verificata. Stessa lamiera sulle campate e sul padiglione orientale. |

Cinque file di sorgenti incassate nei rosoni illuminano i cassettoni e il pavimento delle due gallerie simmetriche. La loggia sul bacino riceve una luce distinta sulle colonne e sui gradini.

## Ovest · palazzo

[Fonti](palace.md) · [palace](../src/palace.js) · [ali e tetti](../src/court-roofs.js). Vista `palace`, poi Balcony detail e orbita fino al giardino.

| Superficie | Finitura prevista ed effettiva | Stato e prova |
| --- | --- | --- |
| Fronte | Basamento, fasce, 44 fusti inferiori e vetrata centrale con rivestimento. Ordini superiori prevalentemente in calcare. | Verificata la finitura. Resta il controllo in movimento dei giunti a 320 m. |
| Fianchi | Calcare continuo sui volumi e sui risvolti. | Verificata. Controllare l’orientamento dei conci sugli angoli. |
| Retro | Fronte del giardino con vetro e infissi separati dal fondo in pietra. | Verificata. Controllare il riflesso delle vetrate nella vista dal giardino. |
| Corti | Colonne in calcare con vetri e telai dedicati. | Verificata. Controllare l’ombra delle logge con la luce radente. |
| Portici | Fusti rivestiti, pannelli dipinti separati, metallo e vetro sul portale. | Verificata. Isolare la luce del portale da quella delle logge. |
| Tetti | Falde e aggraffature geometriche, passo massimo 2,30 m. | Verificata. Il gruppo addRoof ora separa le falde dal calcare. Controllare anche peristili e ali sul giardino. |

La procedura `courtRoofFinishes` serve palazzo, Cancelleria e OKW. La mappa segue l’asse maggiore di ciascuna ala e si ripete ogni 11 × 7 m in pianta. Metallicità e rugosità passano da 0,53 e 0,51 nel 1942 a 0,32 e 0,70 nel 2026. Resta da verificare la luce radente sui giunti.

## Sud · Cancelleria e OKW

[Ali](../src/court-roofs.js) · [portali](square-pylons.md) · [sculture](../src/square-pylons.js) · [cancello](../src/plaza-gate.js). Riferimenti Chancellery windows e `south-entry` in entrambi i sensi. L’OKW occupa il lato est del varco. La torre OKH nel Tiergarten è un altro edificio.

| Superficie | Cancelleria | OKW |
| --- | --- | --- |
| Fronte | Verificata. 274 m, 47 campate con rivestimento. | Verificata. 222 m, 37 campate con lo stesso criterio. |
| Fianchi | Verificata. Calcare, apertura vetrata arretrata, spalle e traversi in bronzo. | Verificata. Stesse finiture presso la nicchia orientale. |
| Retro | Verificata. Aperture arretrate verso il parco. | Verificata. Aperture arretrate sulle ali. |
| Corti | Verificata. Vetro distinto dai giunti lapidei e dagli infissi. | Verificata. Il ritmo delle aperture si interrompe agli innesti sfalsati delle ali orientali. |
| Portici | Verificata. Pilone ovest, rilievi in calcare, sculture in bronzo, vetrate nel varco. | Verificata. Pilone est con lo stesso trattamento. |
| Coperture | Verificata. Lamiera con rialzo 2,15 m e giunti geometrici. | Verificata. Lamiera con rialzo 1,50 m. |

Il cancello storico ora distingue il calcare dei pilastri dal ferro delle ante, con metallicità 0,64 e rugosità 0,38. Verificare di notte una sola campata per lato e la soglia con i lampioni, prima di aggiungere altre sorgenti.

## Est · nuovo Reichstag e ponte

[Fonti e limiti della ricostruzione](parliament.md) · [newReichstag](../src/parliament.js). La prima versione applicava il calcare anche a vetri e metalli. Ora ogni gruppo separa muratura, vetri, bronzo, piombo e legno. I vetri hanno rugosità 0,15. Nel 1942 bronzo e piombo hanno metallicità 0,65. Nel 2026 passano rispettivamente a 0,42 e 0,38. Le pieghe delle lamiere e i montanti del ponte sono geometrici. La selezione è fissa per finestra.

| Superficie | Stato e prova |
| --- | --- |
| Fronte | Verificata la separazione delle vetrate dalla pietra in `new-reichstag`. |
| Fianchi | Verificata. Conci sulle ali laterali. Controllare gli spigoli in `east-passage`. |
| Retro | Verificata. Nove ripetizioni complete lungo il cilindro di raggio 12 m, passo verticale di 8 m. |
| Corti e sala | La sala in sezione ha finiture distinte per legno, metalli e pietra. Resta da controllare a distanza ravvicinata. |
| Portico | Verificata. In `parliament-portico` controllare le 18 alzate da 0,18 m con pedata 0,32 m. |
| Coperture | Verificata la selezione della finitura in piombo. |
| Ponte | Vetri, telaio e solaio separati. Tre zone luminose sui vetri, verificate in `wallot-link` nelle due epoche. |

## Est · Reichstag storico

[landmarks](../src/landmarks.js) · [masonryUV](../src/reichstag-stone.js) · [WebGPU](../src/webgpu-reichstag.js). Viste `wallot-west`, `wallot` e `reich-pair`. I tre JPEG 1.024² in `public/materials/reichstag` forniscono colore, normali e proprietà della superficie. Richiesta una sola volta entro 240 m dall’origine dell’edificio, con aggiornamento disponibile e finiture attive. Le mappe rimangono assegnate allontanandosi. Prima del caricamento o in caso di errore resta l’arenaria procedurale. Visibilità del modello entro 12 km.

| Superficie | Stato e prova |
| --- | --- |
| Fronte | Verificata. Arenaria con periodo 3,675 m, cinque corsi da 0,735 m. Controllare il frontone prima e dopo il caricamento. |
| Fianchi | Verificata. La proiezione usa il segno della normale e avvolge le parti cilindriche. Verificare le torri. |
| Retro | Verificata. Stessa selezione per materiale del corpo principale. Controllare il contatto col ponte. |
| Corti | Verificata la tavolozza con un test sulla geometria unita. Pannelli di vetro, telai metallici e muratura restano separati. |
| Portico | Verificata. Le parti lapidee del corpo ricevono la proiezione comune. Controllare intradosso e sculture in controluce. |
| Coperture | Verificata. Il tetto mantiene il materiale procedurale. Nel 1942 compare la copertura storica, nel 2026 quella contemporanea con vetro Foster semitrasparente. Confrontare il bordo contro il cielo. |

### Illuminazione del Reichstag · fase 3.1

Il confronto comprende cinque viste notturne per anno, con controlli diurni e al tramonto sul prospetto ovest e sui due edifici insieme. La vista `reich-entry` mostra il nuovo Parlamento. Per il prospetto di Wallot usare `?view=wallot-west&year=1942&sun=night` oppure cambiare l’anno in 2026. La vista obliqua è `wallot`.

I fasci locali dipendono da posizione e orientamento della pietra. Il 1942 usa metà dell’intensità esterna del 2026. Le finestre condividono l’accensione con le rispettive lunette. Il riflettore centrale di Foster conserva una debole luce fredda. Il ponte usa tre zone sfumate sui vetri. Le prove hanno evidenziato in WebGL una sovrapposizione del fascio perimetrale sui muri del passaggio, poi esclusa e ricontrollata. Distribuzione delle luci e occupazione sono ipotesi visive, prive di valore documentario.

## Confronti desktop e decisioni sulle luci

38 inquadrature per serie su Chrome desktop a 1300 × 820 pixel. Serie di partenza WebGPU, risultato WebGPU e risultato WebGL. La panoramica, il portico della Halle, la galleria e le arcate della Cancelleria coprono entrambe le epoche nelle tre luci. Gli altri campioni includono il ponte, il bacino, le corti e i dettagli scultorei. Le catture verificano singole posizioni. La prova continua in movimento e le misure di prestazioni restano nella fase 4.

- I materiali di giorno restano attivi. Nessun secondo insieme di texture notturne. I vetri usano maschere per piano e gruppi di 15 m. L’emissione degli interni è nulla di giorno, al 39% al tramonto e piena di notte. Il coefficiente del 1942 è 0,68. Le luci locali distinguono i portali dalla superficie continua delle ali. Nessun lampione aggiunto in mezzo alla piazza.
- Il test sulla Cancelleria e sull’OKW segue 47 e 37 campate. A distanza si conservano le coordinate di tutte le aperture. Il corpo retrostante fornisce la pietra mentre telai e maniglie escono dal modello semplificato. Nel Reichstag storico la lamiera grigia dei tetti esclude ora l’arenaria.
- I test coprono il ritorno dal 2026 al 1942, la chiusura dei giunti della rotonda e l’innesto del ponte. Patina, usura, sculture e scenari luminosi restano interpretazioni. Vedi [ricostruzioni](ricostruzioni.md).
- Da misurare su telefono il carico delle texture, il tempo di fotogramma e il caricamento. Da seguire in movimento le soglie del palazzo e l’effetto combinato delle ombre del portico e dell’occlusione ambientale.

## Riscontro della prima passata

In Chrome desktop sono state ispezionate la panoramica nelle due epoche, le falde al tramonto, la Cancelleria di notte, il portico, il nuovo Reichstag e i riflessi dal bordo della vasca. La prova su entrambi i motori ha evidenziato differenze di esposizione. Le aperture illuminate usano una maschera di materiale, senza duplicare le texture diurne. La prova ha portato a ritagliare il selciato sotto i quattro bacini e a escludere il piano di fondo dalla riflessione WebGL.

Per ripetere il confronto usare `?view=plaza-1942` e `?view=plaza-2026`. Per le viste di dettaglio usare `?view=palace-roofs&sun=late`, `?view=chancellery&year=2026&sun=night`, `?view=hall-portico&sun=late` e `?view=new-reichstag&year=2026&sun=night`.

## Facciate secondarie e gallerie

La seconda passata estende il rivestimento lapideo alle facciate laterali e di corte della Cancelleria, dell’OKW e delle ali del palazzo. Le aperture di corte tengono conto degli innesti fra ali. Vetro e bronzo hanno finiture separate.

Le gallerie simmetriche e i raccordi riprendono la stessa scala dei giunti. Gli intradossi, le cornici e le coperture metalliche si leggono nelle viste `?view=west-gallery` e `?view=east-gallery&year=2026&sun=night`. I particolari delle superfici sono interpretativi. Restano da confrontare le esposizioni notturne sui dispositivi mobili.
