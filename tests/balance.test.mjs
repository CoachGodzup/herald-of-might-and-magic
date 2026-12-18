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

test('le creature d\'oro e d\'argento si risanano di 2 ogni 3 round, qualunque sia lo sfondo', () => {
  const team = { name: 'x', fields: [{ bg: 'oro', animal: 'rosso', cre: 'leone', count: 2 }, { bg: 'rosso', animal: 'oro', cre: 'leone', count: 2 }], magic: [] };
  Object.assign(g.COMP.A, team); Object.assign(g.COMP.B, structuredClone(team));
  g.newGame('x');
  const units = g.alive('A'), [gold, almost] = units.filter(u => u.tid === 'oro'), red = units.find(u => u.tid === 'rosso');
  gold.hp = 5; almost.hp = almost.maxHp - 1; red.hp = 5;
  g.startRound(2);
  assert.deepEqual([gold.hp, almost.hp, red.hp], [5, 13, 5]);
  g.startRound(3);
  assert.deepEqual([gold.hp, almost.hp, red.hp], [7, 14, 5]);
});

/* Squadra A: creatura in prova; squadra B: leoni. Le altre pedine sono fuori gioco. */
function duel(cre, at, foeAt, mate) {
  const f = (c, n) => ({ bg: 'rosso', animal: 'rosso', cre: c, count: n });
  Object.assign(g.COMP.A, { name: 'a', fields: [f(cre, 1), f(mate || cre, 1)], magic: [] });
  Object.assign(g.COMP.B, { name: 'b', fields: [f('leone', 1)], magic: [] });
  g.newGame('x');
  const [u, m] = g.alive('A'), [e] = g.alive('B');
  [u.q, u.r] = at; [e.q, e.r] = foeAt; [m.q, m.r] = [0, 8];
  return { u, m, e };
}

test('il tiro arriva a 3 esagoni senza ritorsione, e da vicino dimezza la Forza', () => {
  const { u, e } = duel('centauro', [1, 0], [4, 0]);
  assert.ok(g.canHit(u, e) && !g.canHit(e, u));
  assert.ok(!g.canHit(u, e, 0, 0), 'a 4 esagoni è fuori tiro');
  assert.deepEqual([g.attackPreview(u, e).f, g.attackPreview(u, e).ret], [4, 0]);
  g.doAttack(u, e);
  assert.deepEqual([u.hp, e.hp, e.retaliated], [9, 10, false]);
  u.q = 3;
  const close = g.attackPreview(u, e);
  assert.equal(close.f, 2); assert.equal(close.ret, 7);
});

test('le rocce fermano il tiro, le creature no', () => {
  const rocks = [];
  for (let r = 0; r < 9; r++) for (let q = 1; q < 8; q++) if (g.isRock(q, r) && !g.isRock(q - 1, r) && !g.isRock(q + 1, r)) rocks.push([q, r]);
  assert.ok(rocks.length);
  for (const [q, r] of rocks) { const { u, e } = duel('centauro', [q - 1, r], [q + 1, r]); assert.ok(!g.canHit(u, e), `${q},${r}`); }
  const { u, m, e } = duel('centauro', [1, 0], [3, 0]);
  [m.q, m.r] = [2, 0];
  assert.ok(g.canHit(u, e));
});

test('la torre non si muove e recupera 1 Resistenza ogni 3 round', () => {
  const { u } = duel('torre', [0, 0], [8, 8]);
  assert.equal(g.effSpeed(u), 0);
  u.hp = 5;
  g.startRound(2); assert.equal(u.hp, 5);
  g.startRound(3); assert.equal(u.hp, 6);
});

test("la Benedizione dell'angelo risana di 2 l'alleato adiacente più ferito", () => {
  const { u, m } = duel('angelo', [1, 0], [8, 8], 'leone');
  m.hp = 5;
  g.endTurn(u); assert.equal(m.hp, 5, 'lontano: nessun effetto');
  [m.q, m.r] = [2, 0];
  g.endTurn(u); assert.equal(m.hp, 7);
});

test('il fuciliere colpisce più forte dell\'arciere da lontano, ma da vicino vale un terzo', () => {
  const far = c => { const { u, e } = duel(c, [0, 0], [4, 0]); return g.attackPreview(u, e).f; };
  const close = c => { const { u, e } = duel(c, [3, 0], [4, 0]); return g.attackPreview(u, e).f; };
  assert.deepEqual([far('fuciliere'), close('fuciliere')], [7, 3]);
  assert.deepEqual([far('arciere'), close('arciere')], [4, 2]);
});

test("l'armatura di fante e cavaliere toglie 1 danno ad attacchi e ritorsioni", () => {
  for (const c of ['fante', 'cavaliere']) {
    const { u, e } = duel(c, [3, 0], [4, 0]);
    const hit = g.attackPreview(e, u), own = g.attackPreview(u, e);
    assert.equal(hit.dmg, 7 + hit.bonus - 1, c);
    assert.equal(own.ret, 7 + own.retBonus - 1, c);
    const hp = u.hp; g.doAttack(u, e); assert.equal(u.hp, hp - own.ret, c);
  }
});

test('la Spazzata del gigante colpisce a metà gli altri nemici adiacenti', () => {
  const f = (cre, count) => ({ bg: 'rosso', animal: 'rosso', cre, count });
  Object.assign(g.COMP.A, { name: 'a', fields: [f('gigante', 1)], magic: [] });
  Object.assign(g.COMP.B, { name: 'b', fields: [f('leone', 3)], magic: [] });
  g.newGame('x');
  const [u] = g.alive('A'), [a, b, c] = g.alive('B');
  [u.q, u.r] = [3, 0]; [a.q, a.r] = [4, 0]; [b.q, b.r] = [2, 0]; [c.q, c.r] = [8, 8];
  const p = g.attackPreview(u, a);
  g.doAttack(u, a);
  assert.deepEqual([14 - a.hp, 14 - b.hp, 14 - c.hp], [p.dmg, 4, 0]);
});

test("ogni albero vivo dà 1 mana in più a round alla magia del suo campo, fino a 5", () => {
  const f = (bg, cre, count) => ({ bg, animal: 'verde', cre, count });
  Object.assign(g.COMP.A, { name: 'a', fields: [f('rosso', 'albero', 2), f('oro', 'leone', 1)], magic: [{ tid: 'rosso', level: 4 }, { tid: 'oro', level: 5 }] });
  Object.assign(g.COMP.B, { name: 'b', fields: [f('nero', 'leone', 1)], magic: [] });
  g.newGame('x');
  const charge = () => g.state().magic.A.map(m => m.charge);
  assert.deepEqual(charge(), [3, 1]);
  g.alive('A').find(u => u.cre === 'albero').hp = 0;
  g.startRound(2); assert.deepEqual(charge(), [5, 2]);
  g.startRound(3); assert.deepEqual(charge(), [5, 3]);
  assert.equal(g.effSpeed(g.alive('A')[0]), 0);
});

test('attacchi, ritorsioni e magie funzionano anche con le creature al naturale', () => {
  const f = nat => ({ bg: 'rosso', animal: nat ? null : 'verde', nat, cre: 'cavaliere', count: 1 });
  for (const [a, b] of [[true, true], [true, false], [false, true]]) {
    Object.assign(g.COMP.A, { name: 'a', fields: [f(a)], magic: [{ tid: 'rosso', level: 1 }] });
    Object.assign(g.COMP.B, { name: 'b', fields: [f(b)], magic: [{ tid: 'nero', level: 1 }] });
    g.newGame('x');
    const [u] = g.alive('A'), [e] = g.alive('B');
    [u.q, u.r] = [3, 0]; [e.q, e.r] = [4, 0];
    g.doAttack(u, e); g.doAttack(e, u);
    assert.ok(u.hp < u.maxHp && e.hp < e.maxHp);
    assert.ok(g.castSpell('A', 0, e) && g.castSpell('B', 0, u));
  }
});

test('dopo il round 30 vince chi ha più Resistenza in campo', () => {
  for (const [hp, over] of [[14, 'win'], [3, 'lose'], [5, 'draw']]) {
    const { u, m, e } = duel('leone', [0, 0], [8, 8]);
    m.hp = 0; u.hp = hp; e.hp = 5;
    g.startRound(30); assert.equal(g.state().over, null);
    u.hp = hp; e.hp = 5;
    g.startRound(31); assert.equal(g.state().over, over);
  }
});

test('se restano solo torri fuori tiro vince chi ha più Resistenza', () => {
  const squad = { name: 't', fields: [{ bg: 'rosso', animal: 'rosso', cre: 'torre', count: 2 }], magic: [] };
  Object.assign(g.COMP.A, squad); Object.assign(g.COMP.B, structuredClone(squad));
  g.newGame('x');
  assert.equal(g.state().over, 'draw');
  g.state().over = null; g.alive('A')[0].hp = 3; g.startRound(2);
  assert.equal(g.state().over, 'lose');
});

test('nessuna magia domina: tutte tra 40% e 60% di vittorie a ogni livello', () => {
  const { rows } = tournament(g, 200);
  for (const [level, row] of Object.entries(rows)) for (const [spell, pct] of Object.entries(row)) {
    assert.ok(pct >= 40 && pct <= 60, `${level}, ${spell}: ${pct}%`);
  }
});
