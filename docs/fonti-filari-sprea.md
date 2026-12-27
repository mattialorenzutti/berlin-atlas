# Sprea · I nove filari occidentali

Il [campione per filare](filari-sprea.csv) segue l’ordine di `lindenRows` in [river-gardens.js](../src/river-gardens.js), contando da 1. Il filare 9, sulla riva orientale, è già trattato nello [studio del Tiergarten e della Sprea](vegetazione-e-fluidita.md).

## Dati e metodo

Il 27 dicembre 2026 abbiamo consultato il [catasto arboreo di Berlino](https://daten.berlin.de/datensaetze/baumbestand-berlin-wfs-48ad3a23) tramite il [servizio WFS](https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&request=GetCapabilities). I dati del Senato di Berlino sono distribuiti con licenza Datenlizenz Deutschland – Zero, versione 2.0 (`dl-de-zero-2.0`). Il catasto comprende alberi stradali e parte degli alberi delle aree verdi.

Per ripetere l’estrazione, eseguire una richiesta per ognuna delle quattro combinazioni di livello e rettangolo. La prima area è quella del campione orientale, la seconda completa la copertura a ovest.

```sh
for layer in anlagenbaeume strassenbaeume; do
  for bbox in 389200,5818700,390200,5820490 388750,5819750,389205,5820460; do
    curl --compressed -fsSL "https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&request=GetFeature&version=2.0.0&typeNames=baumbestand:${layer}&count=25000&bbox=${bbox},EPSG:25833&outputFormat=csv&srsName=EPSG:25833" \
      -o "${layer}-${bbox%%,*}.csv"
  done
done
```

1. Unire i CSV per `FID`, l’identificatore della scheda comunale. I due rettangoli si sovrappongono di 5 m. Nell’estrazione di dicembre le 5.864 righe corrispondono a 5.860 schede distinte.
2. Trasformare gli estremi di ciascun filare dalle coordinate del viale a quelle del mondo con [`pointOnAxis(z,x)`](../src/alignment.js). In EPSG 25833 usare `Est = 391000 + mondo.x` e `Nord = 5820000 - mondo.z`. Includere ogni punto `geom` a distanza massima di 60 m dal segmento, comprese le calotte alle estremità, prima di arrotondare.
3. Contare i punti per `gattung` (genere). Un albero può ricadere in più fasce. Le 416 presenze complessive corrispondono a **310 alberi distinti di 17 generi**, di cui 124 ippocastani, 83 querce e 33 platani. I totali per filare includono anche gli altri generi. Le 310 posizioni trovano riscontro al decimetro in `public/data/trees.bin`.
4. Per ogni filare scegliere il genere più frequente. Nel filare 2, con 20 ippocastani e 20 querce, l’albero più vicino all’asse è una quercia. Le mediane del CSV riguardano solo il genere scelto nella fascia locale e usano `baumhoehe` e `kronedurch` in metri.

## Come interpretare la proposta

Per il 2026 proponiamo 27 querce, 17 ippocastani e 19 platani sui **63 punti di progetto**. La composizione dei dintorni suggerisce il genere e le proporzioni. Le posizioni dei tronchi seguono il disegno dei giardini. L’allineamento storico è approssimativo, il catasto si aggiorna nel tempo e il campione del filare 7 comprende appena sette alberi. Per il 1942 i tigli rimangono un’ipotesi illustrativa, priva di riscontro storico in questa fonte contemporanea.
