# Berlin Atlas · Prossimo ciclo

Proposta del 27 dicembre 2026, successiva alla [versione pubblicata 3433e0f](https://github.com/mattialorenzutti/berlin-atlas/commit/3433e0ff0aec8e3446cf5d9edb1151b2da684e9d). Le viste collegate aprono il sito pubblico e potranno cambiare con le pubblicazioni successive. Il primo intervento è stato realizzato in locale. Il [piano delle due ore](piano-due-ore.md) ha prodotto un [secondo confronto sul Tiergarten e sulla Sprea](vegetazione-e-fluidita.md).

**Obiettivo del tratto pilota** — Dalla mappa si riconosce il percorso fra il varco sud della piazza e il Tiergarten. Scendendo a terra si ritrovano lo stesso marciapiede, le stesse alberature e gli stessi attraversamenti. La camera può percorrerlo in entrambi i sensi e nelle due epoche.

Conservare Berlino intera come riferimento. Concentrare il dettaglio prima su un tratto continuo, poi sui primi isolati adiacenti, seguendo il [piano di integrazione](superpowers/plans/2026-12-26-germania-context.md). Le immagini della versione pubblicata guidano le priorità visive. Per dimostrare un problema di movimento o collisione serve una prova in movimento.

## 01 · Dal varco sud al Tiergarten

**Prima consegna · impegno medio** — [Incrocio dall’alto](https://mattialorenzutti.github.io/berlin-atlas/?view=junction&year=2026&sun=late) · [A piedi nel 1942](https://mattialorenzutti.github.io/berlin-atlas/?view=tiergarten-walk&year=1942&sun=late) · [Stessa vista nel 2026](https://mattialorenzutti.github.io/berlin-atlas/?view=tiergarten-walk&year=2026&sun=late)

**Intervento locale** — Il [tracciato](south-approach.md) copre **421 m** sul lato est, lungo X 40 tra Z 477 e Z 898. La fascia centrale di lastre misura 6 m di larghezza. Le fasce laterali in cubetti di pietra seguono i due angoli dell’incrocio. Le due epoche condividono i raccordi del varco, il passaggio in asse e gli imbocchi verso il parco. Le cinque fasce tattili e le strisce appartengono al 2026.

- [x] Controllare il tratto nei due sensi con il contesto urbano caricato. Nessun ostacolo in 3.370 campioni per epoca lungo il tratto rettilineo, sia prima sia dopo. Provate anche le uscite verso il parco a Z 772 e 898.
- [x] Correggere il cordolo diagonale sotto il varco e raccordare il suolo. In entrambe le epoche la variazione massima di quota fra campioni distanti 25 cm passa da 7 a 1,2 cm. Sulla deviazione fino alle strisce del 2026 a X 54 scende da 7 a 0,75 cm. Nel 1942 quel punto conserva il bordo continuo. Il raccordo senza strisce si trova a X 40.
- [x] Verificare ogni metro e i raccordi con raggi verticali e prova di camminata nei due sensi. Lo scarto ammesso di 1 mm riguarda la superficie del modello su cui poggia la camera. Il rilievo visivo delle fasce tattili rimane escluso.
- [x] Confrontare otto viste abbinate di giorno, al tramonto e di notte, compresa la pianta. La pavimentazione riusa le texture e le normali delle lastre esistenti. Le ombre di contatto ai piedi dei pali sono incorporate nei colori dei vertici.
- [ ] Prima di estendere i dettagli verso Potsdamer Platz, ripetere la prova su telefono fisico anche dopo dieci minuti. Il lato ovest resta il riferimento visivo.

File — `src/tiergarten-plan.js`, `src/tiergarten-paving.js`, `src/road-edges.js`, `src/south-approach.js`. Verifiche in `tests/tiergarten-route.test.js`, `tests/park-links.test.js` e `tests/scenario.test.js`.

### Prove del Tiergarten · 27 dicembre 2026

Confronto rispetto a `3433e0f` su Apple M4 Pro, macOS 27.0 e Chrome 159 con WebGPU. Tre prove per movimento e versione con regolazione automatica della risoluzione. Prima le 12 prove di riferimento, poi le 12 della variante. Ogni misura dura 10 secondi dopo 2 secondi di movimento iniziale. Le colonne riportano le medie delle tre prove, usando per la GPU la mediana dei campioni filtrati di ciascuna prova.

| Movimento | FPS prima → dopo | p95 in ms prima → dopo | GPU in ms prima → dopo | Intervalli oltre 20 ms |
| --- | ---: | ---: | ---: | ---: |
| A piedi 2026, tramonto | 59,60 → 59,64 | 16,70 → 16,80 | 11,31 → 11,33 | 1 → 5 |
| Mappa 2026, tramonto | 60,00 → 60,00 | 16,77 → 16,73 | 7,17 → 7,83 | 0 → 0 |
| A piedi 1942, giorno | 60,00 → 59,97 | 16,77 → 16,77 | 10,18 → 11,23 | 0 → 1 |
| Mappa 1942, giorno | 60,00 → 59,84 | 16,77 → 16,80 | 8,70 → 8,47 | 0 → 3 |

- **A piedi** — 3360 × 2100 pixel, direzione nord con lieve rotazione. Partenza a X 40, Z 712, 3,2 m/s. Dopo il riscaldamento si misurano 32 m.
- **Mappa** — 3360 × 1816 pixel, orbita di raggio 105 m a quota 86 m attorno a X 38, Z 565. Angolo in radianti `0.65 + 0.54 * sin(2πt/12.5)`, con il tempo in secondi.
- **Fluidità** — Scala 100% e p99 di 16,8 ms in ogni prova. L’intervallo peggiore scende da circa 217 a 83 ms, ma aumentano i fotogrammi lenti. A piedi nel 1942 i tre tempi GPU dopo l’intervento sono 10,25, 10,11 e 13,34 ms. Una singola misura pesa molto sulla media. Le prove a blocchi non permettono di attribuire la differenza al solo costo della geometria.

**Corsa completa** — In una prova aggiuntiva per versione a 8 m/s verso nord nel 2026 al tramonto, i 421 m richiedono 52,6 s. La media sale da 59,76 a 59,85 FPS, il p95 scende da 16,8 a 16,7 ms e gli intervalli oltre 20 ms passano da 10 a 7. La scala media passa dal 96,3% al 98,7% e il minimo dal 75% all’82,5%. Sono due osservazioni singole, separate dalle 24 misure brevi.

## 02 · La riva della Sprea

**Seconda consegna · impegno contenuto** — [Ponte e filare](https://mattialorenzutti.github.io/berlin-atlas/?view=spree-water&sun=day) · [Rive dall’alto](https://mattialorenzutti.github.io/berlin-atlas/?view=hall-plan&year=1942&sun=day)

I dieci filari dei giardini comprendono 76 alberi. Nel modello del 2026 i quattro generi seguono le osservazioni negli intorni. Per il 1942 il filare di tigli resta un’ipotesi. [Scelte per filare, suolo e confronto in movimento](filari-sprea.md).

- [x] Sostituire i 13 alberi della riva est con istanze a tre livelli di dettaglio. Conservare gli assi, le coordinate dei tronchi e le distanze del progetto. Il [primo confronto](vegetazione-e-fluidita.md) comprende la passeggiata sulla riva e l’orbita dall’alto.
- [x] Verificare gli appoggi, la banchina e i riflessi. La pavimentazione lascia spazio al prato intorno ai tronchi. Nascondendo gli alberi si disattivano anche i relativi ostacoli.
- [x] Estendere i profili ai nove filari a ovest e controllare il cambio di dettaglio in movimento, il ritorno alla mappa, WebGPU e WebGL. Nelle 24 [prove comparative](filari-sprea-misure.csv) si misurano 59,64–60 FPS medi a piena risoluzione. Un picco di 200 ms nel primo zoom del 2026 rimane da monitorare. I due zoom successivi non lo riproducono. Le [sei camminate alla quota corretta](filari-sprea-quota.csv) mantengono 60 FPS.
- [x] Aggiungere due accessi locali per ritrovare il percorso. Aprire `?view=spree-gardens&year=2026&sun=day` dalla mappa o `?view=spree-walk&year=2026&sun=day` a piedi. Funzionano anche con `year=1942`.

## 03 · I primi isolati di Potsdamer Platz

**Terza consegna · impegno medio-alto** — [Mappa](https://mattialorenzutti.github.io/berlin-atlas/?view=potsdamer&year=2026&sun=day) · [Tra le torri](https://mattialorenzutti.github.io/berlin-atlas/?view=tower-walk&year=2026&sun=day)

- [x] Nel modello locale 2026 la [passeggiata tra le torri](potsdamer-platz.md) si apre con `?view=platz-plan&year=2026&sun=day` o `?view=platz-walk&year=2026&sun=day`. Sette fronti, due ingressi arretrati e tre percorsi liberi di 90,5 m. Conservati i modelli delle torri e del Sony Center. Le [30 misure](potsdamer-misure.csv) comprendono 24 prove brevi e 6 sul portico intero. Lo zoom mantiene 60 FPS a piena risoluzione. Sul portico intero si passa da 57,05 a 57,76 FPS, con picchi da ricontrollare sotto carico.
- [x] Provate due attenuazioni del contrasto per **Germania 1942** fra 300 e 500 m dal margine. Scartate entrambe dopo il confronto dalla [vista iniziale](https://mattialorenzutti.github.io/berlin-atlas/) e dal [viale](https://mattialorenzutti.github.io/berlin-atlas/?view=boulevard-survey&sun=day). La prima crea una fascia visibile, la seconda aiuta poco a riconoscere il progetto.
- [x] Verificata la sequenza 1942 → 2026 → Berlin → Compare → 1942. Conteggi e percorsi dei dati coincidono con il riferimento. Ripristinata l’immagine iniziale, inclusi i colori. La vista touch della passeggiata conserva l’asse della strada per evitare che una torre la copra.

File — `src/potsdamer-shops.js`, `src/potsdamer-paving.js`, `src/south-approach.js`, `src/park-lights.js`. Verifiche in `tests/potsdamer-doors.test.js`, `tests/potsdamer-paving.test.js`, `tests/potsdamer.test.js` e `scripts/compare-walk.cjs`.

## 04 · Vita urbana e luce interna

**Prova successiva · impegno medio** — [Fermata del viale](https://mattialorenzutti.github.io/berlin-atlas/?view=avenue-stop&year=2026&sun=late) · [Binario della Südbahnhof](https://mattialorenzutti.github.io/berlin-atlas/?view=sued-platform&year=2026&sun=day)

- [ ] Seguire un arrivo alla fermata nel 2026. Verificare tempi d’attesa, attraversamento della ciclabile e salita sul mezzo. Estendere un comportamento già presente a una seconda fermata solo se rende la sequenza più comprensibile.
- [ ] Alla stazione scegliere una campata. Provare separatamente ombra di contatto alla base dei pilastri, luce indiretta precalcolata sotto la copertura e una piccola zona di attesa. Controllare ingresso, binario e ritorno alla mappa. Nessuna simulazione continua per il quartiere fuori vista.

Riferimenti — [Mobilità del 2026](phase-11-prachtallee.md) e [stazione sud](suedbahnhof.md). Le aggiunte civili restano ipotesi, separate dalle geometrie documentate.

## 05 · Rendere visitabile il progetto

**In parallelo dopo il primo tratto · impegno medio** — Diverse inquadrature si raggiungono già via URL, ma il selettore generale `#places` è nascosto. Il pannello Info contiene già fonti e contesto storico.

- [ ] Proporre sei tappe dalla mappa, con avanti, indietro, ritorno alla camera precedente e link condivisibile. Fare una prima prova con bacino, Große Halle, Sprea, Tiergarten, Potsdamer Platz e Südbahnhof. Distinguere i salti fra tappe dai percorsi continui e segnalare i luoghi disponibili in una sola epoca.
- [ ] Affiancare a ciascuna tappa una scheda breve con fonte e data, elementi documentati, integrazioni interpretative e ipotesi del 2026. Collegare la vista della Halle alla [tavola del 1937](https://mattialorenzutti.github.io/berlin-atlas/figura-5.html) e al contesto delle espulsioni e del lavoro forzato già descritto in Info.
- [ ] Verificare con tastiera e touch. Chi apre un link deve ritrovare luogo, anno e luce. Cambiare epoca a camera ferma dove possibile. Solo dopo questa prova valutare una prima sala che colleghi i [due atri del museo](civic-square.md) nel 2026.

## Fluidità · misurare dalla prima consegna

La versione pubblicata è il riferimento. Due prove locali per percorso, 10 secondi misurati dopo 2 di riscaldamento, Chrome 159 su M4 Pro, WebGPU e risoluzione adattiva. I numeri sono medie delle due prove. La scala è la percentuale per asse della risoluzione prevista. La prova sulla Sprea usava un punto di partenza personalizzato sulla riva est.

| Percorso | FPS | Intervallo p95 | Scala media |
| --- | ---: | ---: | ---: |
| Orbita mappa | 60,0 | 16,70 ms | 100% |
| Riva della Sprea | 60,0 | 16,80 ms | 98,9% |
| Vasca al tramonto | 59,9 | 16,80 ms | 100% |
| Vasca di notte | 60,0 | 16,75 ms | 100% |

**Criteri proposti per le prossime prove**

1. Aggiungere il tratto del Tiergarten prima di modificarlo. Ripetere ogni confronto tre volte sullo stesso dispositivo con la stessa camera, luce e risoluzione. Alternare versione pubblicata e variante. Distinguere primo caricamento, movimento e arresto. Registrare tempo alla prima mappa, memoria, p95, p99, intervalli oltre 20 e 50 ms e scala effettiva.
2. Sul Mac di riferimento puntare ad almeno 59 FPS e p95 entro 18 ms sui quattro percorsi. Indagare perdite superiori a 2 punti di scala e pause ripetibili di almeno 50 ms. Verificare sul telefono fisico a freddo e dopo 10 minuti rispetto alla sua base. I test desktop non misurano la tenuta termica del telefono.
3. Filmare zoom, inversione e arresto. Il desktop può passare da 8 settori di dettaglio in movimento a 30 a riposo, con eccezioni per il Sony Center. Se si vede uno scatto, provare a trattenere brevemente solo i settori già caricati. Controllare anche il rinnovo delle nuvole e le chiome. Confrontare separatamente FXAA e `aa=taa` per scie e sfarfallio. Mantenere FXAA come base.
4. Per ogni consegna conservare due coppie prima/dopo, una clip e le misure. Ripetere su WebGL e con movimento ridotto, eseguire `npm test` e `npm run build -- --base=/berlin-atlas/`. Seguire i [controlli grafici](webgpu.md) e le [prove mobili](mobile-performance.md).

Per ora rimandare pioggia, superfici bagnate, ulteriori effetti volumetrici e illuminazione globale in tempo reale. Rivalutarli dopo aver misurato la stabilità del percorso e il costo sul telefono.
