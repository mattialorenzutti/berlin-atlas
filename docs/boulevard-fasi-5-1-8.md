# Triumphbogen e boulevard · fasi 5.1–8

[Confronto interattivo, 41 immagini](../raw/boulevard/fasi-5-1-8/Confronto.html) · [Inventario](boulevard-inventario.csv) · [Base di febbraio 1942](boulevard-1942.html) · [Variante Tamms](boulevard-piazze-studio.md)

## 5.1 · Arco

[Vista obliqua](http://localhost:5197/?view=archOblique&year=1942&sun=day) · [Portico nord](http://localhost:5197/?view=arch-north&year=1942) · [Sotto la volta](http://localhost:5197/?view=arch-vault&year=1942) · [Sculture](http://localhost:5197/?view=archCrown&year=2026&sun=late) · [Fronte sud](http://localhost:5197/?view=arch-south&year=2026&sun=night)

La lettura del plastico ravvicinato del 1939 integra lo studio delle fondazioni del 1941 e il foglio urbano del 1942. Le [fonti architettoniche](arco-architettura.md) descrivono nicchie, volta e trabeazione. Le [fonti figurative](arco-sculture.md) distinguono i rilievi documentati dalle figure inventate per lo studio. La composizione riunisce varianti di date diverse. Non è un esecutivo unitario.

| Elemento | Decisione |
| --- | --- |
| Involucro | Sagoma di riferimento 170 × 119 × 117 m. Il coronamento figurativo arriva a circa 129 m nella scena. |
| Passaggio | Luce 88 m, imposta 41 m e chiave 85 m restano stime. Cassettoni, nervature e specchiature interne hanno profondità geometrica. |
| Portici | Due file di colonne su ciascun fronte. Il passaggio centrale largo 26 m è una scelta di navigazione. |
| Fianchi e sculture | Nicchie incassate, modanature, bassorilievi con risvolti sulle spalle, gruppi equestri e figure sull’attico. Soggetti, pose e bronzo sono interpretativi. |
| Raccordo | Una fascia pavimentata continua sotto i portici unisce marciapiedi e piazzale sud. Prolungato il suolo laterale di W13 ed E16. La quota storica del riporto e la registrazione catastale dell’arco restano aperte. |

## 6 · Superfici

Sull’arco la pietra ha grana continua con rilievo e variazione di rugosità. I giunti sono modellati. Il bronzo del 2026 ha una patina più fredda. I [fronti del boulevard](boulevard-fronti.md) coprono i 34 lotti e 78 corti. Ai 27 ingressi generici si affiancano i sei studi sugli assi trasversali e il campione Rimpl. Le finestre generiche sono incassate con contrasto e maschere luminose. Non simulano interni completi o riflessi speculari della scena. Il confronto Tamms resta separato tramite variant=tamms.

## 7 · Epoche e illuminazione

174 punti luce condividono l’impianto, con lanterne in una versione e apparecchi lineari nell’altra. Nel 2026 si aggiungono 152 alberi e 152 sedute. Le posizioni sono scelte di progetto, senza attribuzione storica. La luce delle finestre dipende da campata, piano e ruolo del fronte. Sull’arco il contributo dei proiettori è precalcolato sui vertici, con due intensità e tonalità. Le luci a pavimento marcano il passaggio. Controllati i due lati del canale al tramonto. La geometria provvisoria del ponte rimane quella dello [studio di raccordo](boulevard-canale-studio.md).

## 8 · Collaudo

- [222 test superati](../raw/boulevard/fasi-5-1-8/final8t), [build riuscita](../raw/boulevard/fasi-5-1-8/final8b) con avviso sulle dimensioni dei pacchetti. Controllo delle differenze Git superato.
- [WebGPU](../raw/boulevard/fasi-5-1-8/n8g) su cinque viste diurne e notturne in entrambe le epoche. [WebGL](../raw/boulevard/fasi-5-1-8/n8gllog) sulle due piazze, all’arco e in strada. [Berlino senza progetto](../raw/boulevard/fasi-5-1-8/n8post/berlin.png). Verificati anche i tre ingressi in modalità pedonale.
- Campionati entrambi i marciapiedi, il raccordo al centro del portico e il passaggio a ±10 m dall’asse nelle due epoche. Le prove coprono anche A, B, C, la trasversale, il canale e il percorso fino alla stazione. Le collisioni automatiche verificano le geometrie di progetto.
- A 1300 × 820 in Chrome WebGPU, intervallo medio RAF nei brevi trascinamenti di prova [intermedi](../raw/boulevard/fasi-5-1-8/b8perf1) e [integrati](../raw/boulevard/fasi-5-1-8/n8finalperf) rispettivamente 17,08 e 17,08 ms a nord dell’arco, 16,66 e 16,67 sulle piazze, 16,67 e 16,67 all’apertura A. Nessun aumento oltre il 10% fra questi due passaggi. Il riferimento intermedio include già parte dei dettagli. La prima misurazione in movimento prima della fase 5.1 non è riuscita. Questi numeri non misurano il costo GPU isolato o il comportamento su dispositivi mobili.
