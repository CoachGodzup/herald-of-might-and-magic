/* Regole della plancia, provate sul motore vero senza browser, e controllo del bilanciamento. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadGame, MODES } from '../tools/balance.mjs';

const g = loadGame();
const field = (cre, animal = null, bg = 'nero') => ({ cre, animal, bg });
/* Una truppa a testa, messe dove serve; le altre vengono tolte. Al naturale: il colore non cambia nulla. */
function duel(cre, at, foe = 'leone', foeAt = [8, 8], { tint = null, foeTint = null, bg = 'nero' } = {}) {
  g.COMP.A = g.company('a', 'bipartito', [field(cre, tint, bg), field('leone')]);
  g.COMP.B = g.company('b', 'bipartito', [field(foe, foeTint), field('leone')]);
  g.newGame('classico');
  const pick = side => g.state().units.filter(u => u.side === side && !u.tower);
  const [u, mate, ...a] = pick('A'), [e, ...b] = pick('B');
  for (const x of [mate, ...a, ...b]) x.hp = 0;
  [u.q, u.r] = at; [e.q, e.r] = foeAt;
  return { u, mate, e, tower: g.towerOf('B'), own: g.towerOf('A') };
}

test('editor e plancia hanno gli stessi valori di creature, forme, colori, capi e magie', () => {
  const read = f => readFileSync(new URL('../mock/' + f, import.meta.url), 'utf8');
  const [ed, pl] = ['creazione-scudo.html', 'plancia.html'].map(read);
  const spells = s => [...s.matchAll(/spell:(?:'[^']+'|"[^"]+"), effect:'\w+', vals:\[[\d,]+\]/g)].map(m => m[0]);
  const beasts = s => [...s.matchAll(/^ {4}\w+: +\{ name:.*ruolo:.*$/gm)].map(m => m[0].replace(/,$/, '')).filter(l => !l.includes("ruolo:'torre'"));
  const bulk = s => [...s.matchAll(/fields:(\d), figures:(\d), bulk:([\d.]+)/g)].map(m => m[0]);
  const tints = s => s.slice(s.indexOf('const TINT_FX'), s.indexOf('const swayText'));
  assert.ok(tints(ed).length > 400); assert.equal(tints(ed), tints(pl));
  assert.equal(spells(ed).length, 6); assert.equal(beasts(ed).length, 11); assert.equal(bulk(ed).length, 3);
  assert.deepEqual([spells(ed), beasts(ed), bulk(ed)], [spells(pl), beasts(pl), bulk(pl)]);
});

test('ogni figura dello scudo è una truppa, più una torre per squadra', () => {
  for (const [forma, n] of [['semplice', 3], ['bipartito', 4], ['quadripartito', 4]]) {
    const fields = Array.from({ length: g.FORMS[forma].fields }, () => field('leone', 'oro'));
    g.COMP.A = g.COMP.B = g.company('x', forma, fields); g.newGame('classico');
    assert.equal(g.alive('A').length, n); assert.equal(g.alive('B').length, n);
    assert.ok(g.towerOf('A').hp > 0);
    const cells = g.state().units.map(u => u.q + ',' + u.r);
    assert.equal(new Set(cells).size, cells.length);
    assert.ok(g.state().units.every(u => g.inBoard(u.q, u.r) && !g.isWall(u.q, u.r)));
  }
});

test('mappe: giuste per le due squadre, tutte percorribili, uguali a parità di seed', () => {
  const types = new Set();
  for (let i = 0; i < 400; i++) {
    const m = g.makeMap('prova' + i), at = (q, r) => m.cells.get(q + ',' + r), where = `${m.name} prova${i}`;
    types.add(m.type);
    for (const c of m.cells.values()) {
      const t = at(...g.twin(c.q, c.r));
      assert.deepEqual([t.tile, t.wall, t.span, t.road], [c.tile, c.wall, c.span, c.road], where);
      if (c.q < 2 || g.twin(c.q, c.r)[0] < 2) assert.equal(c.wall, null, where + ': schieramento occupato');
      if (c.road || c.span) assert.equal(c.wall, null, where + ': sentiero interrotto');
      if (c.tile === 'acqua') assert.ok(c.wall === 'acqua' || c.span, where);
    }
    const walk = start => { const seen = new Set([start.join()]), todo = [start]; while (todo.length) for (const n of g.neighbors(...todo.pop())) if (at(...n) && !at(...n).wall && !seen.has(n.join())) { seen.add(n.join()); todo.push(n); } return seen; };
    assert.equal(walk([0, 4]).size, [...m.cells.values()].filter(c => !c.wall).length, where + ': esagoni isolati');
    const road = new Set(['0,4']), todo = [[0, 4]];
    while (todo.length) for (const n of g.neighbors(...todo.pop())) if (at(...n)?.road && !road.has(n.join())) { road.add(n.join()); todo.push(n); }
    assert.ok(road.has('8,4'), where + ': il sentiero unisce le torri');
  }
  assert.equal(types.size, Object.keys(g.MAPS).length);
  assert.deepEqual([...g.makeMap('drago').cells], [...g.makeMap('drago').cells]);
  const rocks = [...g.makeMap('classico').cells.values()].filter(c => c.wall).map(c => c.q + ',' + c.r);
  assert.deepEqual(rocks, ['2,3', '5,3', '2,5', '5,5']);
});

test('acqua: ferma chi cammina, non chi vola né i tiri; guado e ponte si attraversano', () => {
  const go = (cre, p) => { const { u } = duel(cre, [2, 8]); Object.assign(g.state().map.cells.get('3,8'), p); return g.reachable(u); };
  const water = { tile: 'acqua', wall: 'acqua', span: null };
  assert.ok(!go('leone', water).has('3,8')); assert.equal(go('leone', water).get('4,8').d, 3, 'a terra si aggira');
  assert.ok(!go('grifone', water).has('3,8')); assert.equal(go('grifone', water).get('4,8').d, 2, 'in volo si scavalca');
  assert.equal(go('leone', { tile: 'acqua', wall: null, span: 'guado' }).get('3,8').d, 1);
  const { u, e } = duel('arciere', [2, 8], 'leone', [4, 8]); Object.assign(g.state().map.cells.get('3,8'), water);
  assert.ok(g.canHit(u, e));
});

test('a terra si percorre tutta la velocità, aggirando rocce e truppe; in volo si passa sopra', () => {
  for (const c of g.ROSTER) {
    const { u } = duel(c, g.CREATURES[c].fly ? [1, 4] : [4, 4]);      // chi vola va oltre il bordo, dal centro
    assert.equal(Math.max(...[...g.reachable(u).values()].map(x => x.d)), g.CREATURES[c].vel, c);
  }
  const wall = cre => { const { u, mate, e } = duel(cre, [1, 3], 'leone', [8, 8]); const r = g.reachable(u).get('3,3'); return r && r.d; };
  assert.equal(wall('grifone'), 2, 'in volo si scavalca la roccia in 2,3');
  assert.equal(wall('leone'), 3, 'a terra la si aggira');
});

test('la truppa colpisce in base a quante creature ha, e ne cadono per la salute persa', () => {
  const { u, e } = duel('cinghiale', [3, 4], 'cinghiale', [4, 4]);
  const C = g.CREATURES.cinghiale, full = g.count(u) * C.forza;
  assert.equal(g.attackPreview(u, e).dmg, full);
  u.hp = C.res * 2 + 1;
  assert.equal(g.count(u), 3);
  assert.equal(g.attackPreview(u, e).dmg, 3 * C.forza);
  const before = e.hp; g.doAttack(u, e);
  assert.equal(e.hp, before - 3 * C.forza);
});

test('risponde chi è sopravvissuto: una volta a round, il cinghiale sempre, mai contro l\'aquila o da lontano', () => {
  const hits = (cre, foe, at = [3, 4]) => {
    const { u, e } = duel(cre, at, foe, [4, 4]); e.maxHp = e.hp = g.CREATURES[foe].res * 50;
    return [1, 2].map(() => { const { ret } = g.attackPreview(u, e); e.retaliated ||= ret > 0; return ret > 0; });
  };
  assert.deepEqual(hits('cavallo', 'leone'), [true, false]);
  assert.deepEqual(hits('cavallo', 'cinghiale'), [true, true]);
  assert.deepEqual(hits('aquila', 'cinghiale'), [false, false]);
  assert.deepEqual(hits('arciere', 'cinghiale', [1, 4]), [false, false]);
});

test('il tiro rispetta gittata e rocce, e da vicino fa metà danni', () => {
  for (const c of ['arciere', 'centauro', 'fuciliere']) {
    const { range, n, forza } = g.CREATURES[c], { u, e } = duel(c, [0, 8]);
    for (let d = 1; d <= 6; d++) { [e.q, e.r] = [d, 8]; assert.equal(g.canHit(u, e), d <= range, `${c} a ${d}`); }
    [e.q, e.r] = [range, 8]; assert.equal(g.attackPreview(u, e).dmg, n * forza);
    [e.q, e.r] = [1, 8]; assert.equal(g.attackPreview(u, e).dmg, Math.round(n * forza / 2));
  }
  const { u, e } = duel('arciere', [1, 3], 'leone', [3, 3]);
  assert.ok(!g.canHit(u, e), 'la roccia in 2,3 ferma il tiro');
});

test('abilità: assalto del leone, lentezza del gigante, benedizione dell\'angelo', () => {
  let { u, e } = duel('leone', [3, 4], 'leone', [4, 4]);
  const still = g.attackPreview(u, e).dmg; u.movedThisTurn = 2;
  assert.equal(g.attackPreview(u, e).dmg, still + g.count(u));
  const t = duel('gigante', [7, 4], 'leone', [4, 4]), base = g.count(t.u) * g.CREATURES.gigante.forza;
  assert.equal(g.attackPreview(t.u, t.tower).dmg, base);
  for (const c of [null, ...Object.keys(g.T)]) for (const k of [null, ...Object.keys(g.CAPI)]) assert.equal(g.statsOf('gigante', c, k).vel, 2, `${c} ${k}`);
  assert.equal(g.attackPreview(t.u, t.tower).ret, 0, 'la torre non risponde');
  const q = duel('aquila', [7, 4], 'leone', [4, 4]);
  assert.equal(g.attackPreview(q.u, q.tower).dmg, Math.round(g.count(q.u) * g.CREATURES.aquila.forza / 2));
  const a = duel('angelo', [3, 4]); Object.assign(a.mate, { q: 4, r: 4, hp: 1 });
  const all = g.state().units.filter(x => x.side === 'A' && x.hp > 0 && !x.tower).length;
  a.u.hp = 5; g.bless(a.u); assert.ok(a.mate.hp > 1 && a.mate.hp <= a.mate.maxHp); assert.equal(all, 2);
  assert.equal(a.u.hp, 5, "l'angelo cura gli altri, non sé stesso");
});

/* Round in cui agisce `who`, mentre l'attaccante colpisce ogni volta che è il suo turno */
function roundsOf(d, who) {
  const seen = []; for (const x of [d.u, d.e]) x.hp = x.maxHp = 9999;
  while (g.state().round < 8) {
    const x = g.state().units.find(x => x.id === g.state().active);
    if (x === who) seen.push(g.state().round);
    if (x === d.u) g.doAttack(d.u, d.e);
    g.endTurn(x);
  }
  return seen.filter(r => r > 1);
}
const alternate = rounds => rounds.length >= 3 && rounds.every((r, i) => !i || r - rounds[i - 1] === 2);

test('fuciliere: dopo lo sparo ricarica, quindi agisce un round sì e uno no', () => {
  const d = duel('fuciliere', [2, 4], 'leone', [4, 4]), seen = roundsOf(d, d.u);
  assert.ok(alternate(seen), seen.join());
});

test('viverna: chi è colpito perde il turno, ma mai due di fila; la torre non si stordisce', () => {
  const d = duel('viverna', [3, 4], 'leone', [4, 4]), seen = roundsOf(d, d.e);
  assert.ok(alternate(seen), seen.join());
  const t = duel('viverna', [7, 4], 'leone', [4, 4]); assert.equal(g.attackPreview(t.u, t.tower).stun, false);
});

test('i mestieri delle creature si leggono nei numeri', () => {
  const C = g.CREATURES, dmg = c => C[c].n * C[c].forza, hp = c => C[c].n * C[c].res;
  assert.ok(C.cinghiale.vel > C.leone.vel && hp('cinghiale') > hp('leone') && dmg('cinghiale') < dmg('leone'), 'cinghiale: veloce, resistente, poco danno');
  assert.ok(dmg('cavallo') > dmg('leone') && hp('cavallo') < hp('leone') && C.cavallo.vel > C.leone.vel, 'cavallo: veloce, fa male, fragile');
  assert.ok(C.gigante.vel === 2 && ['leone', 'cinghiale', 'grifone'].every(c => dmg('gigante') > dmg(c)), 'gigante: lento e forte');
  assert.ok(g.ROSTER.every(c => C[c].vel <= C.aquila.vel) && dmg('aquila') < dmg('grifone') && hp('aquila') < hp('grifone'), 'aquila: la più veloce, poco danno, fragile');
  assert.ok(hp('angelo') > hp('grifone') && dmg('angelo') < dmg('grifone'), 'angelo: tanta difesa, poca offesa');
  assert.ok(C.viverna.vel > C.grifone.vel && dmg('viverna') < dmg('grifone'), 'viverna: veloce, poco danno');
  assert.ok(dmg('arciere') > dmg('centauro') && C.centauro.vel >= 2 * C.arciere.vel, 'arciere forte, centauro mobile');
  assert.ok(dmg('fuciliere') > 1.5 * dmg('arciere'), 'fuciliere: il colpo più forte da lontano');
});

test('colori: un vantaggio e uno svantaggio a testa, gli stessi contro chiunque; al naturale nessuno', () => {
  for (const c of [...g.ROSTER, 'torre']) { const { forza, res, vel } = g.CREATURES[c]; assert.deepEqual(g.statsOf(c, null), { forza, res, vel }); }
  assert.deepEqual(Object.keys(g.TINT_FX).sort(), Object.keys(g.T).sort());
  const pairs = new Set();
  for (const [t, fx] of Object.entries(g.TINT_FX)) {
    const [[up, a], [down, b]] = Object.entries(fx), base = g.statsOf('leone', null), s = g.statsOf('leone', t);
    assert.ok(a > 0 && b < 0 && s[up] > base[up] && s[down] < base[down], t); pairs.add(up + down);
    const dmg = foeTint => { const { u, e } = duel('leone', [3, 4], 'leone', [4, 4], { tint: t, foeTint }); return g.attackPreview(u, e).dmg; };
    assert.equal(new Set([null, ...Object.keys(g.T)].map(dmg)).size, 1, t + ': il danno non dipende dal colore del nemico');
  }
  assert.equal(pairs.size, 6, 'sei colori, sei coppie diverse');
  for (const c of g.ROSTER) assert.ok(g.statsOf(c, 'oro').vel >= 1, c);
});

test('reclute: ogni tre round, dalle figure dello scudo a turno; se la torre è circondata non escono', () => {
  g.COMP.A = g.COMP.B = g.company('x', 'bipartito', [field('cinghiale', 'oro'), field('aquila', null)]); g.newGame('classico');
  const size = () => g.alive('A').length, start = size(), seen = [];
  for (let n = 2; n <= 6; n++) {
    const before = size(); g.startRound(n);
    if (n % g.RECRUIT.every) assert.equal(size(), before); else { assert.equal(size(), before + 1); seen.push(g.alive('A').at(-1)); }
  }
  assert.equal(size(), start + 2);
  assert.deepEqual(seen.map(u => [u.cre, u.tid]), [['cinghiale', 'oro'], ['aquila', null]]);
  for (const u of seen) { assert.equal(g.hexDist(u.q, u.r, 0, 4), 1); assert.ok(g.count(u) < g.CREATURES[u.cre].n / 2); assert.equal(u.hp, u.maxHp); }
  assert.equal(new Set(g.state().units.map(u => u.id)).size, g.state().units.length);
  const free = g.neighbors(0, 4).filter(([q, r]) => g.inBoard(q, r) && !g.state().units.some(u => u.hp > 0 && u.q === q && u.r === r));
  const foes = g.alive('B'); free.forEach(([q, r], i) => Object.assign(foes[i], { q, r, hp: 999 }));
  const n = size(); g.startRound(9); assert.ok(size() <= n);
});

test('la torre tira a inizio round alla truppa più vicina entro 3 esagoni', () => {
  const { u, e } = duel('leone', [1, 0], 'leone', [8, 8]);
  const hp = u.hp; g.startRound(2); assert.equal(u.hp, hp);
  [u.q, u.r] = [5, 4]; g.startRound(3);
  assert.equal(u.hp, hp - g.CREATURES.torre.forza); assert.ok(e.hp > 0);
});

test('si vince abbattendo la torre, eliminando le truppe, o ai punti quando il tempo scade', () => {
  let d = duel('leone', [7, 4], 'leone', [1, 0]);
  d.tower.hp = 1; g.doAttack(d.u, d.tower); assert.equal(g.state().over, 'win'); assert.match(g.state().why, /torre/);
  d = duel('leone', [3, 4], 'leone', [4, 4]);
  d.e.hp = 1; g.doAttack(d.u, d.e); assert.equal(g.state().over, 'win'); assert.match(g.state().why, /truppe/);
  for (const [own, foe, over] of [[60, 20, 'win'], [10, 20, 'lose']]) {
    d = duel('leone', [1, 0], 'leone', [7, 8]); d.own.hp = own; d.tower.hp = foe;
    g.startRound(g.MAX_ROUNDS); assert.equal(g.state().over, null);
    g.startRound(g.MAX_ROUNDS + 1); assert.equal(g.state().over, over);
  }
});

test('capo: un vantaggio pagato in salute, per tutte le truppe e mai per la torre', () => {
  const withCapo = (capo, cre = 'leone', at = [3, 4], foeAt = [4, 4]) => { const d = duel(cre, at, 'leone', foeAt); g.COMP.A.capo = capo; return d; };
  for (const [k, K] of Object.entries(g.CAPI)) {
    assert.ok(K.text && K.name, k);
    for (const c of g.ROSTER) assert.ok(Math.abs(g.statsOf(c, null, k).res - g.CREATURES[c].res * (100 - g.CAPO_COSTO) / 100) < 1e-9, c + ' ' + k);
    assert.deepEqual(g.statsOf('torre', null, k), g.statsOf('torre', null));
  }
  assert.equal(g.statsOf('leone', null, 'spada').forza, g.CREATURES.leone.forza + 1);
  assert.equal(g.statsOf('arciere', null, 'spada').forza, g.CREATURES.arciere.forza, 'la spada non serve a chi tira');
  assert.equal(g.statsOf('aquila', null, 'spada').forza, g.CREATURES.aquila.forza + 1, 'anche alle aquile');
  assert.equal(g.statsOf('aquila', null, 'aquila').forza, g.CREATURES.aquila.forza, "l'impeto del capo d'aquila non vale per le aquile");
  for (const c of g.ROSTER) assert.ok(Math.abs(g.statsOf(c, null, 'arco').forza - g.CREATURES[c].forza * (g.CREATURES[c].range ? 1 + g.CAPI.arco.mira / 100 : 1)) < 1e-9, c + ': l\'arco serve solo a chi tira');
  assert.equal(g.statsOf('leone', null, 'aquila').vel, g.CREATURES.leone.vel + 1);
  for (const c of g.ROSTER) for (const t of [null, ...Object.keys(g.T)]) assert.ok(g.statsOf(c, t, 'aquila').vel <= Math.max(6, g.statsOf(c, t).vel), `${c} ${t}: mai oltre 6`);

  let d = withCapo('croce', 'leone', [1, 8], [8, 0]); d.u.hp = 20; g.startRound(2);
  assert.equal(d.u.hp, 20 + g.CAPI.croce.rigenera); d.u.hp = d.u.maxHp; g.startRound(3); assert.equal(d.u.hp, d.u.maxHp);

  d = withCapo('giglio', 'leone', [1, 8], [8, 0]); const S = g.state(); S.mana.A = S.mana.B = 0; g.startRound(2);
  assert.deepEqual([S.mana.A, S.mana.B], [2, 1]); for (let n = 3; n < 9; n++) g.startRound(n); assert.equal(S.mana.A, g.MANA.max);

  d = withCapo('cannone'); const [near, far] = g.state().units.filter(x => x.side === 'B' && !x.tower && x !== d.e);
  Object.assign(near, { q: 5, r: 4, hp: 60 }); Object.assign(far, { q: 7, r: 4, hp: 60 });
  const tower = d.tower.hp, p = g.attackPreview(d.u, d.e); g.doAttack(d.u, d.e);
  assert.equal(near.hp, 60 - Math.round(p.dmg * g.CAPI.cannone.scoppio)); assert.equal(far.hp, 60); assert.equal(d.tower.hp, tower);

  const size = () => g.state().units.filter(x => x.side === 'A').length;
  for (const [capo, every] of [[null, g.RECRUIT.every], ['api', g.CAPI.api.ogni]]) {
    withCapo(capo, 'leone', [1, 0], [8, 8]);
    for (let n = 2; n <= 4; n++) { const before = size(); g.startRound(n); assert.equal(size() - before, n % every ? 0 : 1, `${capo} round ${n}`); }
  }
  const recruit = capo => { withCapo(capo, 'leone', [1, 0], [8, 8]); g.startRound(3); return g.state().units.filter(x => x.side === 'A').at(-1); };
  const plain = recruit('giglio'), vet = recruit('corona');
  assert.ok(vet.vet && !plain.vet); assert.equal(vet.n, plain.n); assert.ok(vet.forza > plain.forza * 1.2 && vet.hp > plain.hp * 1.2);
});

test('la torre cura a inizio round solo le truppe amiche accanto, senza superare il massimo', () => {
  const { u, e, own } = duel('leone', [1, 4], 'leone', [8, 0]);
  assert.equal(g.hexDist(u.q, u.r, own.q, own.r), 1);
  u.hp = 20; e.hp = 20; g.startRound(2); assert.deepEqual([u.hp, e.hp], [20 + g.TOWER_HEAL, 20]);
  u.hp = u.maxHp - 1; g.startRound(3); assert.equal(u.hp, u.maxHp);
  [u.q, u.r] = [2, 4]; u.hp = 20; g.startRound(4); assert.equal(u.hp, 20);
});

test('mana: +1 a round, una magia a round, il costo è lo stesso per tutte', () => {
  const { u, e } = duel('leone', [3, 4], 'leone', [5, 4], { bg: 'rosso' }), S = g.state();
  const i = S.magic.A.findIndex(m => m.tid === 'rosso');
  assert.equal(S.mana.A, 1); assert.ok(!g.castSpell('A', i, e), 'al primo round non basta');
  g.startRound(2); assert.ok(g.castSpell('A', i, e)); assert.equal(S.mana.A, 2 - g.MANA.cost);
  S.mana.A = 4; assert.ok(!g.castSpell('A', i, e), 'già lanciata in questo round');
  for (let n = 3; n < 12; n++) g.startRound(n);
  assert.equal(S.mana.A, g.MANA.max); assert.ok(u.hp > 0);
});

test('la forza della magia dipende da quanto scudo occupa lo sfondo', () => {
  const levels = (forma, bgs) => g.company('x', forma, bgs.map(b => field('leone', null, b))).magic.map(m => [m.tid, m.level]);
  assert.deepEqual(levels('semplice', ['rosso']), [['rosso', 3]]);
  assert.deepEqual(levels('bipartito', ['rosso', 'oro']), [['rosso', 2], ['oro', 2]]);
  assert.deepEqual(levels('bipartito', ['rosso', 'rosso']), [['rosso', 3]]);
  assert.deepEqual(levels('quadripartito', ['rosso', 'oro', 'rosso', 'nero']), [['rosso', 2], ['oro', 1], ['nero', 1]]);
  for (const t of Object.values(g.T)) assert.ok(t.vals.length === 3 && t.vals[0] < t.vals[1] && t.vals[1] < t.vals[2], t.spell);
});

test('le magie toccano solo le truppe; le cure riportano i caduti ma non oltre il numero di partenza', () => {
  for (const bg of Object.keys(g.T)) {
    const { u, e } = duel('leone', [5, 4], 'leone', [7, 4], { bg }), S = g.state(), i = S.magic.A.findIndex(m => m.tid === bg);
    u.hp = 10; S.mana.A = 4;
    const targets = g.spellTargets('A', i);
    assert.ok(targets.size && ![...targets.keys()].some(id => S.units.find(x => x.id === id).tower), bg);
    assert.ok(g.castSpell('A', i, g.T[bg].effect === 'danno' ? e : u), bg);
    if (g.T[bg].effect === 'cura') { assert.ok(g.count(u) > 2); for (let k = 0; k < 9; k++) { S.mana.A = 4; S.cast.A = false; if (u.hp < u.maxHp) g.castSpell('A', i, u); } assert.equal(u.hp, u.maxHp); }
  }
});

test('nessuno scudo veloce tutto uguale vince di corsa alla torre', () => {
  for (const [c, row] of Object.entries(MODES.scudi(g, 100, ['aquila', 'cavallo', 'grifone', 'angelo', 'viverna'], ['azzurro', 'argento'])))
    for (const [t, pct] of Object.entries(row)) assert.ok(pct <= 68, `tre truppe di ${c} ${t}: ${pct}%`);
});

test('bilanciamento: ogni capo vale il suo prezzo; aquile con la spada e giganti a velocità 2 sono forti di proposito', () => {
  for (const [k, r] of Object.entries(MODES.capi(g, 160).table)) assert.ok(r.media >= 38 && r.media <= 62, `capo ${k}: ${r.media}%`);
  for (const r of MODES.assalti(g, 160, ['aquila', 'cavallo', 'grifone', 'angelo'], ['azzurro', 'argento'], ['aquila'])) assert.ok(r.pct <= 80, `${r.cre} ${r.colore} con ${r.capo}: ${r.pct}%`);
  for (const r of MODES.assalti(g, 160, ['cavallo', 'grifone', 'angelo'], ['azzurro', 'argento'], ['spada'])) assert.ok(r.pct <= 80, `${r.cre} ${r.colore} con ${r.capo}: ${r.pct}%`);
});

test('bilanciamento: creature, forme, stili e magie restano vicini alla parità, e le partite finiscono', () => {
  const inside = (table, lo, hi, what) => { for (const [k, r] of Object.entries(table)) assert.ok(r.media >= lo && r.media <= hi, `${what} ${k}: ${r.media}%`); };
  const c = MODES.creature(g, 100);
  inside(Object.fromEntries(Object.entries(c.table).filter(([k]) => k !== 'gigante')), 38, 62, 'creatura');
  assert.ok(c.table.gigante.media >= 62 && c.table.gigante.media <= 75, `gigante a velocità 2: ${c.table.gigante.media}%`);
  assert.ok(parseFloat(c.stats.torre) > 35, `la torre decide solo il ${c.stats.torre}`);
  assert.ok(parseFloat(c.stats.tempo) < 4, `tempo scaduto ${c.stats.tempo}`);
  inside(MODES.colori(g, 300).table, 36, 64, 'colore');
  inside(MODES.forme(g, 400).table, 38, 62, 'forma');
  inside(MODES.stili(g, 400).table, 36, 64, 'stile');
  for (const [l, r] of Object.entries(MODES.magie(g, 120))) inside(r.table, 38, 62, 'magia di livello ' + l);
});
