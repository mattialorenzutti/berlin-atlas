# Fase 11 · Dal Runder Platz all’arco

Le due viste mantengono gli isolati del [tracciato del 1942](boulevard-1942.html). I coronamenti, i materiali e i particolari delle facciate completano per analogia i dati degli [studi di riferimento](prachtallee-10.md). La scena 1942 rappresenta un piano non realizzato. Il 2026 è un’ipotesi urbanistica.

## Palazzi

A ovest i tredici edifici ricevono coronamenti con proporzioni proprie, cornici sulle corti e profili di copertura. A est E02, E06 ed E09 hanno lucernari orientati lungo le falde, E11 pannelli metallici ed E14 un coronamento tripartito. La pensilina di ET4 è leggera e vetrata, quella di ET5 è profonda e in pietra. Per i portali generici si distinguono architravi, archivolti e ingressi a sbalzo. I dettagli più minuti sono caricati nelle viste vicine.

## Sezione proposta per il 2026

La parte rettilinea larga 120 m è simmetrica. Ogni metà misura 60 m dall’asse. Le fasce cambiano in prossimità del ponte, degli incroci, della rotatoria e dell’arco.

| Distanza dall’asse | Uso |
| --- | --- |
| 0–9 m | Metà della passeggiata centrale di 18 m |
| 9–20 m | Prato basso e bordo di separazione |
| 20–23,5 m | Corsia per auto |
| 23,5–27 m | Corsia riservata agli autobus, in rosso |
| 27–29,5 m | Banchina di fermata e fascia di separazione |
| 29,5–32,5 m | Ciclabile a senso unico, in verde |
| 32,5–39 m | Percorso pedonale laterale |
| 39–58 m | Un filare per lato sul prato |
| 58–60 m | Raccordo al marciapiede esistente |

Auto e autobus occupano in totale 14 m dei 120 m. Le interruzioni dei giardini seguono le vie trasversali. Le dodici fermate si dispongono a coppie, cinque lungo il viale e una al Südbahnhof. L’accesso a piedi alle banchine attraversa la ciclabile sulle strisce. La ciclabile rimane in superficie e torna verso il Runder Platz sopra le rampe coperte. I filari al centro sono stati eliminati per liberare la visuale verso l’arco. Anche i marciapiedi esterni usano gli alberi del parco.

## Sottopasso del 2026

Auto e autobus attraversano due gallerie a senso unico affiancate. Gli imbocchi distano 270 m dal centro dell’arco. Il piano stradale scende di 8 m su ciascuna rampa di 140 m, con raccordi orizzontali alle estremità. Il percorso riemerge sul piazzale sud, raggiunge le banchine della stazione e inverte la marcia prima dell’ingresso. Il pedone resta in superficie. Il modello mostra il passaggio dei mezzi dall’esterno e non prevede una visita interna alle gallerie.

Le quote descrivono una proposta visiva. Mancano verifiche delle fondazioni, del terreno e della fattibilità ingegneristica. La scena 1942 conserva la sistemazione precedente.

## 11J · Mobilità e vita urbana nel 2026

Quattro incroci regolano auto, autobus, biciclette e pedoni con cicli di 60 secondi sfalsati lungo il viale. I mezzi rallentano, si accodano e liberano le strisce prima del verde pedonale. In quattro punti un’auto in testa alla coda può svoltare a destra mentre autobus e biciclette attendono. Le svolte seguono le vie laterali tracciate nel modello.

Le sei coppie di fermate hanno palina, orario, panchina e pensilina. Durante i sei secondi di sosta si aprono le porte, si estendono le pedane e i passeggeri salgono davanti e scendono al centro. Prima dell’arco le biciclette danno precedenza ai pedoni tra il marciapiede e le isole di fermata. Nella modalità a piedi si può partire dalla fermata o dall’attraversamento.

| Vista locale | Cosa osservare |
| --- | --- |
| [Attraversamento](http://localhost:5197/?view=avenue-cross&year=2026) | Semafori dei tre gruppi e pedoni sulle strisce |
| [Svolta](http://localhost:5197/?view=avenue-right&year=2026) | Auto che attraversa corsia bus e ciclabile |
| [Ciclabile](http://localhost:5197/?view=avenue-bike&year=2026) | Accesso alla banchina |
| [Fermata](http://localhost:5197/?view=avenue-board&year=2026) | Scambio dei passeggeri e soglia retrattile |

## Limiti e verifiche

Lo scenario usa 76 auto, 10 autobus e 48 biciclette su percorsi prestabiliti. Le auto che escono vengono riutilizzate nel tunnel. Le biciclette tornano indietro prima dell’arco. I flussi sono illustrativi, senza stime della domanda o itinerari nella rete dei quartieri. L’animazione si attiva vicino alla camera e rispetta la preferenza di movimento ridotto. Le viste dirette aprono istanti rappresentativi anche da ferme.

Il test in `tests/avenue-flow.test.js` campiona dieci minuti ogni decimo di secondo, controllando distanze, strisce, svolte, accessi e servizio delle dodici banchine. I test dedicati a segnali, svolte e passeggeri verificano le singole manovre. Le viste `avenue-park`, `avenue-stop`, `avenue-turn`, `avenue-portal`, `avenue-exit` e `station-loop` restano disponibili per confrontare le due epoche.
