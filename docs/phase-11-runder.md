# Fase 11 · Runder Platz

Il 1942 mostra la proposta urbanistica mai realizzata. La versione 2026 ne immagina una trasformazione contemporanea. Le finiture, l’illuminazione, il disegno dei giunti e i dettagli dei getti sono interpretazioni. Restano valide le incertezze indicate negli studi sull’[Allianz](allianz.md), sull’[OKH e sulla Soldatenhalle](army-command.md) e sull’[accesso sud](south-approach.md).

## Lettura del modello

- Il viale e la rotatoria usano un’unica trama di conglomerato, orientata secondo gli assi del progetto. Il modulo di 16 m combina quattro scale di variazione e una grana fine. La trama è generata localmente e condivisa anche dalle strade laterali modellate nel settore.
- Cordolo smussato e canaletta seguono i due margini dell’anello. La loro geometria viene tagliata in corrispondenza degli innesti stradali. Nel 2026 resta aperta la passeggiata diagonale verso Potsdamer Platz. Al varco sud del Großer Platz una fascia trasversale separa la pavimentazione dalla carreggiata. Le quote dei marciapiedi e delle rampe rimangono i riferimenti per la navigazione.
- L’isola riprende la forma circolare della fontana. Fra i raggi di 34 e 51 m si susseguono corsi di pietra e bordi più scuri. Il bacino usa una mappa di increspature e schiuma attorno ai quattro gruppi di getti. L’acqua è una resa grafica statica, senza simulazione idraulica.
- Le due facciate concave hanno giunti, serramenti e dettagli distinti. Il modello conserva le aperture dell’Allianz e le corti interne. La sera la luce segue la curva delle arcate.
- La Soldatenhalle conserva 18 pilastri, 17 campate e la scalinata esistente. Profili e porte restano distinguibili a media distanza. I particolari della ferramenta sono riservati alle viste ravvicinate.

## Verifica

Confrontare a camera fissa i due anni dalle viste Runder Platz, Apollo fountain, Allianz, Soldatenhalle e Runder Platz · street level. Controllare anche i passaggi fra giorno e notte e la continuità del bordo della rotatoria sui due semicerchi. I test in `tests/road-finish.test.js` verificano coordinate della texture, aperture dei cordoli e cambio di epoca della fontana.
