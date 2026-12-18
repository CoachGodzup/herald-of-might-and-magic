/* Bilanciamento delle magie: fa giocare l'IA della plancia contro sé stessa con le regole vere di mock/plancia.html.
   Le due squadre hanno le stesse creature, gli stessi colori e lo stesso livello: cambia solo lo sfondo
   (quindi la magia e il bonus di casella). Ogni sfida si gioca a lati invertiti, con caselle diverse ogni volta.
     node tools/balance.mjs [partite per coppia = 200] [--vals '{"rosso":[2,4,6,8,10]}']
     node tools/balance.mjs creature [partite per coppia = 400] [--stat '{"viverna":{"forza":7}}']
   Stampa, per livello, la percentuale di vittorie di ogni magia contro le altre cinque (50 = pari). */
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
  swap("foes = alive('A')", 'foes = alive(sideOf(u.side))', 2);              // l'IA gioca per entrambi
  swap("aiTrySpell('B')", 'aiTrySpell(u.side)', 1);
  swap("if (u.side === 'B' && !S.over)", 'if (!S.over)', 1);
  swap('COMP.B = opponentFromSeed(currentSeed);', '', 1);
  const end = js.lastIndexOf('})();');
  js = js.slice(0, end).replace(/\n {2}init\(\);\s*$/, '\n').replace(/\n {2}function render\(\) \{/, '\n  function render() { return;')
    .replace(/\n {2}function (renderAll|renderLog|addLog|animateClash|pushFx|pushFloat)\(([^)]*)\) \{/g, '\n  function $1($2) { return;')
    + '\n  globalThis.__game = { T, COMP, CREATURES, REGEN, newGame, startRound, alive, canHit, isRock, hexDist, effSpeed, attackPreview, doAttack, endTurn, spellTargets, castSpell, state: () => S };\n' + js.slice(end);
  const queue = [];
  const stub = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'matches' ? false : stub, apply: () => stub, set: () => true });
  const box = {};
  new Function('globalThis', 'window', 'document', 'matchMedia', 'localStorage', 'location', 'history', 'setTimeout', 'clearTimeout', 'requestAnimationFrame', 'Image', js)(
    box, stub, stub, () => stub, stub, { hash: '', pathname: '', search: '' }, stub,
    f => queue.push(f), () => { queue.length = 0; }, () => 0, function () { return stub; });
  const g = box.__game;
  /* Risultato per la squadra A: 1 vittoria, 0 sconfitta; a fine tempo conta la Resistenza rimasta. */
  g.play = (a, b, seed = 'x', maxRounds = 30) => {
    queue.length = 0;
    Object.assign(g.COMP.A, a); Object.assign(g.COMP.B, b);
    g.newGame(seed);
    while (queue.length && !g.state().over && g.state().round <= maxRounds) queue.shift()();
    const { over, round, late } = g.state();
    if (over) return { score: over === 'win' ? 1 : over === 'lose' ? 0 : .5, round, timeout: !!late };
    const hp = s => g.alive(s).reduce((n, u) => n + u.hp, 0);
    return { score: hp('A') > hp('B') ? 1 : hp('A') < hp('B') ? 0 : .5, round, timeout: true };
  };
  return g;
}

export function tournament(g, games, levels = [1, 2, 3, 4, 5]) {
  const tids = Object.keys(g.T), cres = Object.keys(g.CREATURES), many = cres.filter(c => !g.CREATURES[c].max);
  let seed = 12345;
  const rnd = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  const rows = {}; let rounds = 0, played = 0, timeouts = 0;
  for (const level of levels) {
    const win = Object.fromEntries(tids.map(t => [t, { s: 0, n: 0 }]));
    for (let i = 0; i < tids.length; i++) for (let j = i + 1; j < tids.length; j++) for (let k = 0; k < games / 2; k++) {
      const squad = [cres, many].map(list => { const cre = list[rnd(list.length)]; return { animal: tids[rnd(6)], cre, count: Math.min(3 + rnd(2), g.CREATURES[cre].max || 4) }; });
      const team = t => ({ name: t, fields: squad.map(f => ({ ...f, bg: t })), magic: [{ tid: t, level }] });
      for (const [x, y] of [[tids[i], tids[j]], [tids[j], tids[i]]]) {
        const r = g.play(team(x), team(y), 's' + k);
        win[x].s += r.score; win[y].s += 1 - r.score; win[x].n++; win[y].n++;
        rounds += r.round; played++; timeouts += !!r.timeout;
      }
    }
    rows['livello ' + level] = Object.fromEntries(tids.map(t => [g.T[t].spell, +(100 * win[t].s / win[t].n).toFixed(1)]));
  }
  return { rows, rounds: rounds / played, timeouts: timeouts / played };
}

/* Creature: 4 pedine della creatura in prova + 4 di una spalla uguale per tutti, stesse magie e stessi sfondi.
   Restituisce la matrice: percentuale di vittorie di ogni riga contro ogni colonna, più la media. */
export function creatures(g, games) {
  const tids = Object.keys(g.T), cres = Object.keys(g.CREATURES), many = cres.filter(c => !g.CREATURES[c].max);
  let seed = 777;
  const rnd = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  const m = Object.fromEntries(cres.map(c => [c, {}]));
  for (let i = 0; i < cres.length; i++) for (let j = i + 1; j < cres.length; j++) {
    let s = 0;
    for (let k = 0; k < games / 2; k++) {
      const bgs = [tids[rnd(6)], tids[rnd(6)]], animals = [tids[rnd(6)], tids[rnd(6)]], mate = many[rnd(many.length)];
      const team = c => {
        const count = [g.CREATURES[c].max || 4, 4];           // come nell'editor: se i Punti Arma non bastano si tolgono pedine di spalla
        while (count[0] * g.CREATURES[c].costo + count[1] * g.CREATURES[mate].costo > 240) count[1]--;
        return { name: c, fields: [c, mate].map((cre, f) => ({ cre, animal: animals[f], bg: bgs[f], count: count[f] })),
          magic: bgs.map((tid, f) => ({ tid, level: Math.min(5, 6 - count[f]) })) };
      };
      s += g.play(team(cres[i]), team(cres[j]), 's' + k).score + 1 - g.play(team(cres[j]), team(cres[i]), 's' + k).score;
    }
    const p = 100 * s / (2 * Math.floor(games / 2));
    m[cres[i]][cres[j]] = +p.toFixed(1); m[cres[j]][cres[i]] = +(100 - p).toFixed(1);
  }
  return Object.fromEntries(cres.map(c => [c, { ...Object.fromEntries(cres.map(d => [d, m[c][d] ?? '–'])),
    media: +(Object.values(m[c]).reduce((a, b) => a + b) / (cres.length - 1)).toFixed(1) }]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--vals'), g = loadGame();
  if (at >= 0) for (const [t, v] of Object.entries(JSON.parse(args.splice(at, 2)[1]))) g.T[t].vals = v;
  const stat = args.indexOf('--stat');
  if (stat >= 0) for (const [c, v] of Object.entries(JSON.parse(args.splice(stat, 2)[1]))) Object.assign(g.CREATURES[c], v);
  if (args[0] === 'creature') { console.table(creatures(g, +(args[1] || 400))); process.exit(); }
  const t = tournament(g, +(args[0] || 200));
  console.table(t.rows);
  console.log(`Durata media ${t.rounds.toFixed(1)} round, ${(t.timeouts * 100).toFixed(1)}% a tempo scaduto`);
}
