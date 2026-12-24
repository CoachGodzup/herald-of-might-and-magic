/* The two companies on the board, and the opponent drawn from a seed. */
import { CAPI } from './chiefs.ts';
import { CREATURES, ROSTER } from './creatures.ts';
import { hashSeed, mulberry32 } from './random.ts';
import { SPELLS } from './spells.ts';
import { TINTS } from './tinctures.ts';
import type { ChiefId, ChiefSpec, Company, Field, FormId, KnownSpell, Side, Tincture } from './types.ts';

/* bonus: lo scudo semplice schiera sei pedine invece di otto, con 1 di salute in più ciascuna.
   Ogni figura disegnata sullo scudo mette in campo PER_FIGURA pedine */
export const PER_FIGURA = 2;
export const FORMS: Record<FormId, { fields: number; figures: number; bonus: number }> = {
  semplice: { fields: 1, figures: 3, bonus: 2 },
  bipartito: { fields: 2, figures: 2, bonus: 0 },
  quadripartito: { fields: 4, figures: 1, bonus: 0 }
};
export const company = (name: string, forma: FormId, fields: Field[], capo: ChiefId | null = null): Company => ({
  name,
  forma,
  fields,
  capo
});
export const COMP: Record<Side, Company> = {
  A: company('Casa del Grifone', 'bipartito', [
    { bg: 'rosso', animal: 'oro', cre: 'leone' },
    { bg: 'oro', animal: 'rosso', cre: 'grifone' }
  ]),
  B: company('', 'semplice', [])
};
export const capoOf = (side: Side): Partial<ChiefSpec> => {
  const { capo } = COMP[side];
  return capo ? CAPI[capo] : {};
};
/* Le magie di una squadra: una per colore di sfondo, con la forza che le dà lo scudo */
export function magie(side: Side): KnownSpell[] {
  const { forma, fields } = COMP[side],
    quarti = 4 / FORMS[forma].fields,
    by = new Map<Tincture, number>();
  for (const f of fields) if (SPELLS[f.bg]) by.set(f.bg, (by.get(f.bg) || 0) + quarti);
  return [...by].map(([bg, n]) => ({ bg, forza: Math.min(3, n), costo: Math.min(3, n) }));
}
/* Difficoltà dell'IA: 0 = facile, 1 = difficile (forza piena). Si abbassa solo il lato del computer;
   il bilanciamento IA-contro-IA (tools/balance.mjs e i test) resta a 1 per entrambi. */
export const DIFFICULTY: Record<Side, number> = { A: 1, B: 1 };

const RIVAL_NAMES = [
  'Casa del Lupo',
  "Casa dell'Aquila",
  'Casa del Serpente',
  'Casa della Viverna',
  'Casa del Cinghiale',
  'Casa del Leone',
  'Casa del Drago',
  'Casa del Falco',
  'Casa del Cervo',
  'Casa del Corvo',
  "Casa dell'Orso",
  'Casa del Cigno'
];
export function opponentFromSeed(seed: string): Company {
  if (seed === 'classico')
    return company('Casa del Cinghiale', 'bipartito', [
      { bg: 'azzurro', animal: 'argento', cre: 'grifone' },
      { bg: 'oro', animal: 'nero', cre: 'cinghiale' }
    ]);
  const rnd = mulberry32(hashSeed(seed)),
    take = <T>(a: T[]): T => a.splice(Math.floor(rnd() * a.length), 1)[0];
  const forma = take(Object.keys(FORMS) as FormId[]),
    bgs = TINTS.slice(),
    beasts = ROSTER.slice(),
    name = take(RIVAL_NAMES.filter(n => n !== COMP.A.name));
  const fields = Array.from({ length: FORMS[forma].fields }, () => {
    const bg = take(bgs);
    return { bg, animal: take(TINTS.filter(t => t !== bg)), cre: take(beasts) };
  });
  const chiefs = (Object.keys(CAPI) as ChiefId[]).filter(
    k =>
      (!CAPI[k].mira || fields.some(f => CREATURES[f.cre].ruolo === 'tiro')) &&
      (!CAPI[k].sfondamento || fields.some(f => CREATURES[f.cre].spinge))
  );
  const d = DIFFICULTY.B ?? 1;
  const capo = d < 0.5 ? null : d >= 1 ? take(chiefs) : rnd() < 0.5 ? take(chiefs) : null; // il capo segue la difficoltà: mai a Facile, la metà a Normale, sempre a Difficile
  return company(name, forma, fields, capo);
}
