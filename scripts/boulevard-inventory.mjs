// Run from the checkout with node scripts/boulevard-inventory.mjs.
import {writeFileSync} from 'node:fs';
import {boulevardBlocks,bx,bz} from '../src/boulevard-plan.js';
import {boulevardProfile} from '../src/boulevard-fronts.js';
import {openingFronts} from '../src/boulevard-openings.js';

const review={
 W01:'Raccordo ovest del canale. Controllare i corpi trasversali AEG, senza assegnare il lotto',
 W02:'Verificare impronta triangolare e ritorno sul bordo obliquo',
 W03:'Confrontare i due cortili con la variante del 1938',
 W04:'Asse A, possibile relazione Colonie e Philharmonie. Cercare legenda KS 3575 (2)',
 W05:'Asse B, possibile relazione Economia e Reichsoper. Cercare conferma di lotto',
 W06:'Asse C, verificare ingresso arretrato e corpi laterali',
 W07:'Separare in pianta le ali del gruppo a quattro corti',
 W08:'Controllare le testate a nord della trasversale con Sep. 337.1',
 W09:'Controllare il risvolto nord-ovest con Sep. 431',
 W10:'Verificare posizione del campione Rimpl, Sep. 431.1–5',
 W11:'Verificare corti e apertura sul lato sud-ovest della piazza',
 W12:'Confrontare il risvolto sud-est con il plastico Stegemann',
 W13:'Conservare lo spazio a ovest della spalla, controllare p. 56 Geschichtsparcours',
 E01:'Verificare testata orientale e allineamento della banchina',
 E02:'Controllare raccordo della grande corte con la barra sul viale',
 E03:'Verificare gli otto vuoti e il fronte settentrionale di A',
 E04:'Controllare il corpo isolato a nord del fondale A',
 E05:'Tra A e B. Verificare relazione con Interno sul programma 1941',
 E06:'Tra B e C. Verificare relazione con Istruzione sul programma 1941',
 E07:'Verificare il fronte meridionale di C e il ritorno verso ET4',
 E08:'Controllare larghezza della corte stretta',
 E09:'Verificare profondità dei quattro cortili e percorso a est',
 E10:'Verificare la testata a gradoni prima della trasversale',
 E11:'Confrontare lato di febbraio e progetto Tamms, Sep. 514.1 e 514.14',
 E12:'Controllare lo spigolo nord-est del Rechteckplatz',
 E13:'Verificare le due corti e lo sbocco verso l’arco',
 E14:'Controllare il fronte a tre corti sul lato sud del Rechteckplatz',
 E15:'Verificare il raccordo con il ramo orientale della trasversale',
 E16:'Conservare lo spazio a est della spalla, controllare p. 56 Geschichtsparcours',
 ET1:'A, ipotesi Philharmonie da confrontare con KS 3575 (2)',
 ET2:'B, ipotesi Reichsoper. Pianta poligonale, copertura non documentata',
 ET3:'C, ipotesi Schauspielhaus più debole. Verificare la strozzatura mediana',
 ET4:'Controllare il passaggio ai due lati del volume nel giardino',
 ET5:'Confrontare le due corti a est del giardino con Sep. 392'
};
const rows= [['ID','Fonte','Data','JPEG integrale x1 y1 x2 y2 (px)','Impronta','Inizio asse m','Fine asse m','Corti','Altezza m ipotetica','Fronte','Famiglia di facciata','Uso','Dubbio e prossima verifica']];
for(const {name,h,bounds:[l,r,n,s],holes} of boulevardBlocks){
  if(!review[name])throw Error(name);
  const px=[600+l/bx(311),1474+(n-bz(74))/bx(311),600+r/bx(311),1474+(s-bz(74))/bx(311)].map(Math.round);
  const front=openingFronts.some(p=>p.name===name)?'Portale ipotetico':name==='W10'?'Campione Rimpl dedotto':name==='E11'?'Generico, studio Tamms separato':'Generico ipotetico';
  rows.push([name,'GBI, Fotobestand W. Schäche','1942-02',px.join(' '),'Dedotta dal ricalco adattato',Math.round(n),Math.round(s),holes.length,h,front,({public:'Monumentale',east:'Orientale',west:'Occidentale'})[boulevardProfile({name})],'Indeterminato',review[name]]);
}
writeFileSync(new URL('../docs/boulevard-inventario.csv',import.meta.url),'\uFEFF'+rows.map(r=>r.join(';')).join('\n')+'\n');
