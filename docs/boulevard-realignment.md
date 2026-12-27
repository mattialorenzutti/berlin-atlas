# Runder Platz – arco · il tracciato di febbraio 1942

[Confronta la carta e il modello](boulevard-1942.html) · [Variante del 1938](../raw/boulevard/analisi/Confronto.html) · [26 immagini del Messbildarchiv](../raw/boulevard/palazzi-3/pubblici/Galleria.html)

Nelle due viste di progetto dell’atlante, 1942 e 2026, i nuovi isolati condividono lo stesso impianto. La sovrapposizione arancione mostra i 34 corpi ridisegnati e i 78 cortili. Spegnere «Isolati 3D» per leggere il tratto originale. I riferimenti A–C indicano aperture, le destinazioni proposte restano ipotetiche.

## Come leggere gli scarti

La [carta GBI di febbraio, Fotobestand W. Schäche](https://immermodern.de/strassen-von-heute/westachse) è stata letta sul JPEG di 1200 × 3141 pixel, con nord in alto. Il ricalco manuale parte da (290, 1400). Sulla carta intera i centri assunti sono (600, 1474) e (600, 2400). Le progressive del modello restano 1530 e 4159,34 m. Il rapporto uniforme è quindi circa 2,839 m per pixel. È un adattamento a due punti. La posizione assoluta dell’arco e la deformazione del foglio richiedono verifiche indipendenti.

| Settore | Scelta nel modello | Verifica successiva |
| --- | --- | --- |
| Runder Platz e canale | Conservati gli edifici dettagliati, l’imbocco obliquo e la strada lungo il canale. E01 arretra per liberare il raccordo. | Sezione del ponte e dislivelli sulla Potsdamer Straße. |
| W01–W13 ed E01–E16 | I fronti sul viale si fermano ad almeno 93,7 m dall’asse, oltre la carreggiata di 120 m e i due marciapiedi di 32 m. Questo spiega gli scarti visibili soprattutto sul margine interno degli isolati. | Confrontare le sezioni stradali con la carta prima di cambiare la larghezza del viale. |
| A, B, C ed ET1–ET5 | Aperture a est alle progressive 2555, 2785 e 3058 m circa. Il volume poligonale al centro non implica una cupola. | Verificare la corrispondenza con i teatri e i ministeri nel programma del 1941. |
| Achteckplatz e Rechteckplatz | Centro ovest a x −298 e z 3827 m circa. La trasversale raggiunge il piazzale rettangolare a est. Angoli semplificati per lasciare liberi i percorsi. | Verificare il fronte nord presso E11 con le tavole di Tamms. Confrontare i fronti ovest con il plastico Rimpl. |
| Arco | Conservati centro e volume. Ridotti i lotti che risalivano oltre il piazzale della stazione. | Registrare il disegno delle fondazioni del 1941. Restano schematici i 21 lotti verso la stazione. |

Altezze, cornicioni, finestre, disegni di pavimentazione e quote del suolo sono interpretazioni. Il fondo neutro copre i frammenti di città fra gli isolati. I percorsi trasversali sono aperti a livello del suolo. Il ricalco semplifica i risalti minori.

## Documenti per il dettaglio

- [Palazzi pubblici](boulevard-prospetti-pubblici.md). Confrontare la [pianta di giugno](https://ns.gis-bldam-brandenburg.de/fotodb/view?docId=fto01030787.xml) con il [prospetto sud di luglio](https://ns.gis-bldam-brandenburg.de/fotodb/view?docId=fto01030796.xml). Trattare le torri di Tamms come variante successiva. Resta da confermare il dicastero.
- [Palazzi privati](boulevard-prospetti-privati.md). Per AEG e Allianz sono leggibili impianto e fronti. Per Agfa manca la pianta di lotto, per il Grand Hotel manca un prospetto quotato.

Dopo modifiche a [impronte](../src/boulevard-plan.js) e [spazi aperti](../src/boulevard-paving.js), eseguire `node scripts/boulevard-study.mjs` per aggiornare la sovrapposizione delle impronte e il confronto con il 1938. I JPEG di ricerca restano nella cartella locale raw. I [test](../tests/boulevard-plan.test.js) verificano riferimenti, corti, percorribilità e rimozione delle interferenze lungo i passaggi.
