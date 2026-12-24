/* Partite campione: 200 partite del computer contro sé stesso, registrate prima di riordinare il codice.
   Se cambia anche una sola mossa, un danno o una riga del registro, il test lo dice.
   Dopo un cambio di regole voluto: UPDATE_GOLDEN=1 node --test tests/golden.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { g, random, squad } from '../tools/balance.mjs';

const FILE = new URL('golden/games.json', import.meta.url);
const sha = o => createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);

function record() {
  const forms = Object.keys(g.FORMS),
    chiefs = [null, ...Object.keys(g.CAPI)],
    rnd = random(2026);
  const company = () => {
    const s = squad(rnd, rnd.of(forms));
    s.capo = rnd.of(chiefs);
    return s;
  };
  return Array.from({ length: 200 }, (_, k) => {
    const log = [],
      seed = 'golden' + k;
    g.COMP.A = company();
    g.COMP.B = company();
    g.on.log = (side, html) => log.push([side, html]);
    g.on.float = (u, text, kind) => log.push([u.id, text, kind]);
    const S = g.newGame(seed);
    g.startRound(1);
    for (let n = 0; !S.over && n < 2000; n++) {
      const { u, dest, target, spell } = g.plan(S.turn);
      log.push([u.id, dest.q, dest.r, target?.id ?? null, spell]);
      g.select(u);
      if (dest.d) g.move(u, dest.q, dest.r, dest.d);
      if (S.over) break;
      if (spell) {
        g.cast(u, spell.bg, spell.tgt);
        g.endMove(u);
        continue;
      }
      const foe = target && target.hp > 0 ? target : g.targetsOf(u)[0];
      if (foe) {
        g.attack(u, foe);
        const to = !S.over && g.retreat(u);
        if (to) g.move(u, to.q, to.r, to.d);
      }
      if (!S.over) g.endMove(u);
    }
    const hp = S.units.reduce((t, u) => t + u.hp, 0);
    return {
      seed,
      over: S.over,
      round: S.round,
      hp,
      moves: log.length,
      log: sha(log),
      map: sha([...S.map.cells]),
      foe: sha(g.opponentFromSeed(seed))
    };
  });
}

test('200 partite campione si giocano come prima, mossa per mossa', () => {
  const games = record();
  if (process.env.UPDATE_GOLDEN) writeFileSync(FILE, '[\n' + games.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  assert.deepEqual(games, JSON.parse(readFileSync(FILE, 'utf8')));
});
