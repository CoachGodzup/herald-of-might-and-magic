/* Magie: stessi valori nelle due pagine, cura ad area, equilibrio misurato facendo giocare l'IA contro sé stessa. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGame, tournament } from '../tools/balance.mjs';

const g = loadGame();

test('editor e plancia hanno gli stessi valori di magia', () => {
  const html = readFileSync(new URL('../mock/creazione-scudo.html', import.meta.url), 'utf8');
  const vals = [...html.matchAll(/spell:(?:'([^']+)'|"([^"]+)"), effect:'\w+', vals:\[([\d,]+)\]/g)].map(m => [m[1] || m[2], m[3].split(',').map(Number)]);
  assert.deepEqual(vals, Object.values(g.T).map(t => [t.spell, t.vals]));
  for (const [name, v] of vals) v.forEach((x, i) => assert.ok(!i || x >= v[i - 1], `${name}: il livello ${i + 1} non è mai più debole`));
});

test('Rugiada Lunare cura il bersaglio e i feriti adiacenti, mai oltre il massimo', () => {
  const squad = { name: 'x', fields: [{ bg: 'argento', animal: 'oro', cre: 'leone', count: 4 }], magic: [{ tid: 'argento', level: 2 }] };
  Object.assign(g.COMP.A, squad); Object.assign(g.COMP.B, squad);
  g.newGame('x');
  const [a, b, c, d] = g.alive('A');
  Object.assign(a, { q: 4, r: 4, hp: 5 }); Object.assign(b, { q: 5, r: 4, hp: 13 }); Object.assign(c, { q: 0, r: 0, hp: 5 }); Object.assign(d, { q: 3, r: 4 });
  g.state().magic.A[0].charge = 2;
  assert.deepEqual(g.spellTargets('A', 0).get(a.id).splash, [b.id]);
  assert.ok(g.castSpell('A', 0, a));
  assert.deepEqual([a.hp, b.hp, c.hp, d.hp], [5 + g.T.argento.vals[1], 14, 5, 14]);
});

test('nessuna magia domina: tutte tra 40% e 60% di vittorie a ogni livello', () => {
  const { rows } = tournament(g, 200);
  for (const [level, row] of Object.entries(rows)) for (const [spell, pct] of Object.entries(row)) {
    assert.ok(pct >= 40 && pct <= 60, `${level}, ${spell}: ${pct}%`);
  }
});
