/* Bilanciamento: fa giocare l'IA della plancia contro sé stessa con le regole vere di mock/plancia.html.
   Ogni sfida si gioca a lati invertiti. I risultati sono percentuali di vittorie: 50 = pari.
     node tools/balance.mjs creature [partite per coppia]   ogni creatura contro ogni altra, con la stessa spalla
     node tools/balance.mjs colori [partite per coppia]     ogni colore della figura contro gli altri e al naturale
     node tools/balance.mjs mappe [partite per coppia]      terra, volo e tiro su ogni tipo di mappa
     node tools/balance.mjs scudi [partite per scudo]       scudi di una sola creatura e un solo colore, contro scudi a caso
     node tools/balance.mjs capi [partite per coppia]       ogni capo contro gli altri e contro nessun capo, a parità di truppe
     node tools/balance.mjs assalti [partite per scudo]     scudi di una sola creatura e un solo colore, con ogni capo: solo i casi sopra il 60%
     node tools/balance.mjs magie [partite per coppia]      ogni sfondo contro gli altri, a parità di truppe
     node tools/balance.mjs forme [partite per coppia]      semplice, bipartito e quadripartito
     node tools/balance.mjs stili [partite per coppia]      correre alla torre, giocare misto, eliminare prima le truppe
   Prove senza toccare i file: --stat '{"leone":{"forza":4}}'  --vals '{"rosso":[6,10,14]}'  --capi '{"cannone":{"scoppio":0.6}}' */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function loadGame() {
  const html = readFileSync(new URL('../mock/plancia.html', import.meta.url), 'utf8');
  let js = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n')
    .replace(/^ {2}const (TOKENS|SCENERY|FX_SPR) = .*$/gm, '  const $1 = new Proxy({}, { get: () => ({}) });');
  const swap = (from, to, count) => {
    if (js.split(from).length - 1 !== count) throw new Error(`plancia.html è cambiata: "${from}" atteso ${count} volte`);
    js = js.replaceAll(from, to);
  };
  swap("if (u.side === 'B' && !duo && !S.over)", 'if (!S.over)', 1);                       // l'IA gioca per entrambi
  swap('if (!duo) COMP.B = opponentFromSeed(currentSeed);', '', 1);
  const end = js.lastIndexOf('})();');
  js = js.slice(0, end).replace(/\n {2}init\(\);\s*$/, '\n').replace(/\n {2}function render\(\) \{/, '\n  function render() { return;')
    .replace(/\n {2}function (renderAll|renderLog|addLog|animateClash|pushFx|pushFloat)\(([^)]*)\) \{/g, '\n  function $1($2) { return;')
    + '\n  globalThis.__game = { T, COMP, CREATURES, ROSTER, FORMS, FOCUS, MANA, TINT_FX, CAPI, CAPO_COSTO, TOWER_HEAL, RECRUIT, RAM, statsOf, MAX_ROUNDS, company, count, newGame, startRound, alive, towerOf, inBoard, neighbors, canHit, isRock, isWall, makeMap, MAPS, twin, hexDist, effSpeed, reachable, attackPreview, doAttack, endTurn, bless, spellTargets, castSpell, state: () => S };\n' + js.slice(end);
  const queue = [];
  const stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'matches' ? false : stub, apply: () => stub, set: () => true });
  const box = {};
  new Function('globalThis', 'window', 'document', 'matchMedia', 'localStorage', 'location', 'history', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'Image', js)(
    box, stub, stub, () => stub, stub, { hash: '', pathname: '', search: '' }, stub,
    f => queue.push(f), () => { queue.length = 0; }, () => 0, function () { return stub; });
  const g = box.__game;
  /* Punti per la squadra A: 1 vittoria, 0 sconfitta, ½ pareggio. */
  g.play = (a, b, seed = 'x') => {
    queue.length = 0;
    g.COMP.A = a; g.COMP.B = b;
    g.newGame(seed);
    while (queue.length && !g.state().over) queue.shift()();
    const { over, round, late } = g.state(), end = late ? 'tempo' : ['A', 'B'].some(s => !g.towerOf(s).hp) ? 'torre' : 'truppe';
    if (!over) throw new Error(`partita ferma al round ${round}: ${JSON.stringify([a, b])}`);
    return { score: over === 'win' ? 1 : over === 'lose' ? 0 : .5, round, end };
  };
  return g;
}

export function random(seed = 12345) {
  const n = k => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * k); };
  return { n, of: a => a[n(a.length)] };
}

/* Tutti contro tutti: make(voce, rnd condiviso dalla coppia) → squadra; before(voceA, voceB) prepara la sfida */
export function duel(g, names, games, make, { seed = 777, before = () => {}, focus, seeds } = {}) {
  const m = Object.fromEntries(names.map(n => [n, {}])), stats = { partite: 0, round: 0, torre: 0, truppe: 0, tempo: 0, 'vince chi sta a sinistra': 0 }, rnd = random(seed);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    let s = 0; const half = Math.ceil(games / 2);
    for (let k = 0; k < half; k++) {
      const shared = 1 + rnd.n(1e9);
      for (const [x, y] of [[names[i], names[j]], [names[j], names[i]]]) {
        if (focus) Object.assign(g.FOCUS, { A: focus[x], B: focus[y] });
        before(x, y);
        const r = g.play(make(x, random(shared)), make(y, random(shared)), seeds ? seeds[k % seeds.length] : 's' + k);
        s += x === names[i] ? r.score : 1 - r.score;
        stats.partite++; stats.round += r.round; stats[r.end]++; stats['vince chi sta a sinistra'] += r.score;
      }
    }
    const pct = 100 * s / (2 * half);
    m[names[i]][names[j]] = +pct.toFixed(1); m[names[j]][names[i]] = +(100 - pct).toFixed(1);
  }
  const { partite, round, ...rest } = stats;
  return {
    table: Object.fromEntries(names.map(c => [c, { ...Object.fromEntries(names.map(d => [d, m[c][d] ?? '–'])), media: +(Object.values(m[c]).reduce((a, b) => a + b) / (names.length - 1)).toFixed(1) }])),
    stats: { partite, 'round medi': +(round / partite).toFixed(1), ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, +(100 * v / partite).toFixed(1) + '%'])) }
  };
}

/* Squadra a caso, stessa per chi usa lo stesso rnd */
function squad(g, rnd, forma = 'bipartito', first) {
  const tints = Object.keys(g.T), beasts = g.ROSTER.slice(), fields = [], bgs = tints.slice();
  for (let i = 0; i < g.FORMS[forma].fields; i++) {
    const bg = bgs.splice(rnd.n(bgs.length), 1)[0], cre = beasts.splice(rnd.n(beasts.length), 1)[0];
    fields.push({ bg, animal: rnd.of([null, ...tints.filter(t => t !== bg)]), cre: i === 0 && first ? first : cre });
  }
  return g.company('x', forma, fields);
}

const seedsOf = (g, type, n) => { const out = []; for (let i = 0; out.length < n; i++) if (g.makeMap('m' + i).type === type) out.push('m' + i); return out; };

export const MODES = {
  creature: (g, n) => duel(g, g.ROSTER, n, (c, rnd) => squad(g, rnd, 'bipartito', c)),
  forme: (g, n) => duel(g, Object.keys(g.FORMS), n, (f, rnd) => squad(g, rnd, f)),
  stili: (g, n) => duel(g, ['torre', 'misto', 'truppe'], n, (_, rnd) => squad(g, rnd, rnd.of(Object.keys(g.FORMS))), { focus: { torre: 5, misto: g.FOCUS.A, truppe: .3 } }),
  /* ogni colore contro gli altri, su tutta la squadra; 'naturale' è il metro */
  colori: (g, n) => duel(g, [...Object.keys(g.T), 'naturale'], n, (t, rnd) => { const c = squad(g, rnd, rnd.of(Object.keys(g.FORMS))); c.fields.forEach(f => { f.animal = t === 'naturale' ? null : t; }); return c; }),
  /* i tre ruoli su ogni tipo di mappa: squadre di sola terra, solo volo, solo tiro */
  mappe: (g, n) => Object.fromEntries(Object.keys(g.MAPS).map(type => [type, duel(g, ['terra', 'volo', 'tiro'], n, (ruolo, rnd) => {
    const c = squad(g, rnd, 'bipartito'), own = g.ROSTER.filter(x => g.CREATURES[x].ruolo === ruolo);
    c.fields.forEach(f => { f.cre = own.splice(rnd.n(own.length), 1)[0]; }); return c;
  }, { seeds: seedsOf(g, type, 40) })])),
  /* scudo semplice tutto della stessa creatura e colore, contro scudi a caso: scopre gli eccessi che le squadre miste nascondono */
  scudi: (g, n, only = g.ROSTER, tints = [...Object.keys(g.T), 'naturale']) => Object.fromEntries(only.map(cre => [cre, Object.fromEntries(tints.map(t => {
    const rnd = random(99), half = Math.ceil(n / 2); let s = 0;
    for (let k = 0; k < half; k++) {
      const foe = squad(g, rnd, rnd.of(Object.keys(g.FORMS))), me = g.company('m', 'semplice', [{ cre, animal: t === 'naturale' ? null : t, bg: rnd.of(Object.keys(g.T).filter(x => x !== t)) }]);
      s += g.play(me, foe, 's' + k).score + 1 - g.play(foe, me, 's' + k).score;
    }
    return [t, +(50 * s / half).toFixed(1)];
  }))])),
  /* il capo d'arco serve solo a chi tira: la sua squadra ha sempre almeno un tiratore */
  capi: (g, n) => duel(g, [...Object.keys(g.CAPI), 'nessuno'], n, (k, rnd) => ({ ...squad(g, rnd, rnd.of(Object.keys(g.FORMS)), k === 'arco' ? rnd.of(g.ROSTER.filter(c => g.CREATURES[c].range)) : undefined), capo: k === 'nessuno' ? null : k })),
  assalti: (g, n, only = g.ROSTER, tints = [...Object.keys(g.T), 'naturale'], capi = [null, ...Object.keys(g.CAPI)]) => {
    const out = [];
    for (const cre of only) for (const t of tints) for (const capo of capi) {
      const rnd = random(99), half = Math.ceil(n / 2); let s = 0;
      for (let k = 0; k < half; k++) {
        const foe = squad(g, rnd, rnd.of(Object.keys(g.FORMS))), me = g.company('m', 'semplice', [{ cre, animal: t === 'naturale' ? null : t, bg: rnd.of(Object.keys(g.T).filter(x => x !== t)) }], capo);
        s += g.play(me, foe, 's' + k).score + 1 - g.play(foe, me, 's' + k).score;
      }
      out.push({ cre, colore: t, capo: capo || '–', pct: +(50 * s / half).toFixed(1) });
    }
    return out.sort((a, b) => b.pct - a.pct);
  },
  magie: (g, n) => Object.fromEntries([1, 2, 3].map(level => [level, duel(g, Object.keys(g.T), n, (t, rnd) => ({ ...squad(g, rnd, ['quadripartito', 'bipartito', 'semplice'][level - 1]), magic: [{ tid: t, level }] }))]))
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), g = loadGame();
  const option = name => { const i = args.indexOf(name); return i < 0 ? {} : JSON.parse(args.splice(i, 2)[1]); };
  for (const [t, v] of Object.entries(option('--vals'))) g.T[t].vals = v;
  for (const [c, v] of Object.entries(option('--stat'))) Object.assign(g.CREATURES[c], v);
  for (const [c, v] of Object.entries(option('--capi'))) Object.assign(g.CAPI[c], v);
  const [mode = 'creature', games = 200] = args;
  if (!MODES[mode]) throw new Error(`modalità sconosciuta: ${mode}. Usa ${Object.keys(MODES).join(', ')}`);
  const res = MODES[mode](g, +games);
  if (mode === 'magie') console.table(Object.fromEntries(Object.entries(res).map(([l, r]) => ['livello ' + l, Object.fromEntries(Object.entries(r.table).map(([t, row]) => [g.T[t].spell, row.media]))])));
  else if (mode === 'assalti') console.table(res.filter(r => r.pct > 60));
  else if (mode === 'scudi') console.table(res);
  else if (mode === 'mappe') console.table(Object.fromEntries(Object.entries(res).map(([t, r]) => [g.MAPS[t].name, { ...Object.fromEntries(Object.entries(r.table).map(([k, row]) => [k, row.media])), ...r.stats }])));
  else { console.table(res.table); console.log(res.stats); }
}
