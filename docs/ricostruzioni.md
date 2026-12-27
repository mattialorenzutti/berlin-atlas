# Berlin Atlas · Großer Platz e Runder Platz

Questa fase ricostruisce gli esterni di progetti di anni diversi. La voce 1942 dell’atlante riunisce più varianti. L’ambiente del 2026 simula il riuso civile dello stesso impianto.

## Großer Platz

La [Große Halle](hall-exterior.md) si vede attraverso il varco di 88 m fra i [piloni di Cancelleria e OKW](square-pylons.md). Il [palazzo occidentale](palace.md) ha un nuovo attico e una balaustra con bracieri. La cancellata si basa sulla descrizione in Sommer, § 4.2 e didascalia della fig. 78, e sulle due ricostruzioni fornite dall’utente. Le cinque campate, le quote dei pilastri e il motivo a rombi sono interpretazioni. Nel 1942 le ante centrali e quelle sui marciapiedi sono aperte, nel 2026 il cancello è assente. L’OKW su questa piazza è distinto dall’OKH di Wilhelm Kreis più a sud.

Le legature dei capitelli, le pieghe e le foglie del frontone di Wallot, i ferri del cancello, le bardature e le figure d’angolo del [palazzo](palace.md) interpretano il dettaglio a distanza pedonale. Anche l’accensione degli edifici è uno scenario illustrativo. Il [registro](plaza-materials.md) separa queste scelte dai riferimenti geometrici.

## Runder Platz

- A est, [Allianz](allianz.md). Il modello segue le figg. 69 e 70 di Hsiu-Ling Kuo.
- A ovest, Haus des Deutschen Fremdenverkehrs. Il prospetto e le due piante forniti con il progetto mostrano la fronte concava, l’ordine delle finestre, le arcate e la sala semicircolare. La tavola è tagliata sul lato destro. Le 21 aperture, la profondità di 5 m e il segno circolare sul tetto sono interpretazioni. Ho conservato le quattro corti del tracciato urbano. Le piante non sono state scalate per ricostruire gli interni.
- Al centro, fontana di Apollo. La foto del plastico © ullstein bild Dtl. / Getty Images, n. 542876803, guida la posizione dei getti. Le [figure 74–75 e la nota 1080 di Birgit Bressa](https://publikationen.uni-tuebingen.de/xmlui/handle/10900/46163?show=full) sono il riferimento raccolto per il gruppo del carro e le sei figure sul bordo. La vasca di 34 m di raggio, le due terne opposte, i quattro gruppi di getti statici e i materiali sono ipotesi. Il gruppo comprende ora un auriga, il carro, quattro cavalli con finimenti e sei figure sul bordo. Anatomia e gesti sono studi liberi. Manca l’aquila del gruppo centrale.

## OKH e Soldatenhalle

Le [figure 44 e 45 della tesi di Kuo](https://era.ed.ac.uk/server/api/core/bitstreams/b08a6726-36e1-4fd7-bc1e-511e1db54391/content#page=177) mostrano il prospetto e una sezione parziale della torre. La torre è a sud, l’obelisco a nord. Ho modellato i 15 piani intermedi e il coronamento fino a 128 m, omettendo la statua prevista di altri 24 m. Il prospetto suggerisce cinque assi frontali. La profondità di 40 m, i fianchi e l’obelisco sono stime. Nel lotto dell’atlante lo spazio tra le ali misura 149 × 352 m fino al piede della torre, a fronte di una corte di 160 × 400 m nella variante citata da Kuo. Gli uffici mantengono le corti e le facciate generiche dell’atlante.

Per la Soldatenhalle il riferimento è [Fröhlich, 2018](https://www.portal-militaergeschichte.de/node/1913). Il corpo principale misura 250 m lungo l’asse e 75 m in altezza. Le ali lunghe 75 m seguono il piazzale esistente, decentrato rispetto al corpo principale. Ho modellato la scala e 17 intervalli tra i pilastri binati con luce di 5 m. Numero degli intervalli, sezioni e quote dei gradini sono scelte del modello. Sulle ali ho collocato [due rilievi orizzontali di 18 × 6 m](army-command.md) con una scena di partenza interpretativa. Restano da ricostruire statue equestri, volta, sala e cripta.

## Verifica nell’app

Il menu dei luoghi contiene le viste di dettaglio. I parametri URL disponibili sono `?view=iron-gate`, `?view=south-entry`, `?view=palace`, `?view=tourism`, `?view=allianz`, `?view=apollo`, `?view=okh`, `?view=okh-tower` e `?view=soldatenhalle`. La modalità a piedi permette di percorrere i portici, la scalinata della Soldatenhalle e il varco centrale della piazza.

I due GLB di studio usano metri, Y verticale e lo stesso riferimento locale della Große Halle. Importarli insieme senza azzerare le posizioni conserva la distanza fra le piazze. Sono selezioni di volumi divise in oggetti, senza il tessuto urbano dell’atlante, le finestre generate a distanza, la vegetazione o l’illuminazione dinamica. Il GLB del Großer Platz include il coronamento opzionale della cupola.

## Materiali e viste di dettaglio

I giunti del calcare seguono corsi di 1 m con blocchi lunghi 2 m. La tessitura, la patina del bronzo e le dorature sono scelte visive. Le finiture cambiano tra il 1942 e il 2026. Le ali posteriori dei due edifici curvi del Runder Platz seguono il tracciato delle sette corti. Il ritmo delle finestre, le cornici e i davanzali sui lati secondari sono ricostruzioni per analogia.

Con il server locale attivo, aggiungere all’indirizzo una delle seguenti opzioni.

| Vista | Parametro |
| --- | --- |
| Portatore del globo | `?view=atlas` |
| Leone sopra il pilone OKW | `?view=lion` |
| Attico del palazzo | `?view=frieze` |
| Carro di Apollo | `?view=chariot` |
| Corte Allianz | `?view=allianz-court` |
| Ala della Soldatenhalle | `?view=wing` |
