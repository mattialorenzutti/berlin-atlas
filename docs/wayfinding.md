# Segnaletica pedonale del Großer Platz, scenario 2026

La libreria in `src/berlin-signs.js` usa le coordinate locali della piazza in metri. Le due stele sono all’ingresso sud e verso il Reichstag. Ogni mappa è centrata sulla sua posizione, con il nord del modello in alto.

- La [scheda di Grün Berlin](https://gruen-berlin.de/fileadmin/user_upload/Downloads/touristisches-informationssystem/190211_factsheet_infostelen_-_final.pdf) fornisce le dimensioni della stele analogica larga (242 × 81 × 16 cm), il supporto in alluminio e l’impostazione bifacciale bilingue.
- Le [mappe di quartiere](https://gruen-berlin.de/projekte/infrastruktur/touristisches-informationssystem-berlin/planung-entwicklung) ispirano i due raggi di 500 e 1.000 m. Gli schemi mostrano solo una selezione delle geometrie del modello.
- Le [indicazioni pedonali di Berlino](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/verkehrsplanung/fussverkehr/fussverkehrsprojekte/informationsstelen/) guidano la scelta delle scritte bianche sul blu zaffiro. Ogni freccia segue il primo tratto di un percorso disegnato a mano. La distanza somma i segmenti fino alla meta e viene arrotondata a 10 m.

Grafica e collocazione sono interpretative. L’orso è ridisegnato, il carattere è Arial o il sans-serif disponibile e il blu è una stima visiva. I dispositivi audio e le informazioni di servizio laterali non sono riprodotti. Le nove domande della mostra all’aperto sono contenuti originali di Berlin Atlas e hanno una grafica autonoma.

## Targhe e cestini

Le tre targhe riportano il nome della piazza su entrambi i lati. Le [prescrizioni di Berlino, § 5](https://www.berlin.de/kunst-und-kultur-mitte/geschichte/amtsblatt_av_gur5.pdf#page=5) indicano pali da almeno 76 mm e bordo inferiore del telaio ad almeno 2,20 m da terra. Il modello usa 76 mm e 2,35 m. Il telaio e le lettere tracciate a mano riprendono gli [allegati 2 e 3](https://www.berlin.de/kunst-und-kultur-mitte/geschichte/berliner_strassengesetz_und_av_benennung_text.pdf#page=28). Il campo dei civici è omesso perché il progetto non prevede una numerazione verificabile.

I dieci cestini riprendono il modello arancione su palo della [galleria BSR](https://www.bsr.de/papierkoerbe). Diametro di 39 cm, altezza del contenitore di circa 66 cm e tinta sono stime visive. Le tre scritte sono tratte dalla galleria. Marchio e posacenere sono semplificati. Le posizioni degli arredi sono ipotetiche.

## Colonne luminose pedonali

Il riferimento è il [Bebelplatz del 2025, Selux e Kardorff](https://www.selux.com/dnk/en/cases/bebelplatz). La [descrizione del Senato di Berlino](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-beleuchtung/bebelplatz/) spiega come la luce riflessa dalle facciate preservi la vista del monumento e come i moduli superiori cambino funzione durante la notte.

Per il Großer Platz manteniamo i lampioni monumentali e lasciamo libero l’asse della Halle. Le 18 colonne lungo la passeggiata trasversale e le 8 sui fianchi sono una proposta per il 2026. Il [diametro di 180 mm](https://www2.selux.com/content/3-company/3-press/20160311-lif-a-light-stele-for-modern-urbanity/selux_l-b_2016_lif_de.pdf) e la [testa da 588 mm](https://reluxnet.relux.com/en/search/datasheet/selux/slx___lif/slx___sx_2001_21126-9/---/0001/13-2501-32-1-_-_-3000kcri80-_.pdf) derivano dalla famiglia Lif. Altezza di circa 6 m, finiture e distanze sono scelte di progetto. Nella vista del tardo pomeriggio le ottiche si accendono insieme e una sfumatura calda simula il riflesso sulla passeggiata. La scena non simula la fotometria né il programma notturno del Bebelplatz.

## Vista notturna del 2026

La voce *Hall at night · 2026* seleziona lo scenario e l’illuminazione. *Night* cambia la luce senza cambiare inquadratura o anno. Fuori dallo scenario civico restano il cielo notturno e l’illuminazione dei due monumenti esistenti.

- La [fascia serale del Bebelplatz](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-beleuchtung/bebelplatz/) dalle 23 all’una combina facciate attenuate e moduli superiori dimmerati. Nella piazza immaginata restano accese anche le lanterne perimetrali.
- La [cupola del Reichstag](https://www.bundestag.de/besuche/architektur/reichstag/kuppel) suggerisce una distinzione fra vetri luminosi e struttura metallica. Nella Halle il rame rimane opaco, con luce radente più intensa alla base e vetri illuminati nel tamburo e nella lanterna.
- La [luce della Porta di Brandeburgo](https://www.bim-berlin.de/presse/details/neues-licht-fuer-das-brandenburger-tor-1) è il riferimento per la lettura del colonnato. Il modello distingue basi, fusti e trabeazione.

Le intensità, le temperature cromatiche percepite e la presenza del mercato serale sono ipotesi di progetto. Il motore combina cielo, occlusione ambientale, superfici emissive e distribuzioni di luce calcolate in coordinate locali. Le distribuzioni sono approssimate e non derivano da dati fotometrici misurati.

### Percorso notturno e ombre locali

*Night walk · 2026* porta sulla passeggiata davanti al fronte occidentale. Le finestre usano la posizione della campata e il piano per mantenere accensione e tonalità stabili anche quando varia il livello di dettaglio. La luce radente del palazzo segue il ritmo delle colonne binate.

All’ingresso nella prima scena notturna del 2026, `src/lamp-shadows.js` proietta le geometrie statiche degli arredi, delle figure, dei cartelli e delle bancarelle sul piano locale del selciato. Il calcolo avviene separatamente per le 26 colonne Lif, le 15 lanterne storiche e le 14 luci ipotizzate sotto le coperture del mercato. Un punto in ombra rispetto a una sorgente può ricevere luce dalle altre.

Il risultato è una sola texture monocanale riutilizzata durante la navigazione. La risoluzione è di 4 campioni per metro su schermi compatti e 6 sugli altri. Le ombre locali riguardano la pavimentazione e gli oggetti fissi. Non seguono il movimento delle chiome né simulano l’ombra di ogni singolo proiettore sulle facciate. Se si rendono mobili le sorgenti o gli arredi, occorrerà aggiornare anche la mappa.
