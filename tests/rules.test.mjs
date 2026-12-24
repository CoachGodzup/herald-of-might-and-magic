/* Regole (src/core, senza browser) e mosse nella pagina della battaglia. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch, pageUrl } from './browser.mjs';
import { g, play, squad, newStats, random } from '../tools/balance.mjs';

const f = cre => ({ bg: 'oro', animal: null, nat: true, cre });
const FAR = [
  [0, 0],
  [0, 8],
  [8, 0],
  [8, 8]
];
/* Una pedina per parte dove serve, le altre via dal centro. Mappa 'classico': rocce in (2,3), (5,3), (5,5), (2,5). */
function duel(a, at, b, foeAt) {
  g.COMP.A = g.company('a', 'quadripartito', [a, 'leone', 'leone', 'leone'].map(f));
  g.COMP.B = g.company('b', 'quadripartito', [b, 'leone', 'leone', 'leone'].map(f));
  const S = g.newGame('classico');
  S.units = S.units.filter(x => x.tower || x.id % 2);
  g.startRound(1); // una pedina per figura basta
  const [u, u2, u3, , e, e2, e3, e4] = S.units;
  [
    [u2, 0],
    [u3, 1],
    [S.units[3], 1],
    [e2, 2],
    [e3, 3],
    [e4, 3]
  ].forEach(([x, i], k) => Object.assign(x, { q: Math.abs(FAR[i][0] - (k > 1 ? k % 2 : 0)), r: FAR[i][1] }));
  Object.assign(u, { q: at[0], r: at[1] });
  Object.assign(e, { q: foeAt[0], r: foeAt[1] });
  S.turn = 'A';
  g.select(u);
  return { S, u, e, e2 };
}

test('una pedina ferita colpisce forte come prima', () => {
  const { u, e } = duel('leone', [3, 4], 'cinghiale', [4, 4]);
  u.hp = 1;
  assert.equal(g.outcome(u, e).dmg, 2);
  u.moved = 2;
  assert.equal(g.outcome(u, e).dmg, 3);
});

test('spinta: sposta, toglie la risposta, e contro una roccia o una pedina costa un cuore', () => {
  let d = duel('cinghiale', [2, 4], 'leone', [3, 4]);
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.q, d.e.r, d.e.hp, d.u.hp], [4, 4, 3, 6]);
  d = duel('cinghiale', [3, 3], 'leone', [4, 3]);
  g.attack(d.u, d.e); // dietro c'è la roccia (5,3)
  assert.deepEqual([d.e.q, d.e.hp, d.u.hp], [4, 2, 4], 'resta lì, quindi risponde');
  d = duel('cinghiale', [2, 4], 'leone', [3, 4]);
  Object.assign(d.e2, { q: 4, r: 4 });
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.q, d.e.hp, d.e2.hp], [3, 2, 3]);
  d = duel('gigante', [2, 4], 'leone', [3, 4]);
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.q, d.e.hp], [5, 1]);
  d = duel('cinghiale', [2, 4], 'gigante', [3, 4]);
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.q, d.u.hp], [3, 3], 'il gigante non si sposta');
  d = duel('cavallo', [2, 4], 'leone', [3, 4]);
  assert.equal(g.outcome(d.u, d.e).land, null);
  d.u.moved = 2;
  assert.deepEqual(g.outcome(d.u, d.e).land, { q: 4, r: 4 });
});

test('la spinta va sempre dalla parte opposta a chi colpisce, in tutte e sei le direzioni', () => {
  for (const [cre, k] of [
    ['cinghiale', 1],
    ['gigante', 2]
  ])
    for (const at of [
      [4, 4],
      [4, 3]
    ])
      for (const from of g.neighbors(...at)) {
        const d = duel(cre, from, 'angelo', at);
        for (const c of d.S.map.cells.values()) c.wall = null;
        const a = g.hexCenter(...from),
          b = g.hexCenter(...at),
          { land } = g.outcome(d.u, d.e),
          l = g.hexCenter(land.q, land.r);
        assert.ok(
          Math.abs(l.x - b.x - k * (b.x - a.x)) < 0.1 && Math.abs(l.y - b.y - k * (b.y - a.y)) < 0.1,
          `${cre} da ${from} a ${at}`
        );
      }
});

test('bordo: nel vuoto si cade, contro il muro si perde 1', () => {
  for (const [edge, fall] of [
    ['vuoto', true],
    ['muro', false]
  ]) {
    const d = duel('cinghiale', [1, 2], 'leone', [0, 2]);
    d.S.map.edge = edge;
    const o = g.attack(d.u, d.e);
    assert.equal(o.fall, fall);
    assert.equal(d.e.hp, fall ? 0 : 2, edge);
  }
});

test('reclute a salute piena; con la corona tutte le pedine guadagnano più salute massima a ogni recluta', () => {
  g.COMP.A = g.company('a', 'bipartito', ['leone', 'leone'].map(f), 'corona');
  g.COMP.B = g.company('b', 'bipartito', ['leone', 'leone'].map(f));
  g.newGame('classico');
  g.startRound(1);
  const before = g.alive('A').map(u => u.maxHp);
  g.startRound(3);
  const r = g.alive('A').at(-1);
  assert.ok(r.recruit && r.hp === r.maxHp);
  assert.deepEqual(
    g
      .alive('A')
      .slice(0, before.length)
      .map(u => [u.maxHp, u.hp]),
    before.map(h => [h + g.CAPI.corona.rinforzo, h + g.CAPI.corona.rinforzo])
  );
});

test('tempio: chi ci sta a inizio round recupera 2; torre di guardia: +1 danno a chi tira da lì', () => {
  const { S, u } = duel('leone', [3, 4], 'leone', [8, 8]);
  S.map.cells.get('3,4').site = 'tempio';
  u.hp = 1;
  g.startRound(2);
  assert.equal(u.hp, 3);
  g.COMP.A = g.company('a', 'quadripartito', ['arciere', 'leone', 'leone', 'leone'].map(f));
  g.COMP.B = g.company('b', 'quadripartito', ['leone', 'leone', 'leone', 'leone'].map(f));
  const T = g.newGame('classico');
  g.startRound(1);
  const [a, , , , b] = T.units;
  Object.assign(a, { q: 3, r: 4 });
  Object.assign(b, { q: 6, r: 4 });
  const plain = g.outcome(a, b).dmg;
  T.map.cells.get('3,4').site = 'vedetta';
  assert.equal(g.outcome(a, b).dmg, plain + 1);
  Object.assign(b, { q: 4, r: 4 });
  assert.equal(g.outcome(a, b).dmg, g.outcome({ ...a, q: 3, r: 5 }, b).dmg, 'da vicino la torre di guardia non conta');
});

test('aquila: danno doppio contro le torri', () => {
  const { u } = duel('aquila', [1, 4], 'leone', [8, 8]),
    tower = g.towerOf('B');
  Object.assign(u, { q: tower.q - 1, r: tower.r });
  assert.equal(g.outcome(u, tower).dmg, 2 * u.danno);
});

test('gli oggetti in più della plancia (tools/build-scenery-campioni.py) ci sono tutti', () => {
  const scenery = JSON.parse(readFileSync(new URL('../assets/kenney/scenery-campioni.json', import.meta.url), 'utf8'));
  assert.deepEqual(Object.keys(scenery).sort(), ['cactus', 'cipresso', 'cristallo', 'pino', 'tempio', 'vedetta']);
});

test('acqua: chi cammina è eliminato, chi vola si ferma sulla riva', () => {
  for (const [cre, dead] of [
    ['leone', true],
    ['grifone', false]
  ]) {
    const d = duel('cinghiale', [2, 4], cre, [3, 4]);
    d.S.map.cells.get('4,4').wall = 'acqua';
    const o = g.attack(d.u, d.e);
    assert.equal(o.drown, dead);
    assert.equal(d.e.hp, dead ? 0 : 2);
    assert.equal(d.e.q, dead ? 4 : 3);
  }
});

test('grifone: spinge di 1 come gli altri, senza scegliere dove, e vola di 4 esagoni', () => {
  const d = duel('grifone', [3, 4], 'leone', [4, 4]);
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.q, d.e.r], [5, 4]);
  const x = duel('grifone', [3, 4], 'gigante', [4, 4]);
  g.attack(x.u, x.e);
  assert.deepEqual([x.e.q, x.e.r], [4, 4]);
  assert.equal(g.CREATURES.grifone.vel, 4);
  assert.equal(Math.max(...[...g.reachable(x.u).values()].map(v => v.d)), 4, 'come il cavallo (4)');
});

test("capo d'aquila: più passi a tutti, giganti compresi, mai alla torre", () => {
  g.COMP.A = g.company('a', 'bipartito', [f('gigante'), f('leone')], 'aquila');
  g.COMP.B = g.company('b', 'bipartito', [f('leone'), f('leone')]);
  g.newGame('classico');
  g.startRound(1);
  const vel = cre => g.alive('A').find(u => u.cre === cre).vel;
  assert.equal(vel('leone'), g.CREATURES.leone.vel + g.CAPI.aquila.passi);
  assert.equal(g.CREATURES.gigante.vel, 2);
  assert.equal(g.CAPI.aquila.passiLento, 2);
  assert.equal(vel('gigante'), g.CREATURES.gigante.vel + g.CAPI.aquila.passiLento);
  assert.equal(g.towerOf('A').vel, 0, 'la torre non si muove');
  const d = duel('cinghiale', [2, 4], 'gigante', [3, 4]);
  g.COMP.A.capo = 'aquila';
  assert.equal(g.outcome(d.u, d.e).land, null, 'il gigante resta fermo: il capo non lo fa spostare');
});

test('nuovi capi: impeto, zanne, sfondamento, preda e scaglie', () => {
  let d = duel('angelo', [3, 4], 'leone', [4, 4]);
  g.COMP.A.capo = 'leone';
  d.u.moved = 1;
  assert.equal(g.outcome(d.u, d.e).dmg, 1);
  d.u.moved = 2;
  assert.equal(g.outcome(d.u, d.e).dmg, 2, 'Impeto: +1 dopo almeno 2 passi');
  assert.equal(g.outcome(d.u, d.e).ret, 2, 'Impeto non vale in risposta');

  d = duel('leone', [3, 4], 'cinghiale', [4, 4]);
  g.COMP.B.capo = 'cinghiale';
  assert.equal(g.outcome(d.u, d.e).ret, 2, 'Zanne: la risposta del cinghiale fa +1');

  d = duel('cinghiale', [2, 4], 'leone', [3, 4]);
  g.COMP.A.capo = 'gigante';
  assert.deepEqual(g.outcome(d.u, d.e).land, { q: 5, r: 4 }, 'Sfondamento: spinta di 2 invece di 1');

  d = duel('leone', [3, 4], 'leone', [4, 4]);
  g.COMP.A.capo = 'lupo';
  d.u.hp = 2;
  d.e.hp = 2;
  g.attack(d.u, d.e);
  assert.deepEqual([d.e.hp, d.u.hp], [0, 3], 'Preda: chi abbatte recupera 1 salute');

  d = duel('arciere', [2, 4], 'leone', [6, 4]);
  g.COMP.B.capo = 'viverna';
  assert.equal(g.outcome(d.u, d.e).dmg, 1, 'Scaglie: da 4 esagoni −1 danno');
  Object.assign(d.e, { q: 4, r: 4 });
  assert.equal(g.outcome(d.u, d.e).dmg, 2, 'da 2 esagoni nessun malus');
});

test('gigante: terremoto quando si muove, una volta per turno, e non si torna indietro', () => {
  const { u, e } = duel('gigante', [2, 4], 'leone', [4, 4]);
  g.move(u, 3, 4, 1);
  assert.equal(e.hp, 3, "il leone accanto alla casella d'arrivo perde 1");
  assert.equal(u.stomped, true);
  assert.ok(!g.undo(u), 'dopo il terremoto non si torna indietro');
  const still = duel('gigante', [3, 4], 'leone', [4, 4]);
  g.move(still.u, 3, 4, 0);
  assert.equal(still.e.hp, 4, 'restando fermo non scuote');
  const tower = duel('gigante', [6, 4], 'leone', [8, 8]),
    T = g.towerOf('B');
  g.move(tower.u, 7, 4, 1);
  assert.equal(T.hp, 11, "anche la torre accanto alla casella d'arrivo perde 1");
});

test('colori della figura: +1/−1 su danno, salute, passi, minimo 1; il gigante ignora i colori di velocità', () => {
  const one = (cre, animal, nat = false) => {
    g.COMP.A = g.company('a', 'quadripartito', [f('leone'), f('leone'), f('leone'), f('leone')]);
    g.COMP.A.fields[0] = { bg: 'oro', cre, animal: nat ? null : animal, nat };
    g.COMP.B = g.company('b', 'quadripartito', [f('leone'), f('leone'), f('leone'), f('leone')]);
    g.newGame('classico');
    g.startRound(1);
    return g.alive('A')[0];
  };
  const stat = u => [u.hp, u.danno, u.vicino, u.vel, u.lama];
  assert.deepEqual(stat(one('leone', null, true)), [4, 2, 2, 4, 0], 'al naturale');
  assert.deepEqual(stat(one('leone', 'rosso')), [3, 2, 2, 4, 1]);
  assert.deepEqual(stat(one('leone', 'verde')), [5, 1, 1, 4, 0]);
  assert.deepEqual(stat(one('leone', 'nero')), [3, 3, 3, 3, 0]);
  assert.deepEqual(stat(one('leone', 'oro')), [5, 2, 2, 2, 0]);
  assert.deepEqual(stat(one('leone', 'azzurro')), [4, 1, 1, 6, 0]);
  assert.deepEqual(stat(one('leone', 'argento')), [3, 2, 2, 6, 0]);
  assert.deepEqual(stat(one('cinghiale', 'verde')), [7, 1, 1, 5, 0], 'il danno non scende sotto 1');
  assert.deepEqual(stat(one('gigante', 'oro')), [5, 3, 3, 2, 0], 'il gigante ignora un colore lento');
  assert.deepEqual(stat(one('gigante', 'rosso')), [4, 3, 3, 2, 1]);
  assert.deepEqual(stat(one('gigante', 'verde')), [6, 2, 2, 2, 0]);
  assert.deepEqual(stat(one('gigante', 'azzurro')), [5, 2, 2, 3, 0], 'azzurro: metà del bonus passi, −1 danno');
  assert.deepEqual(stat(one('gigante', 'argento')), [4, 3, 3, 3, 0], 'argento: metà del bonus passi, −1 salute');
});

test('ogni figura mette in campo due pedine: otto a testa, sei con lo scudo semplice', () => {
  for (const [forma, n] of [
    ['semplice', 6],
    ['bipartito', 8],
    ['quadripartito', 8]
  ]) {
    g.COMP.A = g.company('a', forma, ['leone', 'aquila', 'angelo', 'arciere'].slice(0, g.FORMS[forma].fields).map(f));
    g.COMP.B = g.COMP.A;
    g.newGame('classico');
    for (const s of ['A', 'B']) assert.equal(g.alive(s).length, n);
  }
});

test('aquila: nessuna risposta, distrae per tutto il round e ha sempre 3 passi per scappare', () => {
  const { S, u, e } = duel('aquila', [3, 4], 'leone', [4, 4]),
    friend = S.units[1];
  u.moved = 6;
  g.attack(u, e);
  assert.equal(u.hp, 4);
  assert.equal(Math.max(...[...g.reachable(u).values()].map(x => x.d)), 3);
  Object.assign(friend, { q: 4, r: 5 });
  assert.equal(g.hexDist(4, 5, 4, 4), 1);
  assert.equal(g.outcome(friend, e).ret, 0);
  g.startRound(2);
  e.hp = 5;
  assert.equal(g.outcome(friend, e).ret, 2);
});

test('viverna: pietrifica fino a 2 esagoni, e chi è di pietra non risponde', () => {
  const { S, u, e } = duel('viverna', [2, 4], 'leone', [4, 4]),
    friend = S.units[1];
  assert.ok(g.canHit(u, e));
  e.q = 5;
  assert.ok(!g.canHit(u, e));
  e.q = 4;
  g.attack(u, e);
  assert.ok(g.isStone(e));
  assert.deepEqual([e.hp, u.hp], [3, 4]);
  Object.assign(friend, { q: 3, r: 4 });
  assert.equal(g.outcome(friend, e).ret, 0);
});

test('pietra e ricarica tolgono una mossa, mai due di fila', () => {
  const d = duel('viverna', [3, 4], 'leone', [4, 4]);
  g.attack(d.u, d.e);
  assert.ok(d.e.done && !d.e.stunned, 'doveva ancora muovere: perde questa mossa');
  assert.equal(g.outcome(d.u, d.e).stun, false);
  g.startRound(2);
  assert.ok(!d.e.done);
  const x = duel('fuciliere', [2, 4], 'leone', [4, 4]);
  g.attack(x.u, x.e);
  g.startRound(2);
  assert.ok(x.u.done);
  g.startRound(3);
  assert.ok(!x.u.done);
});

test('le squadre si alternano, e chi ha più pedine gioca le ultime di fila', () => {
  const { S, u } = duel('leone', [3, 4], 'leone', [6, 4]);
  g.endMove(u);
  assert.equal(S.turn, 'B');
  for (const e of g.ready('B').slice(1)) e.done = true;
  const last = g.ready('B')[0];
  g.select(last);
  g.endMove(last);
  assert.equal(S.turn, 'A');
  const a = g.ready('A')[0];
  g.select(a);
  g.endMove(a);
  assert.equal(S.turn, 'A');
});

test('tornare indietro è possibile solo prima di colpire', () => {
  const { u, e } = duel('leone', [3, 4], 'leone', [5, 4]);
  g.move(u, 4, 4, 1);
  assert.ok(g.undo(u));
  assert.deepEqual([u.q, u.moved], [3, 0]);
  g.move(u, 4, 4, 1);
  g.attack(u, e);
  assert.ok(!g.undo(u));
});

test('senza movimento, bersagli né magie una pedina non ha più azioni', () => {
  const d = duel('leone', [3, 4], 'leone', [8, 8]);
  assert.equal(g.canAct(d.u), true);
  d.u.moved = d.u.vel;
  assert.equal(g.canAct(d.u), false, 'movimento esaurito, nessuno da colpire, mana insufficiente');
  d.e.q = 4;
  d.e.r = 4;
  assert.equal(g.canAct(d.u), true, 'con un bersaglio alla portata può ancora attaccare');
});

test('cento partite tra IA finiscono, quasi mai a tempo', () => {
  const rnd = random(3),
    st = newStats(),
    forms = Object.keys(g.FORMS);
  for (let k = 0; k < 100; k++) play(squad(rnd, rnd.of(forms)), squad(rnd, rnd.of(forms)), 't' + k, st);
  assert.ok(st.tempo <= 4, `${st.tempo} a tempo`);
});

test('mappe: giuste per le due squadre, tutte percorribili, uguali a parità di seed', () => {
  const twin = (q, r) => [g.COLS - 1 - (r & 1) - q, g.ROWS - 1 - r];
  const types = new Set();
  for (let i = 0; i < 400; i++) {
    const m = g.makeMap('prova' + i),
      at = (q, r) => m.cells.get(q + ',' + r),
      where = `${m.name} prova${i}`;
    types.add(m.type);
    for (const c of m.cells.values()) {
      const t = at(...twin(c.q, c.r));
      assert.deepEqual([t.tile, t.wall, t.span, t.road], [c.tile, c.wall, c.span, c.road], where);
      if (c.q < 2 || twin(c.q, c.r)[0] < 2) assert.equal(c.wall, null, where + ': schieramento occupato');
      if (c.road || c.span) assert.equal(c.wall, null, where + ': sentiero interrotto');
      if (c.tile === 'acqua') assert.ok(c.wall === 'acqua' || c.span, where);
    }
    const walk = (start, ok) => {
      const seen = new Set([start.join()]),
        todo = [start];
      while (todo.length)
        for (const n of g.neighbors(...todo.pop()))
          if (at(...n) && ok(at(...n)) && !seen.has(n.join())) {
            seen.add(n.join());
            todo.push(n);
          }
      return seen;
    };
    assert.equal(
      walk([0, 4], c => !c.wall).size,
      [...m.cells.values()].filter(c => !c.wall).length,
      where + ': esagoni isolati'
    );
    assert.ok(walk([0, 4], c => c.road).has('8,4'), where + ': il sentiero unisce le torri');
  }
  assert.equal(types.size, 7, 'escono tutti i tipi di mappa');
  assert.deepEqual([...g.makeMap('drago').cells], [...g.makeMap('drago').cells]);
  const rocks = [...g.makeMap('classico').cells.values()].filter(c => c.wall).map(c => c.q + ',' + c.r);
  assert.deepEqual(rocks.sort(), ['2,3', '2,5', '2,7', '3,1', '4,7', '5,1', '5,3', '5,5']);
});

test('a terra si percorre tutta la velocità; in volo si passa sopra le rocce', () => {
  for (const c of g.ROSTER) {
    const { u } = duel(c, g.CREATURES[c].fly ? [1, 4] : [4, 4], 'leone', [8, 6]);
    assert.equal(Math.max(...[...g.reachable(u).values()].map(x => x.d)), u.vel, c);
  }
  const to33 = cre => g.reachable(duel(cre, [1, 3], 'leone', [8, 6]).u).get('3,3')?.d;
  assert.equal(to33('grifone'), 2, 'in volo si scavalca la roccia in 2,3');
  assert.equal(to33('leone'), 3, 'a terra la si aggira');
});

test('il tiro rispetta la gittata, e le rocce lo fermano', () => {
  for (const c of ['arciere', 'centauro', 'fuciliere']) {
    const { u, e } = duel(c, [0, 6], 'leone', [8, 6]);
    for (let d = 1; d <= 6; d++) {
      e.q = d;
      assert.equal(g.canHit(u, e), d <= g.CREATURES[c].range, `${c} a ${d}`);
    }
  }
  const { u, e } = duel('arciere', [1, 3], 'leone', [3, 3]);
  assert.equal(g.canHit(u, e), false, 'la roccia in 2,3 ferma il tiro');
});

test('a inizio round la torre tira al nemico più vicino e cura solo gli amici accanto', () => {
  const { u, e } = duel('leone', [1, 4], 'leone', [2, 4]);
  u.hp = 1;
  g.startRound(2);
  assert.equal(u.hp, 2);
  assert.equal(e.hp, e.maxHp - g.CREATURES.torre.danno);
});

test('la torre circondata non manda reclute', () => {
  const { S } = duel('leone', [8, 6], 'leone', [8, 2]),
    t = g.towerOf('A');
  for (const [q, r] of g.neighbors(t.q, t.r)) if (g.inBoard(q, r)) S.map.cells.get(q + ',' + r).wall = 'roccia';
  const before = g.alive('A').length;
  g.startRound(3);
  assert.equal(g.alive('A').length, before);
});

test('si vince abbattendo la torre, eliminando le pedine, o resistendo meglio quando il tempo scade', () => {
  let d = duel('leone', [7, 4], 'leone', [1, 0]);
  const tower = g.towerOf('B');
  tower.hp = 1;
  g.attack(d.u, tower);
  assert.equal(d.S.over, 'win');
  assert.match(d.S.why, /torre/i);
  d = duel('leone', [3, 4], 'leone', [4, 4]);
  for (const x of g.alive('B')) if (x !== d.e) x.hp = 0;
  d.e.hp = 1;
  g.attack(d.u, d.e);
  assert.equal(d.S.over, 'win');
  for (const [own, foe, over] of [
    [12, 3, 'win'],
    [3, 12, 'lose']
  ]) {
    d = duel('leone', [3, 0], 'leone', [5, 8]);
    g.towerOf('A').hp = own;
    g.towerOf('B').hp = foe;
    g.startRound(g.MAX_ROUNDS + 1);
    assert.equal(d.S.over, over);
  }
});

/* ---------- Pagina ---------- */
let chrome;
before(async () => {
  chrome = await launch();
});
after(() => chrome.close());
const shield = (cres, nome) =>
  Buffer.from(
    JSON.stringify({
      forma: 'quadripartito',
      nome,
      campi: cres.map((cre, i) => ({
        cre,
        animale: null,
        nat: true,
        sfondo: ['rosso', 'azzurro', 'oro', 'argento'][i]
      }))
    })
  ).toString('base64url');
const hex = (q, r) => `.hex[data-q="${q}"][data-r="${r}"]`;
const shot = (p, n) => (process.env.SHOTS ? p.screenshot(`${process.env.SHOTS}/${n}.png`) : null);
const tap = (p, q, r) =>
  p.eval(s => document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true })), hex(q, r));
const unit = (p, id) =>
  p.eval(i => {
    const { q, r, hp, done } = window.herald.rules.unitById(i);
    return { q, r, hp, done };
  }, id);

test('in due: scelta della pedina, anteprima della spinta e colpo', async () => {
  const p = await chrome.newPage();
  await p.goto(
    pageUrl(
      'battle.html',
      `#stemma=${shield(['cinghiale', 'gigante', 'grifone', 'arciere'], 'Uno')}&stemma2=${shield(['leone', 'viverna', 'aquila', 'angelo'], 'Due')}&seed=classico`
    )
  );
  await p.eval(() => {
    const C = window.herald.rules,
      put = (id, q, r) => Object.assign(C.unitById(id), { q, r });
    put(1, 3, 3);
    put(9, 4, 3);
    put(5, 3, 6);
    put(11, 4, 6);
  });
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  const turn = await p.eval(() => document.querySelector('.turno').textContent);
  assert.equal(turn, 'Squadra 1');
  await tap(p, 3, 3);
  await p.hover('#btnNew, #zoomIn');
  await p.hover(hex(4, 3));
  await p.settle();
  assert.match(
    await p.eval(() => document.getElementById('hintbar').textContent),
    /perde 2 di salute, urta la roccia, risponde: −2/
  );
  await shot(p, 'spinta');
  await p.click(hex(4, 3));
  assert.equal((await unit(p, 9)).hp, 2);
  assert.deepEqual(await unit(p, 1), { q: 3, r: 3, hp: 4, done: true });
  assert.match(await p.eval(() => document.querySelector('.turno').textContent), /2/);
  await new Promise(r => setTimeout(r, 400));
  await tap(p, 4, 3);
  await p.key(' ');
  await new Promise(r => setTimeout(r, 400));
  await tap(p, 3, 6);
  await tap(p, 4, 6);
  assert.equal((await unit(p, 11)).q, 5, 'il grifone spinge dalla parte opposta');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("gigante: l'anteprima dello spostamento mostra il terremoto", async () => {
  const p = await chrome.newPage();
  await p.goto(
    pageUrl(
      'battle.html',
      `#stemma=${shield(['gigante', 'leone', 'leone', 'leone'], 'Uno')}&stemma2=${shield(['leone', 'leone', 'leone', 'leone'], 'Due')}&seed=classico`
    )
  );
  await p.eval(() => {
    const C = window.herald.rules,
      put = (id, q, r) => Object.assign(C.unitById(id), { q, r });
    put(1, 2, 4);
    put(9, 4, 4);
  });
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  await tap(p, 2, 4);
  await p.hover(hex(3, 4));
  await p.settle();
  assert.match(await p.eval(() => document.getElementById('hintbar').textContent), /Terremoto: −1/);
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('quando una pedina non ha più azioni, la mossa si chiude subito', async () => {
  const p = await chrome.newPage();
  const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const one = nome =>
    pack({ forma: 'semplice', nome, campi: [{ cre: 'leone', animale: null, nat: true, sfondo: 'oro' }] });
  await p.goto(pageUrl('battle.html', `#stemma=${one('Uno')}&stemma2=${one('Due')}&seed=classico`));
  await p.eval(() => {
    const C = window.herald.rules,
      mine = C.alive('A'),
      foes = C.alive('B');
    mine.forEach((u, i) => (i ? (u.done = true) : Object.assign(u, { q: 2, r: 4 })));
    foes.forEach((u, i) => {
      if (i) u.done = true;
      Object.assign(u, { q: 8, r: 8 });
    });
  });
  await p.key('Escape');
  await new Promise(r => setTimeout(r, 450));
  await tap(p, 2, 4);
  await p.click(hex(6, 4)); // quattro passi, nessun bersaglio, nessuna magia da lanciare
  assert.deepEqual(await unit(p, 1), { q: 6, r: 4, hp: 6, done: true });
  assert.equal(await p.eval(() => window.herald.rules.activeUnit()), null);
  await p.waitFor(() => document.querySelector('.turno')?.textContent === 'Squadra 2');
  assert.deepEqual(p.errors, []);
  await p.close();
});

test("contro il computer la partita arriva in fondo, e Modifica scudo riporta all'editor", async () => {
  const p = await chrome.newPage({ speed: 40 });
  await p.goto(pageUrl('battle.html', '#seed=prova1'));
  const title = await p.eval(async () => {
    const C = window.herald.rules,
      end = performance.now() + 40000,
      wait = document.getElementById('btnWait');
    while (!document.getElementById('btnAgain')) {
      if (performance.now() > end) throw new Error('partita troppo lunga');
      const u = C.activeUnit() || C.ready('A')[0];
      if (u && u.side === 'A')
        document
          .querySelector(`.hex[data-q="${u.q}"][data-r="${u.r}"]`)
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (!wait.disabled) wait.click();
      await new Promise(r => setTimeout(r, 1));
    }
    return document.querySelector('#overlay h2').textContent;
  });
  assert.equal(title, 'Sconfitta');
  await shot(p, 'fine');
  const l = p.nextLoad();
  await p.eval(() => document.querySelector('#overlay a').click());
  await l;
  await p.eval(() => document.getElementById('goCpu').click());
  await p.waitFor(() => /battle\.html/.test(location.pathname));
  assert.deepEqual(p.errors, []);
  await p.close();
});

test('recluta: al riparo nel round in cui esce dalla torre, colpibile dal round dopo', () => {
  const { u } = duel('leone', [1, 4], 'leone', [8, 8]);
  const novice = { ...u, side: 'B', hp: 4, novice: true, q: u.q + 1, r: u.r };
  assert.equal(g.canHit(u, novice), false);
  novice.novice = false;
  assert.equal(g.canHit(u, novice), true);
});

/* ---------- Magie ---------- */
/* Una partita a due vuota in cui servono solo le pedine indicate: a e b sono [creatura, q, r]; bgs sono gli sfondi della squadra 1 */
function arena(bgs, forma, mine = [['leone', 3, 4]], foes = [['leone', 5, 4]]) {
  const tint = bg => ({ bg, animal: null, nat: true, cre: 'leone' });
  g.COMP.A = g.company('a', forma, bgs.map(tint));
  g.COMP.B = g.company('b', 'semplice', [tint('oro')]);
  const S = g.newGame('classico');
  g.startRound(1);
  const keep = [];
  for (const [side, list] of [
    ['A', mine],
    ['B', foes]
  ])
    list.forEach(([cre, q, r], i) => {
      const u = S.units.filter(x => !x.tower && x.side === side)[i];
      Object.assign(u, { cre, q, r, hp: (u.maxHp = 6), vel: 4 });
      keep.push(u);
    });
  S.units = S.units.filter(x => x.tower || keep.includes(x));
  S.turn = 'A';
  S.mana.A = 4;
  g.select(keep[0]);
  return { S, me: keep[0], foe: keep[mine.length] };
}

test('la forza di una magia è la quota di scudo del suo colore, e costa altrettanto mana', () => {
  const m = (forma, bgs) => {
    g.COMP.A = g.company(
      'a',
      forma,
      bgs.map(bg => ({ bg, animal: null, nat: true, cre: 'leone' }))
    );
    return g.magie('A');
  };
  assert.deepEqual(m('semplice', ['rosso']), [{ bg: 'rosso', forza: 3, costo: 3 }]);
  assert.deepEqual(
    m('bipartito', ['rosso', 'oro']).map(x => x.forza),
    [2, 2]
  );
  assert.deepEqual(
    m('bipartito', ['rosso', 'rosso']),
    [{ bg: 'rosso', forza: 3, costo: 3 }],
    'due metà dello stesso colore = una magia da forza 3'
  );
  assert.equal(
    m('quadripartito', ['rosso', 'rosso', 'verde', 'nero']).find(x => x.bg === 'rosso').forza,
    2,
    'due quarti dello stesso colore = una magia da forza 2'
  );
  assert.deepEqual(
    m('quadripartito', ['oro', 'argento', 'rosso', 'nero']).map(x => x.forza),
    [1, 1, 1, 1]
  );
});

test('mana: +1 a round fino a 4, e senza abbastanza mana non si lancia', () => {
  const { S, me } = arena(['rosso'], 'semplice');
  S.mana.A = 2;
  assert.equal(g.canCast(me, 'rosso'), false, 'forza 3 costa 3');
  S.mana.A = 3;
  assert.equal(g.canCast(me, 'rosso'), true);
  S.mana.A = 4;
  g.startRound(2);
  assert.equal(S.mana.A, 4, 'massimo 4');
  assert.equal(S.mana.B, 2);
});

test("rogo: danni ai nemici nell'area, non agli alleati, e il fuoco resta", () => {
  const { S, me, foe } = arena(
    ['rosso'],
    'semplice',
    [
      ['leone', 2, 4],
      ['leone', 6, 4]
    ],
    [['leone', 6, 3]]
  );
  const own = S.units.find(x => x.side === 'A' && x !== me && !x.tower);
  assert.ok(g.cast(me, 'rosso', { q: 6, r: 3 }));
  assert.equal(foe.hp, 3, 'forza 3: 3 danni');
  assert.equal(own.hp, 6, 'gli alleati non si bruciano');
  assert.equal(S.mana.A, 1);
  assert.equal(me.attacked, true);
  assert.equal(g.canCast(me, 'rosso'), false, 'una magia per attivazione');
  assert.ok(g.burning(foe));
  g.endMove(me);
});

test('cupola: chi è dentro non subisce danni né spinte', () => {
  const { me, foe } = arena(['oro'], 'semplice', [['leone', 3, 4]], [['cinghiale', 4, 4]]);
  g.cast(me, 'oro', { q: 3, r: 4 });
  assert.ok(g.warded(me));
  const o = g.outcome(foe, me);
  assert.equal(o.ward, true);
  assert.equal(o.dmg, 0);
  assert.equal(o.land, null);
  assert.equal(g.warded(foe), false, 'la cupola protegge solo la squadra che la lancia');
});

test('rugiada: cura la pedina bersaglio e, a forza 3, la rimette in piedi dalla pietra', () => {
  const { S, me } = arena(
    ['argento'],
    'semplice',
    [
      ['leone', 3, 4],
      ['leone', 4, 4]
    ],
    [['leone', 8, 4]]
  );
  const buddy = S.units.find(x => x.side === 'A' && x !== me && !x.tower);
  buddy.hp = 1;
  Object.assign(buddy, { idle: 'pietra', done: true });
  assert.ok(g.cast(me, 'argento', { q: buddy.q, r: buddy.r }));
  assert.equal(buddy.hp, buddy.maxHp);
  assert.equal(buddy.done, false);
  assert.equal(buddy.idle, '');
});

test('maremoto: spinge di tanti esagoni quanto la forza e ammazza chi finisce in acqua o nel vuoto', () => {
  const { S, me, foe } = arena(['azzurro'], 'semplice', [['leone', 2, 4]], [['leone', 3, 4]]);
  S.map.edge = 'vuoto';
  Object.assign(foe, { q: 0, r: 4 });
  me.q = 6;
  assert.ok(g.cast(me, 'azzurro', { q: 4, r: 4, dir: 3 }), 'riga verso ovest');
  assert.equal(foe.hp, 0, 'finisce nel vuoto');
  const t = arena(['azzurro'], 'semplice', [['leone', 8, 8]], [['leone', 4, 4]]);
  t.S.map.edge = 'muro';
  t.S.map.cells.get('2,4') && (t.S.map.cells.get('2,4').wall = 'roccia');
  assert.ok(g.cast(t.me, 'azzurro', { q: 4, r: 4, dir: 3 }));
  assert.equal(t.foe.q, 3, 'spinto di 1, poi urta la roccia');
  assert.equal(t.foe.hp, 6 - 1 - 3, "urto e danno dell'onda");
});

test('abisso: forza 3 uccide, il gigante perde 4, e si apre una voragine che poi si chiude', () => {
  const { S, me, foe } = arena(['nero'], 'semplice', [['leone', 2, 4]], [['leone', 6, 4]]);
  assert.ok(g.cast(me, 'nero', { q: 6, r: 4 }));
  assert.equal(foe.hp, 0);
  assert.equal(S.map.cells.get('6,4').wall, 'voragine');
  assert.equal(
    g
      .reachable(
        Object.assign(
          S.units.find(x => x.side === 'A' && !x.tower),
          { q: 6, r: 3, moved: 0 }
        )
      )
      .has('6,4'),
    false
  );
  g.startRound(S.round + 1);
  g.startRound(S.round + 1);
  g.startRound(S.round + 1);
  assert.equal(S.map.cells.get('6,4').wall, undefined);
  const gg = arena(['nero'], 'semplice', [['leone', 2, 4]], [['gigante', 6, 4]]);
  gg.foe.hp = 5;
  gg.foe.maxHp = 5;
  g.cast(gg.me, 'nero', { q: 6, r: 4 });
  assert.equal(gg.foe.hp, 1);
});

test('unità intrappolata: perde il turno, non è tra quelle da muovere, e la radice dura solo la sua mossa', () => {
  const { S, me, foe } = arena(['verde'], 'semplice', [['leone', 2, 4]], [['leone', 6, 4]]);
  assert.ok(g.cast(me, 'verde', { q: 6, r: 4 }));
  assert.equal(foe.rooted, true);
  assert.equal(g.canAct(foe), false);
  assert.equal(g.ready('B').includes(foe), false, 'radicato senza bersagli né magie: non va scelto');
  S.turn = 'B';
  g.startRound(2);
  assert.equal(foe.rooted, false);
  assert.equal(g.canAct(foe), true);
  assert.ok(g.ready('B').includes(foe));
  const d = arena(['verde'], 'semplice', [['leone', 2, 4]], [['leone', 3, 4]]);
  g.cast(d.me, 'verde', { q: 3, r: 4 });
  assert.ok(g.ready('B').includes(d.foe), 'radicato ma può attaccare: si gioca');
});

test('bosco vivo: crescono alberi attorno al bersaglio e i nemici accanto restano radicati', () => {
  const { S, me, foe } = arena(['verde'], 'semplice', [['leone', 2, 4]], [['leone', 6, 4]]);
  assert.ok(g.cast(me, 'verde', { q: 6, r: 4 }));
  const trees = [...S.map.cells.values()].filter(
    c => c.wall === 'roccia' && c.prop && ['pino', 'cipresso'].includes(c.prop)
  );
  assert.ok(trees.length >= 3);
  assert.equal(foe.rooted, true);
  assert.equal(foe.hp, 3, 'forza 3: −3');
  S.turn = 'B';
  assert.equal(g.reachable(foe).size, 1, 'radicato: non si muove');
  g.select(foe);
  g.endMove(foe);
  assert.equal(foe.rooted, false, 'dopo la sua mossa torna libero');
});

test('contro il bosco: il Rogo brucia gli alberi e il Terremoto del gigante li sradica', () => {
  const { S, me } = arena(
    ['verde', 'rosso'],
    'bipartito',
    [
      ['leone', 2, 4],
      ['leone', 8, 8]
    ],
    [['leone', 6, 4]]
  );
  assert.ok(g.cast(me, 'verde', { q: 6, r: 4 }));
  const trees = [...S.map.cells.values()].filter(c => c.tree);
  assert.equal(trees.length, 2, 'forza 2: due alberi');
  const second = g.alive('A').find(u => u !== me);
  g.select(second);
  assert.ok(g.cast(second, 'rosso', { q: trees[0].q, r: trees[0].r }));
  assert.equal(trees[0].wall, undefined);
  assert.equal(trees[0].tree, undefined, "Rogo brucia l'albero");

  const d = duel('gigante', [2, 4], 'leone', [8, 8]),
    tree = d.S.map.cells.get('4,4');
  Object.assign(tree, { wall: 'roccia', prop: 'pino', rock: 1, tree: true });
  g.move(d.u, 3, 4, 1);
  assert.equal(tree.wall, undefined);
  assert.equal(tree.tree, undefined, "Terremoto sradica l'albero accanto");
});

test("l'IA lancia magie e le partite finiscono", () => {
  const rnd = random(11),
    st = newStats();
  for (let k = 0; k < 6; k++)
    play(squad(rnd, rnd.of(Object.keys(g.FORMS))), squad(rnd, rnd.of(Object.keys(g.FORMS))), 'm' + k, st);
  assert.equal(st.partite, 6);
  assert.ok(st.magie > 6, 'ogni partita ha magie');
});
