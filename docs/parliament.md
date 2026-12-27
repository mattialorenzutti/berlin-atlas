# Reichstag · verifica della collocazione

## Discrepanza prima del riallineamento

La registrazione precedente ha usato (289, 202) come riferimento dell’asse. Nella [carta del Senato di Berlino, pagina 1](https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1) quel punto cade presso il limite meridionale del corpo centrale. La cupola non è tracciata separatamente. Nella finestra di [registrazione](alignment.md) stimo il centro della massa nord a (290, 138), fra i limiti approssimativi 71 e 204. Con 3,09 m per pixel la differenza di 64 pixel vale circa 200 m. È un ordine di grandezza.

| Vista | Halle (px) | Wallot (px) | Δ verticale / Δ orizzontale |
|---|---|---|---|
| Carta fornita 256 × 600 | 127, 152.5 | 150.5, 192 | 1,68 |
| Sovrapposizione 1942 | 290, 138 | 375, 290 | 1,79 |
| Atlante precedente hall-plan 1440 × 840 | 682, 356 | 953, 614 | 0,95 |

Nella prima carta identifico Wallot nella sagoma grigia sul bordo est della piazza, a ovest della strada. La scala ridotta rende incerta la lettura. Il confronto normalizza la distanza orizzontale senza correggere piccole rotazioni. La collocazione precedente comprimeva il lato orientale. Il riallineamento mantiene fermi Wallot e gli altri capisaldi urbani, distingue la piazza dal piazzale del portico e ricalcola i raccordi. Rimangono entrambe le gallerie simmetriche.

## Ricostruzione locale

La [tavola 8 di Thorsten Bürklin, FH Münster](https://www-backend.fh-muenster.de/msa/downloads-msa/downloads-msa-buerklin/vorlesungen-ws25-26/10_NationalsozialismusWS25.pdf#page=8) riproduce il prospetto e il piano principale del 1940 di Speer e Brinkmann, da Reichhardt e Schäche, *Von Berlin nach Germania*, 2008, p. 115. Ho interpretato il fronte lungo come occidentale con aula a nord, sala colonnata e rotonda verso sud. La scansione guida le proporzioni, il portale tripartito e la distribuzione. L’involucro di 206 × 66 m è una stima dell’atlante. Le 13 campate per lato, i prospetti secondari, le coperture, gli arredi e i materiali sono interpretativi. La sezione mostra un solo livello.

[Marie Sommer, §§ 4.5 e 4.5.2, note 245 e 259](https://fileserver-az.core.ac.uk/download/pdf/11590600.pdf#page=77) colloca il nuovo parlamento a nord di Wallot. La menzione delle gallerie fra Halle e vecchio Reichstag non documenta un ponte vetrato tra i due parlamenti.

Nella prima versione il nodo separato “Conjectural link to Wallot” proponeva cinque campate sopra il passaggio pedonale. Misurava 21,18 m in asse fra z 174 e 195,18. L’intradosso è a quota 6,69 m. Il contatto esterno con il padiglione nord ruotato è verificato al centro e a ±4 m. La facciata esistente resta integra, senza accesso interno. Il ponte non costituisce un vincolo per il riallineamento.

Viste disponibili con `?view=new-reichstag`, `?view=chamber`, `?view=reich-entry`, `?view=reich-pair` e `?view=wallot-link`.

## Controllo incrociato sull’asse nord–sud

Ho confrontato la [scansione della Library of Congress, G6299.B3G45 1942 .S6](https://www.loc.gov/item/77695463/) con la carta del Senato. Il [servizio IIIF](https://tile.loc.gov/image-services/iiif/service:gmd:gmd6:g6299:g6299b:ct012122/info.json) espone 18.319 × 14.024 pixel. Ponendo l’origine a (9728, 5120) nella scansione, la Halle è circa (478, 197) e Wallot (545, 315). Il rapporto è 118/67 ≈ 1,76. La sovrapposizione del Senato potrebbe derivare dalla stessa pianificazione. La riproduzione citata in [Sommer, fig. 38](https://fileserver-az.core.ac.uk/download/pdf/11590600.pdf#page=125) e il [dettaglio, fig. 116](https://fileserver-az.core.ac.uk/download/pdf/11590600.pdf#page=149) sono un solo documento secondo le didascalie, senza verifica metrica.

Per un secondo controllo, indipendente dall’identificazione di Wallot, ho diviso la distanza longitudinale dalla Halle all’incrocio est–ovest per quella dalla Halle al Runder Platz.

| Fonte | Ordinate approssimative Halle / incrocio / Runder Platz | Rapporto |
|---|---|---|
| [Piano del 1939](https://www.berlin.de/sen/stadtentwicklung/_assets/planung/flaechennutzungsplanung/berichte-plaene/speer_plan_1939.pdf?ts=1705017669), ritaglio PDF (310,234,360,301) a 8 px/pt | 164 / 254 / 380 px | 0,42 |
| Library of Congress 1942, origine precedente | 197 / 385 / 624 px | 0,44 |
| Atlante precedente, distanze lungo l’asse | 0 / 568 / 1530 m | 0,37 |

La lettura del 1939 è indicativa, specialmente al Runder Platz. Le due epoche potrebbero presentare varianti. I confronti suggeriscono di aumentare il tratto a nord dell’incrocio. Non stabiliscono una traslazione esatta né un aumento equivalente della profondità della piazza. Il [dettaglio del quartiere diplomatico e del Runder Platz, figg. 22–24](https://www.berlin.de/sen/kultur/_assets/foerderung/kunst-im-stadtraum-am-bau/auslobung_t4.pdf#page=42) è utile per il successivo controllo locale.

## Esito del riallineamento del 1942

Ho spostato il centro della Große Halle di 200 m lungo il viale verso nord, da (−1445, −235) a (−1435,86, −434,79). Lo stesso vettore sposta il bacino, i moli, gli isolati sulle rive e la stazione nord. È una scelta di ricostruzione che conserva i rapporti interni del complesso. Restano fissi gli imbocchi del tratto coperto della Sprea, Wallot (−1181, 40), il parlamento del 1940, il palazzo, la Cancelleria e l’OKW. In quella fase il ponte ipotetico fra i parlamenti manteneva la stessa luce. Il piazzale aggiuntivo precede la piazza originaria.

Nel riferimento della carta del Senato il rapporto verticale/orizzontale fra i centri vale 1,786 nel modello e circa 1,79 sulla carta. Lungo il viale la frazione fino all’incrocio è 768,78 / 1730 ≈ 44,4%. Questi controlli misurano l’accordo con i riferimenti scelti per la registrazione.

La figura 5 del confronto alternativo resta discordante. Fissando Reichstag e Runder Platz, la Halle presenta uno scarto di circa 139 m. Fissando Halle e Runder Platz, lo scarto sul Reichstag è di circa 113 m. La registrazione del 1942 privilegia le due carte descritte sopra. La misura di 200 m non è una quota progettuale. Per riprodurre la verifica interattiva eseguire `node scripts/check_square.mjs > confronto.html` con PyMuPDF e il PDF del Senato in `raw/schwarzplan.pdf`.

## Revisione dei raccordi e delle rive

La variazione di larghezza sul bordo est della [carta del Senato](https://www.berlin.de/sen/stadt/_assets/stadtdaten/stadtwissen/digitale-innenstadt/schwarzplaene/schwarzplaene_1940-2022.pdf#page=1) è leggibile presso (351,245)–(364,245) nella finestra di registrazione. In coordinate del viale cade attorno a z 125–126. Il margine orientale passa da circa x 312 a x 319 e il limite sud è vicino a z 184. Sono limiti urbanistici. La tavola di Speer e Brinkmann del 1940 fornisce la distribuzione del piano principale, senza una misura univoca dei collegamenti.

Ho mantenuto i 66 × 206 m del modello e spostato il centro da (289, 71) a (283,5, 80). L’involucro occupa x 250,5–316,5 e z −23–183. La rotonda si trova a z 123 e determina la svolta dei colonnati, prima a 152. Le gallerie della Halle e la posizione di Wallot rimangono invariate. Ho adattato le campate davanti alla rotonda per inserire un vestibolo con sedici gradini. Questa modifica al prospetto è interpretativa. Il percorso pedonale termina alla soglia. La luce del ponte ipotetico in tre campate è di circa 12,18 m. La verifica geometrica esterna non documenta un passaggio interno.

I giardini, i percorsi e i filari sulle rive sono ipotesi paesaggistiche. Le banchine si raccordano al corso attuale usando i vertici del livello idrografico di OpenStreetMap. Le maschere di sostituzione agiscono sulla città e sugli alberi contemporanei nel solo scenario di progetto.

Viste di controllo disponibili con `?view=parliament-plan`, `?view=parliament-portico`, `?view=wallot-link`, `?view=west-bank` e `?view=garden-bank`.
