/* The chiefs: an advantage for the whole army, at a fixed price. */
import type { ChiefId, ChiefSpec } from './types.ts';

/* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
export const CAPO_COSTO = 1;
export const CAPI: Record<ChiefId, ChiefSpec> = {
  spada: { lama: 1, text: '+1 danno a chi colpisce da vicino (non quando risponde), aquile comprese' },
  aquila: { passi: 4, passiLento: 2, text: '+4 passi a tutti; ai giganti +2' },
  croce: { cura: 2, text: 'a inizio round ogni pedina ferita recupera 2 di salute' },
  cannone: { scoppio: 1, text: 'chi attacca fa 1 danno anche ai nemici accanto al bersaglio' },
  api: { ogni: 2, recluta: 1, text: 'una recluta ogni 2 round invece di 3, con 1 di salute in più' },
  corona: { rinforzo: 2, text: 'a ogni recluta tutte le pedine guadagnano +2 di salute massima' },
  arco: { mira: 1, text: '+1 danno a chi tira: arcieri, centauri e fucilieri' },
  leone: { impeto: 1, text: 'Impeto: +1 danno a chi colpisce dopo almeno 2 passi (non quando risponde)' },
  cinghiale: { zanne: 1, text: 'Zanne: +1 danno a chi risponde a un attacco' },
  gigante: { sfondamento: 1, text: 'Sfondamento: le spinte dei tuoi attacchi spingono di 1 esagono in più' },
  lupo: { preda: 1, text: 'Preda: chi abbatte un nemico attaccandolo recupera 1 di salute' },
  viverna: { scaglie: 1, text: 'Scaglie: i tiri da 3 esagoni o più fanno 1 danno in meno' },
  giglio: { mana: 1, text: '+1 mana a round' }
};
