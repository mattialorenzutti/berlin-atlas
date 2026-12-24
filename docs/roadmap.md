# Berlin Atlas · piano di lavoro

## 1. Großer Platz e complesso di governo

Il primo intervento riguarda la posizione dei volumi. La [verifica cartografica](alignment.md#großer-platz) riguarda il fronte ovest e l’accesso sud. Conservare gli ingombri verificati, l’asse est–ovest e il passaggio davanti alla Porta di Brandeburgo durante ogni modifica.

Per il palazzo a ovest partire dalla [scheda della prima ricostruzione](palace.md). Confrontare pianta quotata, prospetto e fotografie del plastico della stessa variante. Verificare la profondità delle ali, la posizione dei cortili, il passo delle colonne e la quota del balcone. Ripetere per Cancelleria, OKW, ampliamento del Reichstag e Große Halle. Registrare per ogni misura fonte, anno e grado di attendibilità. Conservare le alternative quando due versioni divergono.

## 2. Un tratto campione a livello pedonale

Realizzare prima il percorso dal varco sud fino al portico del palazzo. Preparare viste fisse all’altezza degli occhi e dall’alto, con la stessa camera per le diverse epoche.

- Modellare marciapiedi rialzati, cordoli, gradini, rampe, attraversamenti, caditoie e giunti. Verificare il raccordo con gli ingressi e la continuità dei percorsi.
- Preparare texture ripetibili in scala metrica per pietra, asfalto, metallo e vetro. Controllare dimensione delle lastre, rugosità e ripetizioni visibili. Conservare la modalità plastico.
- Posizionare i lampioni in funzione di accessi, alberi e visuali. Verificare spazi fra arredi, porte e percorsi. Progettare una vista al crepuscolo per confrontare distribuzione e colore della luce.
- Riutilizzare le geometrie ripetute. Misurare fluidità e memoria su desktop e telefono prima di estendere il dettaglio al resto della città.

## 3. Rendere leggibile il cambio di epoca

| Scenario | Segni visibili nello stesso tratto | Criterio |
| --- | --- | --- |
| Berlino 1939 | Tracciati ed edifici preesistenti, illuminazione e pavimentazione documentate | Ricostruire la città esistente da carte e foto datate |
| Germania 1942 | Geometrie del progetto, lastre, basamenti e lampioni attribuibili alla variante scelta | Segnalare le integrazioni ipotetiche e lasciare neutri i dettagli incerti |
| Germania 2026 | Riparazioni in pietra, scivoli, percorsi tattili, lampioni adattati a LED, segnaletica, sedute, rastrelliere e fermate | Scenario civile esplicitamente ipotetico. Conservare tracce dell’impianto precedente |
| Berlino attuale | Strade, attraversamenti, verde e arredo contemporaneo verificati | Tenere separati il rilievo moderno e le ipotesi su Germania |

Il confronto deve far capire l’epoca anche senza cambiare colori o leggere l’etichetta. Mantenere uguali camera e luce diurna nelle immagini di controllo. Conservare per ciascun oggetto il periodo, la fonte o la motivazione progettuale e lo stato di conservazione. Evitare di duplicare l’intera città per ogni epoca.

## 4. Estensione

Applicare il metodo al viale, al Runder Platz, al bacino e alle stazioni. Prima di ogni pubblicazione confrontare viste panoramiche e pedonali, controllare collisioni e accessibilità, ripetere i test e aggiornare le fonti.

### Stato del tratto campione

In **Germania → Landmarks → Palace walk** sono disponibili una panoramica e due viste a 1,65 m sopra il marciapiede. Il percorso largo 8 m segue il varco sud, gira lungo la Cancelleria e raggiunge il cortile attraverso il portale occidentale della piazza. Le lastre su modulo di 1 m, i 15 lampioni a interasse indicativo di 24 m e i raccordi di 4 m sono ipotesi di studio. Le quote raccordano le superfici esistenti del modello. Il test in `tests/scenario.test.js` controlla il piano di calpestio in punti campione e la visuale lungo la mezzeria. Restano da sviluppare le caditoie e gli attraversamenti.

In **Germania → Palace walk ↗** il selettore **1942 / 2026** mantiene fisse camera e luce. Il confronto riguarda il solo tratto campione. Il 1942 rappresenta il progetto ipotetico con lastre e lanterne. Il 2026 conserva i pali con nuovi bracci a LED, sostituisce alcune lastre e introduce guide tattili, sedute, cestini, rastrelliere, un pannello direzionale e una pensilina. Sono interventi civili immaginati per rendere leggibili gli adattamenti nel tempo. Gli apparecchi sono modellati per la vista diurna. Nessuna fermata reale è implicata.

**Materials** alterna finiture procedurali e plastico. La pietra si ripete su ogni lastra, l’asfalto del varco sud ogni 2 m, legno, vetro e metallo sui singoli elementi. Il test in `tests/street.test.js` verifica lo spazio libero centrale e le interferenze con i basamenti. Non costituisce una verifica normativa di accessibilità.

### Facciate del percorso

Le viste **Chancellery windows** e **Balcony detail** permettono di confrontare le finiture in Germania, mantenendo invariata la camera. Il trattamento interessa le 47 campate del fronte della Cancelleria sulla piazza, le pareti interne del varco sud e parti del fronte del palazzo, fra cui il basamento, i 44 fusti dell’ordine inferiore e la vetrata sopra il portale. Le pareti dipinte e il passaggio centrale restano liberi.

Il modulo lapideo di 1,80 × 0,82 m, le suddivisioni dei serramenti e i colori dei vetri sono scelte illustrative. I riflessi sono stilizzati. Il 2026 introduce colature e depositi, sostituzioni locali di conci, infissi scuri e protezioni metalliche sulle sporgenze. La distribuzione degli interventi è deterministica e ipotetica. Questi dettagli non aggiungono evidenza storica alle [fonti del palazzo](palace.md). Si disattivano con Materials e alle distanze di osservazione urbane.

### Illuminazione della città

La mappa si apre su **Germania** con **Daylight** e **AO** attivi. La scelta di luce e occlusione resta valida passando a **Berlin** e **Compare**. **Original** conserva la resa grafica iniziale. **Daylight** e **Golden hour** impiegano illuminazione emisferica, sole direzionale, cielo sfumato e ombre filtrate. Sono due scelte di regia senza corrispondenza astronomica. Le superfici del modello mantengono parte del contrasto precalcolato. Restano escluse dalle ombre le superfici trasparenti e le ortofoto.

La mappa delle ombre segue il punto osservato in tutti i quartieri e si restringe quando ci si avvicina ai dettagli. Viene riutilizzata finché non cambiano la luce, la zona inquadrata o le geometrie visibili. La risoluzione al caricamento è 2048 × 2048, ridotta a 1024 × 1024 sui viewport fino a 700 pixel di larghezza. Verificare su telefoni reali per valutare le prestazioni mobili.

### Occlusione ambientale

Il comando **AO** è attivo per impostazione predefinita con **Daylight** e **Golden hour**. Selezionarlo da **Original** attiva **Daylight**. Confrontare le viste **Great Hall portico**, **Chancellery windows** e **Balcony detail** mantenendo fissi anno e luce.

La tecnica SSAO stima quanta luce diffusa raggiunge ogni superficie usando 12 o 32 campioni della profondità visibile in un raggio variabile da 5 a 22 m. La luce diretta rimane invariata. L’effetto è presente nella vista iniziale e si attenua nelle panoramiche. Il passaggio di profondità viene sospeso oltre 4,8 km di distanza dal punto osservato. Le parti fuori campo, nascoste o trasparenti non contribuiscono alla stima. L’effetto può quindi cambiare ai margini dell’inquadratura.

### Großer Platz nel 2026

Aprire **Landmarks → Civic square · 2026** e confrontare le epoche. La [scheda di riuso civile](civic-square.md) distingue i precedenti berlinesi, gli interventi modellati e gli studi ancora necessari.

### Große Halle

Le cinque viste della [scheda degli esterni](hall-exterior.md) selezionano il 2026. Il cambio di anno conserva la camera.
