/* Bilanciamento: fa giocare l'IA contro sé stessa con le regole di src/core. Ogni sfida si gioca a lati invertiti; 50 = pari.
     node tools/balance.mjs [partite per voce]     creature, forme, durata e modo in cui finiscono le partite */
import { fileURLToPath } from 'node:url';
import * as g from '../src/core/rules.ts';

export { g };

/* Generatore con seme: stesse squadre a ogni esecuzione */
export function random(seed = 12345) {
  const n = k => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * k);
  };
  return { n, of: a => a[n(a.length)] };
}
export function play(a, b, seed, stats) {
  g.COMP.A = a;
  g.COMP.B = b;
  const S = g.newGame(seed);
  g.startRound(1);
  for (let k = 0; !S.over; k++) {
    if (k > 2000) throw new Error('partita ferma, seed ' + seed);
    const { u, dest, target, spell } = g.plan(S.turn);
    g.select(u);
    if (dest.d) g.move(u, dest.q, dest.r, dest.d);
    if (S.over) break;
    if (spell) {
      const c = g.cast(u, spell.bg, spell.tgt);
      if (!c) throw new Error('magia non valida ' + spell.bg);
      if (stats) {
        stats.magie++;
        stats['magie ' + spell.bg] = (stats['magie ' + spell.bg] || 0) + 1;
      }
      g.endMove(u);
      continue;
    }
    const tgt = target && target.hp > 0 ? target : g.targetsOf(u)[0];
    if (tgt) {
      const o = g.attack(u, tgt);
      if (stats) {
        stats.attacchi++;
        stats.spinte += !!o.land && !o.drown;
        stats.urti += !!(o.rock || o.crash);
        stats.annegati += o.drown;
      }
      const to = !S.over && g.retreat(u);
      if (to) g.move(u, to.q, to.r, to.d);
    }
    if (!S.over) g.endMove(u);
  }
  if (stats) {
    stats.partite++;
    stats.round += S.round;
    stats[S.late ? 'tempo' : ['A', 'B'].some(s => !g.towerOf(s).hp) ? 'torre' : 'pedine']++;
    stats['vince chi inizia'] += (S.over === 'win') === (S.first === 'A') ? 1 : 0;
  }
  return S.over === 'win' ? 1 : S.over === 'lose' ? 0 : 0.5;
}
export const newStats = () => ({
  partite: 0,
  magie: 0,
  round: 0,
  attacchi: 0,
  spinte: 0,
  urti: 0,
  annegati: 0,
  torre: 0,
  pedine: 0,
  tempo: 0,
  'vince chi inizia': 0
});
/* bgs: gli sfondi dei campi (di solito a caso, tutti diversi); il colore della figura è a caso e diverso dallo sfondo */
export function squad(rnd, forma, first, bgs) {
  const beasts = g.ROSTER.filter(c => c !== first),
    tints = g.TINTS.slice();
  return g.company(
    'x',
    forma,
    Array.from({ length: g.FORMS[forma].fields }, (_, i) => {
      const bg = bgs?.[i] ?? tints.splice(rnd.n(tints.length), 1)[0],
        nat = rnd.n(100) < 15;
      const animals = g.TINTS.filter(t => t !== bg);
      return {
        bg,
        nat,
        animal: nat ? null : animals[rnd.n(animals.length)],
        cre: i === 0 && first ? first : beasts.splice(rnd.n(beasts.length), 1)[0]
      };
    })
  );
}
/* Colori della figura: ogni tinta contro lo stesso scudo al naturale; 50 = pari */
export function colors(n, forms = Object.keys(g.FORMS)) {
  return Object.fromEntries(
    [...g.TINTS, 'nat'].map(t => {
      const rnd = random(7),
        half = Math.ceil(n / 2);
      let s = 0;
      for (let k = 0; k < half; k++) {
        const base = squad(rnd, rnd.of(forms));
        const like = tint => ({ ...base, fields: base.fields.map(f => ({ ...f, nat: !tint, animal: tint || null })) });
        const me = t === 'nat' ? like(null) : like(t),
          foe = like(null);
        s += play(me, foe, 's' + k) + 1 - play(foe, me, 's' + k);
      }
      return [t, +((50 * s) / half).toFixed(1)];
    })
  );
}
/* Ogni magia con la sua forza: scudo semplice (forza 3) o bipartito (forza 2, l'altra metà di un colore a caso), contro squadre a caso */
export function spells(n, forma = 'semplice') {
  return measure(g.TINTS, n, (bg, rnd) => squad(rnd, forma, undefined, [bg, rnd.of(g.TINTS.filter(t => t !== bg))]));
}
/* Ogni capo contro squadre senza capo; l'arco ha sempre almeno un tiratore. 50 = il vantaggio vale il prezzo */
export function chiefs(n, names = Object.keys(g.CAPI), forms = Object.keys(g.FORMS), only) {
  return measure(names, n, (k, rnd) => {
    const c = squad(
      rnd,
      rnd.of(forms),
      only || (k === 'arco' ? rnd.of(['arciere', 'centauro', 'fuciliere']) : undefined)
    );
    c.capo = k;
    return c;
  });
}
export function measure(names, n, make, stats) {
  return Object.fromEntries(
    names.map(name => {
      const rnd = random(7),
        half = Math.ceil(n / 2);
      let s = 0;
      for (let k = 0; k < half; k++) {
        const me = make(name, rnd),
          foe = squad(rnd, rnd.of(Object.keys(g.FORMS)));
        s += play(me, foe, 's' + k, stats) + 1 - play(foe, me, 's' + k, stats);
      }
      return [name, +((50 * s) / half).toFixed(1)];
    })
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = +process.argv[2] || 400,
    st = newStats();
  console.log(
    'Creature (metà di uno scudo bipartito):',
    measure(g.ROSTER, n, (c, rnd) => squad(rnd, 'bipartito', c), st)
  );
  console.log(
    'Tre uguali:',
    measure(g.ROSTER, n, (c, rnd) => squad(rnd, 'semplice', c))
  );
  console.log(
    'Forme:',
    measure(Object.keys(g.FORMS), n, (f, rnd) => squad(rnd, f))
  );
  console.log('Colori (figura):', colors(n));
  console.log('Capi:', chiefs(n));
  console.log('Magie, scudo intero (forza 3):', spells(n));
  console.log('Magie, metà scudo (forza 2):', spells(n, 'bipartito'));
  const per = k => +(st[k] / st.partite).toFixed(2),
    pct = k => ((100 * st[k]) / st.partite).toFixed(1) + '%';
  console.log({
    'round medi': per('round'),
    'attacchi a partita': per('attacchi'),
    spinte: per('spinte'),
    urti: per('urti'),
    annegati: per('annegati'),
    torre: pct('torre'),
    pedine: pct('pedine'),
    tempo: pct('tempo'),
    'vince chi inizia': pct('vince chi inizia'),
    'magie a partita': per('magie')
  });
}
