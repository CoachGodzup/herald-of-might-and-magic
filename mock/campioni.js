/* Prototipo "Campioni": le regole, senza grafica. Le usano mock/campioni.html e tools/campioni.mjs.
   Una figura dello scudo = una pedina con poca salute, sempre a piena forza; spinte e urti; i giocatori si alternano scegliendo chi muovere.
   Lo sfondo di ogni campo dà una magia, la cui forza dipende da quanto scudo occupa. Mappe e generatore casuale sono copiati da mock/plancia.html. */
(() => {
  'use strict';
  /* cuori, danno; vicino = danno di chi tira da adiacente; spinge = esagoni di spinta; rincorsa = solo dopo almeno 2 passi */
  const CREATURES = {
    leone:     { name:'Leone',     ruolo:'terra', cuori:4, danno:2, vel:4, assalto:1, abil:'Assalto: +1 danno se prima fa almeno 2 passi.' },
    cinghiale: { name:'Cinghiale', ruolo:'terra', cuori:6, danno:1, vel:5, spinge:1, abil:'Spinta: sposta di 1 chi colpisce.' },
    cavallo:   { name:'Cavallo',   ruolo:'terra', cuori:4, danno:2, vel:4, spinge:1, rincorsa:true, abil:'Carica: se prima fa almeno 2 passi, spinge di 1.' },
    gigante:   { name:'Gigante',   ruolo:'terra', cuori:5, danno:3, vel:2, spinge:2, fermo:true, terremoto:1, abil:'Colosso: spinge di 2 chi colpisce. Nessuno può spostarlo. Terremoto: quando si muove, i nemici accanto alla casella d\'arrivo perdono 1 di salute e gli alberi lì accanto vengono sradicati.' },
    aquila:    { name:'Aquila',    ruolo:'volo',  cuori:4, danno:1, vel:6, fly:true, fugge:3, distrae:true, torri:2, fem:true, abil:'Mordi e fuggi: distrae chi colpisce, che per questo round non risponde più a nessuno. Dopo il colpo ha sempre almeno 3 passi per scappare. Contro le torri fa danno doppio.' },
    grifone:   { name:'Grifone',   ruolo:'volo',  cuori:3, danno:2, vel:4, fly:true, spinge:1, abil:'Artigli: spinge di 1 chi colpisce.' },
    angelo:    { name:'Angelo',    ruolo:'volo',  cuori:7, danno:1, vel:4, fly:true, cura:1, abil:'Benedizione: a fine mossa ridà 1 di salute al vicino più ferito.' },
    viverna:   { name:'Viverna',   ruolo:'volo',  cuori:4, danno:1, vel:6, range:2, fly:true, pietrifica:true, fem:true, abil:'Sguardo di pietra: colpisce fino a 2 esagoni. Chi viene colpito diventa pietra: non risponde e perde la prossima mossa, mai due di fila.' },
    arciere:   { name:'Arciere',   ruolo:'tiro',  cuori:3, danno:2, vicino:1, vel:2, range:4, abil:'Tira fino a 4 esagoni senza risposta. Da vicino fa 1 danno.' },
    centauro:  { name:'Centauro',  ruolo:'tiro',  cuori:6, danno:1, vicino:1, vel:5, range:3, abil:'Tira fino a 3 esagoni senza risposta, e corre.' },
    fuciliere: { name:'Fuciliere', ruolo:'tiro',  cuori:3, danno:3, vicino:1, vel:2, range:3, ricarica:true, abil:'Tira fino a 3 esagoni, poi ricarica per un round. Da vicino fa 1 danno.' },
    torre:     { name:'Torre',     ruolo:'torre', cuori:12, danno:1, vel:0, range:3, fermo:true, fem:true, abil:'Da abbattere per vincere. A inizio round tira al nemico più vicino entro 3 esagoni e ridà 1 di salute agli amici accanto.' }
  };
  const ROSTER = Object.keys(CREATURES).filter(c => c !== 'torre');
  const TINTS = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
  /* bonus: lo scudo semplice schiera sei pedine invece di otto, con 1 di salute in più ciascuna.
     Ogni figura disegnata sullo scudo mette in campo PER_FIGURA pedine */
  const PER_FIGURA = 2;
  const FORMS = { semplice:{ fields:1, figures:3, bonus:2 }, bipartito:{ fields:2, figures:2, bonus:0 }, quadripartito:{ fields:4, figures:1, bonus:0 } };
  /* Capi: lo stesso prezzo per tutti, CAPO_COSTO di salute a ogni pedina; si regola il vantaggio. Mai per la torre. */
  const CAPO_COSTO = 1;
  const CAPI = {
    spada:    { lama:1,       text:'+1 danno a chi colpisce da vicino (non quando risponde), aquile comprese' },
    aquila:   { passi:4, passiLento:2, text:'+4 passi a tutti; ai giganti +2' },
    croce:    { cura:2,       text:'a inizio round ogni pedina ferita recupera 2 di salute' },
    cannone:  { scoppio:1,    text:'chi attacca fa 1 danno anche ai nemici accanto al bersaglio' },
    api:      { ogni:2, recluta:1, text:'una recluta ogni 2 round invece di 3, con 1 di salute in più' },
    corona:   { rinforzo:2,   text:'a ogni recluta tutte le pedine guadagnano +2 di salute massima' },
    arco:     { mira:1,       text:'+1 danno a chi tira: arcieri, centauri e fucilieri' },
    leone:    { impeto:1,     text:'Impeto: +1 danno a chi colpisce dopo almeno 2 passi (non quando risponde)' },
    cinghiale:{ zanne:1,      text:'Zanne: +1 danno a chi risponde a un attacco' },
    gigante:  { sfondamento:1,text:'Sfondamento: le spinte dei tuoi attacchi spingono di 1 esagono in più' },
    lupo:     { preda:1,      text:'Preda: chi abbatte un nemico attaccandolo recupera 1 di salute' },
    viverna:  { scaglie:1,    text:'Scaglie: i tiri da 3 esagoni o più fanno 1 danno in meno' }
  };
  const capoOf = side => CAPI[COMP[side].capo] || {};
  CAPI.giglio = { mana:1, text:'+1 mana a round' };
  /* Colori della figura: vantaggio e svantaggio in punti interi; minimo 1. Sul gigante i colori veloci valgono metà passi, i lenti non hanno effetto. */
  const TINT = {
    rosso:   { lama:1, salute:-1 },
    verde:   { salute:1, danno:-1 },
    nero:    { danno:1, vel:-1, salute:-1 },
    oro:     { salute:1, vel:-2 },
    azzurro: { vel:2, danno:-1 },
    argento: { vel:2, salute:-1 }
  };
  const tintText = M => {
    const p = [];
    if (M.lama) p.push(`${M.lama > 0 ? '+' : '−'}${Math.abs(M.lama)} danno da vicino${M.lama > 0 ? ' (non in risposta)' : ''}`);
    if (M.danno) p.push(`${M.danno > 0 ? '+' : '−'}${Math.abs(M.danno)} danno${M.danno < 0 ? ' (minimo 1)' : ''}`);
    if (M.salute) p.push(`${M.salute > 0 ? '+' : '−'}${Math.abs(M.salute)} salute`);
    if (M.vel) p.push(`${M.vel > 0 ? '+' : '−'}${Math.abs(M.vel)} ${Math.abs(M.vel) === 1 ? 'passo' : 'passi'}`);
    return p.join(', ');
  };
  const tintFor = (cre, tint) => {
    const M = TINT[tint]; if (!M) return null;
    if (CREATURES[cre]?.fermo && M.vel) {
      if (M.vel < 0) return null;
      const vel = Math.max(1, Math.floor(M.vel / 2));
      return { ...M, vel, text: tintText({ ...M, vel }) };
    }
    return { ...M, text: tintText(M) };
  };

  /* ---------- Magie ----------
     Lo sfondo di un campo dà la magia del suo colore; la forza (1, 2 o 3) è quanto scudo occupa quel colore: un quarto 1, metà 2, tre quarti o tutto 3.
     Costa tanto mana quanto la forza (+1 a round, massimo MANA_MAX). Si lancia al posto dell'attacco della pedina che sta muovendo.
     Metalli (oro, argento): difesa. Gli altri: attacco. Ogni lista ha tre valori, per forza 1, 2 e 3. */
  const MANA_MAX = 4;
  const SPELLS = {
    oro:     { name:'Cupola d\'Aurora', kind:'zona',   fx:'scudo',   dif:true, raggio:[0, 1, 2], dura:[0, 1, 1], text:f => `Cupola su ${[1, 7, 19][f - 1]} ${f === 1 ? 'esagono' : 'esagoni'}: gli alleati dentro non subiscono danni, spinte o urti${f > 1 ? ' fino a fine del round dopo' : ' fino a fine round'}` },
    argento: { name:'Rugiada Lunare',   kind:'amico',  fx:'cura',    dif:true, cura:[3, 5, 99], vicini:[0, 2, 3], text:f => ['Cura 3 a una pedina alleata', 'Cura 5 a una pedina alleata e 2 alle vicine', 'Salute piena a una pedina alleata, cura 3 alle vicine e toglie la pietra'][f - 1] },
    rosso:   { name:'Rogo',             kind:'zona',   fx:'rosso',   raggio:[0, 1, 1], danno:[1, 2, 3], brucia:[1, 2, 2], text:f => `${SPELLS.rosso.danno[f - 1]} ${SPELLS.rosso.danno[f - 1] === 1 ? 'danno' : 'danni'} ai nemici su ${[1, 7, 7][f - 1]} ${f === 1 ? 'esagono' : 'esagoni'}; il fuoco resta ${[1, 2, 2][f - 1]} round e brucia (−1) chi è dentro` },
    azzurro: { name:'Maremoto',         kind:'linea',  fx:'azzurro', lung:[3, 5, 9], spinta:[1, 2, 3], danno:[0, 1, 3], text:f => `Un'onda su ${f === 3 ? 'tutta la riga' : `una riga di ${[3, 5][f - 1]} esagoni`}: spinge i nemici di ${f} ${f === 1 ? 'esagono' : 'esagoni'}${f > 1 ? ` e fa ${SPELLS.azzurro.danno[f - 1]} ${f === 2 ? 'danno' : 'danni'}` : ''}` },
    nero:    { name:'Abisso',           kind:'nemico', fx:'nero',    danno:[2, 4, 99], voragine:[0, 0, 2], text:f => ['2 danni a un nemico', '4 danni a un nemico', 'Un nemico muore (il gigante perde 4); se cade, lì si apre una voragine per 2 round'][f - 1] },
    verde:   { name:'Bosco Vivo',       kind:'zona',   fx:'verde',   alberi:[1, 2, 3], morso:[1, 2, 3], text:f => `${f} ${f === 1 ? 'albero' : 'alberi'} accanto al bersaglio: i nemici vicini restano radicati (non si muovono alla prossima mossa) e perdono ${f} di salute; Rogo o il Terremoto del gigante sradicano gli alberi` }
  };
  const DIRS = [{ x:1, y:-1, z:0 }, { x:1, y:0, z:-1 }, { x:0, y:1, z:-1 }, { x:-1, y:1, z:0 }, { x:-1, y:0, z:1 }, { x:0, y:-1, z:1 }];
  /* Le magie di una squadra: una per colore di sfondo, con la forza che le dà lo scudo */
  function magie(side) {
    const { forma, fields } = COMP[side], quarti = 4 / FORMS[forma].fields, by = new Map();
    for (const f of fields) if (SPELLS[f.bg]) by.set(f.bg, (by.get(f.bg) || 0) + quarti);
    return [...by].map(([bg, n]) => ({ bg, forza: Math.min(3, n), costo: Math.min(3, n) }));
  }
  const MAX_ROUNDS = 20, RECRUIT_EVERY = 3, URTO = 1;
  const company = (name, forma, fields, capo = null) => ({ name, forma, fields, capo });
  const COMP = { A: company('Casa del Grifone', 'bipartito', [{ bg:'rosso', animal:'oro', cre:'leone' }, { bg:'oro', animal:'rosso', cre:'grifone' }]), B: null };

  const RIVAL_NAMES = ['Casa del Lupo','Casa dell\'Aquila','Casa del Serpente','Casa della Viverna','Casa del Cinghiale','Casa del Leone','Casa del Drago','Casa del Falco','Casa del Cervo','Casa del Corvo','Casa dell\'Orso','Casa del Cigno'];
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function randomSeed() {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    let s = '';
    for (let i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
    return s;
  }
  function opponentFromSeed(seed) {
    if (seed === 'classico') return company('Casa del Cinghiale', 'bipartito', [{ bg:'azzurro', animal:'argento', cre:'grifone' }, { bg:'oro', animal:'nero', cre:'cinghiale' }]);
    const rnd = mulberry32(hashSeed(seed)), take = a => a.splice(Math.floor(rnd() * a.length), 1)[0];
    const forma = take(Object.keys(FORMS)), bgs = TINTS.slice(), beasts = ROSTER.slice(), name = take(RIVAL_NAMES.filter(n => n !== COMP.A.name));
    const fields = Array.from({ length: FORMS[forma].fields }, () => { const bg = take(bgs); return { bg, animal: take(TINTS.filter(t => t !== bg)), cre: take(beasts) }; });
    const chiefs = Object.keys(CAPI).filter(k => (!CAPI[k].mira || fields.some(f => CREATURES[f.cre].ruolo === 'tiro')) && (!CAPI[k].sfondamento || fields.some(f => CREATURES[f.cre].spinge)));
    const d = DIFFICULTY.B ?? 1;
    const capo = d < .5 ? null : d >= 1 ? take(chiefs) : (rnd() < .5 ? take(chiefs) : null);      // il capo segue la difficoltà: mai a Facile, la metà a Normale, sempre a Difficile
    return company(name, forma, fields, capo);
  }

  /* ---------- Geometria: griglia 9×9 pointy-top, coordinate odd-r ---------- */
  const COLS = 9, ROWS = 9;
  const R = 56, FL = 0.64, SQ3 = Math.sqrt(3);
  const HW = R * SQ3 / 2;          // metà larghezza dell'esagono (≈39,8)
  const HH = FL * R;               // metà altezza schiacciata (≈29,4)
  const ROWP = 1.5 * FL * R;       // passo tra righe (≈44,2)
  const PR = 13;                   // spessore del prisma (facce laterali)
  const PADX = 24, PADT = 44, PADB = 16;
  const VBW = Math.round(PADX * 2 + SQ3 * R * COLS);
  const VBH = Math.round(PADT + 2 * HH + ROWP * (ROWS - 1) + PR + PADB);

  const hexCenter = (q, r) => ({ x: PADX + HW + SQ3 * R * (q + 0.5 * (r & 1)), y: PADT + HH + ROWP * r });
  const key = (q, r) => q + ',' + r;
  const inBoard = (q, r) => r >= 0 && r < ROWS && q >= 0 && q < COLS - (r & 1);      // righe dispari più corte: le due metà sono speculari
  const NB_EVEN = [[1,0],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1]];
  const NB_ODD  = [[1,0],[1,-1],[0,-1],[-1,0],[0,1],[1,1]];
  const neighbors = (q, r) => ((r & 1) ? NB_ODD : NB_EVEN).map(d => [q + d[0], r + d[1]]);
  function hexDist(q1, r1, q2, r2) {
    const x1 = q1 - ((r1 - (r1 & 1)) >> 1), z1 = r1, y1 = -x1 - z1;
    const x2 = q2 - ((r2 - (r2 & 1)) >> 1), z2 = r2, y2 = -x2 - z2;
    return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
  }
  const toCube = (q, r) => { const x = q - ((r - (r & 1)) >> 1), z = r; return { x, y: -x - z, z }; };
  const fromCube = (x, y, z) => [x + ((z - (z & 1)) >> 1), z];
  function cubeRound(x, y, z) {
    let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z);
    const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry;
    return { x: rx, y: ry, z: rz };
  }
  /* Linea di esagoni da a a b (cubi con arrotondamento), estesa oltre b nella stessa direzione. */
  function hexLine(aq, ar, bq, br) {
    const A = toCube(aq, ar), B = toCube(bq, br);
    const N = hexDist(aq, ar, bq, br);
    const cubes = [];
    for (let i = 0; i <= N; i++) {
      const t = N === 0 ? 0 : i / N;
      cubes.push(cubeRound(A.x + (B.x - A.x) * t + 1e-6, A.y + (B.y - A.y) * t + 2e-6, A.z + (B.z - A.z) * t - 1e-6));
    }
    const cells = [];
    for (const c of cubes) { const [q, r] = fromCube(c.x, c.y, c.z); if (inBoard(q, r)) cells.push([q, r]); }
    if (cubes.length >= 2) {
      const last = cubes[cubes.length - 1], prev = cubes[cubes.length - 2];
      const sx = last.x - prev.x, sy = last.y - prev.y, sz = last.z - prev.z;
      for (let k = 1; k <= 14; k++) {
        const [q, r] = fromCube(last.x + sx * k, last.y + sy * k, last.z + sz * k);
        if (!inBoard(q, r)) break;
        cells.push([q, r]);
      }
    }
    return cells;
  }
  const hexLabel = (q, r) => String.fromCharCode(65 + q) + (r + 1);

  /* ---------- Mappe ----------
     Ogni seed ha la sua mappa. Si disegna metà plancia e l'altra metà è la stessa girata di 180°, così nessuno è avvantaggiato.
     Ordine: fiume, sentiero tra le torri, laghi, zone di terreno con le rocce, dettagli. Il sentiero resta sempre libero.
     Rocce e acqua fermano chi cammina e nessuno ci si ferma sopra; chi vola le scavalca. Le rocce fermano anche i tiri, l'acqua no.
     Il tipo di terreno è solo estetico. */
  const TERRAIN = { verde:'#6F9E5E', terra:'#B5986A', rosso:'#B0524A', pietra:'#7D8084', nero:'#34333B', bianco:'#DDE3E8', acqua:'#5B8FB5' };
  const MAPS = {
    rocche:   { name:'Passo delle Rocche', base:'verde',  zone:null,     rocks:[4, 6], edge:'vuoto' },
    cava:     { name:'Cava di Pietra',     base:'verde',  zone:'pietra', rocks:[4, 6], edge:'muro' },
    lande:    { name:'Lande Rosse',        base:'rosso',  zone:'pietra', rocks:[4, 6], edge:'muro' },
    laghi:    { name:'Laghi Gemelli',      base:'verde',  zone:null,     rocks:[3, 4], lake:[4, 6], edge:'vuoto' },
    fiume:    { name:'Guado del Fiume',    base:'verde',  zone:null,     rocks:[2, 3], river:true, edge:'vuoto' },
    ossidiana:{ name:"Gola d'Ossidiana",   base:'nero',   zone:'pietra', rocks:[4, 6], edge:'muro' },
    neve:     { name:'Piana di Neve',      base:'bianco', zone:null,     rocks:[3, 4], edge:'vuoto' }
  };
  const twin = (q, r) => [COLS - 1 - (r & 1) - q, ROWS - 1 - r];
  /* Bonus delle caselle (SITE) e dove stanno nella mappa 'classico' */
  const SITE = { tempio:{ name:'Tempio', cura:2, text:'chi ci sta a inizio round recupera 2 di salute' }, vedetta:{ name:'Torre di guardia', mira:1, text:'chi tira da qui fa +1 danno' } };
  const SITES = [['tempio', 4, 2], ['vedetta', 6, 2]];
  const siteAt = (q, r) => { const c = S && S.map.cells.get(key(q, r)); return c && c.site ? SITE[c.site] : null; };
  const CLASSIC = [[2,3],[5,3],[3,1],[5,1]];           // seed 'classico': sempre le stesse otto rocce
  const wallAt = (map, q, r) => { const c = map.cells.get(key(q, r)); return c ? c.wall : null; };
  const isRock = (q, r) => wallAt(S.map, q, r) === 'roccia';
  const isWall = (q, r) => !!wallAt(S.map, q, r);

  function makeMap(seed) {
    const rnd = mulberry32(hashSeed('mappa:' + seed)), int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), of = a => a[int(0, a.length - 1)];
    const type = seed === 'classico' ? 'rocche' : of(Object.keys(MAPS)), M = MAPS[type], [cq, cr] = [4, 4];
    const open = (q, r) => inBoard(q, r) && q >= 2 && twin(q, r)[0] >= 2;             // fuori dagli schieramenti
    for (let attempt = 0; ; attempt++) {
      const cells = new Map(), at = (q, r) => cells.get(key(q, r));
      for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (inBoard(q, r)) cells.set(key(q, r), { q, r, tile: M.base, wall: null, road: false, span: null });
      const put = (q, r, p) => { Object.assign(at(q, r), p); Object.assign(at(...twin(q, r)), p); };
      const near = (q, r) => neighbors(q, r).filter(([a, b]) => inBoard(a, b));

      if (M.river) {                       // scende dal bordo al centro; un guado per metà, e il ponte dove passa il sentiero
        let q = cq; const ford = int(1, 2);
        put(cq, cr, { tile: 'acqua', span: 'ponte' });
        for (let r = cr - 1; r >= 0; r--) {
          const up = near(q, r + 1).filter(([a, b]) => b === r && a >= 3 && a <= 5 - (r & 1));
          q = of(up)[0];
          put(q, r, r === ford ? { tile: 'acqua', span: 'guado' } : { tile: 'acqua', wall: 'acqua' });
        }
      }

      const cost = new Map(), from = new Map(), todo = new Set([...cells.keys()]);       // sentiero: il percorso meno faticoso dalla torre al centro
      const toll = new Map([...cells.keys()].map(k => [k, 1 + rnd() * 5]));
      cost.set(key(0, 4), 0);
      while (todo.size) {
        const k = [...todo].reduce((a, b) => (cost.get(b) ?? Infinity) < (cost.get(a) ?? Infinity) ? b : a);
        todo.delete(k); if (!cost.has(k)) break;
        const c = cells.get(k);
        for (const [a, b] of near(c.q, c.r)) {
          const t = at(a, b), kk = key(a, b), d = cost.get(k) + toll.get(kk);
          if (t.tile === 'acqua' && !(a === cq && b === cr)) continue;
          if (d < (cost.get(kk) ?? Infinity)) { cost.set(kk, d); from.set(kk, k); }
        }
      }
      for (let k = key(cq, cr); k; k = from.get(k)) { const c = cells.get(k); put(c.q, c.r, c.span ? { road: true } : { road: true, tile: 'terra' }); }

      const clear = c => open(c.q, c.r) && !c.road && !c.wall && !c.span;
      const grow = (start, size, ok) => {                                                  // macchia di esagoni vicini
        const blob = [start];
        while (blob.length < size) {
          const edge = blob.flatMap(c => near(c.q, c.r).map(([a, b]) => at(a, b))).filter(c => !blob.includes(c) && ok(c));
          if (!edge.length) break;
          blob.push(of(edge));
        }
        return blob;
      };
      const half = [...cells.values()].filter(c => c.r < cr && clear(c));
      if (M.lake) grow(of(half.filter(c => c.r > 0)), int(...M.lake), c => c.r < cr && clear(c)).forEach(c => put(c.q, c.r, { tile: 'acqua', wall: 'acqua' }));
      let spots = half.filter(clear);
      if (M.zone) {
        const zone = grow(of(spots), int(5, 7), c => !c.road && c.r <= cr && c.q > 0);
        zone.forEach(c => put(c.q, c.r, { tile: M.zone }));
        spots = zone.filter(clear);
      }
      const want = int(...M.rocks);
      if (seed === 'classico') CLASSIC.forEach(([q, r]) => { if (clear(at(q, r))) put(q, r, { wall: 'roccia' }); });
      else for (let i = 0; i < want && spots.length; i++) {
        const c = of(spots); put(c.q, c.r, { wall: 'roccia' });
        spots = spots.filter(o => o !== c && !o.wall && hexDist(o.q, o.r, c.q, c.r) > 1);          // rocce staccate tra loro: ci si passa in mezzo
      }

      /* Caselle con un bonus, percorribili: il tempio risana, la torre di guardia dà +1 danno a chi tira da lì. Sempre in coppia, una per metà */
      if (seed === 'classico') SITES.forEach(([k, q, r]) => put(q, r, { site: k }));
      else for (const k of Object.keys(SITE)) {
        const free = [...cells.values()].filter(c => c.r < cr && clear(c) && !c.site);
        if (free.length) { const c = of(free); put(c.q, c.r, { site: k }); }
      }

      /* Buona se ci sono tutte le rocce e ogni esagono libero si raggiunge a piedi dalla torre */
      const free = [...cells.values()].filter(c => !c.wall), seen = new Set([key(0, 4)]), queue = [[0, 4]];
      while (queue.length) for (const [a, b] of near(...queue.pop())) if (!at(a, b).wall && !seen.has(key(a, b))) { seen.add(key(a, b)); queue.push([a, b]); }
      const rocks = [...cells.values()].filter(c => c.wall === 'roccia').length;
      if ((seen.size !== free.length || rocks < 2 * (seed === 'classico' ? 4 : M.rocks[0])) && attempt < 200) continue;

      const [pa, pb, pc] = [rnd() * 6, rnd() * 6, rnd() * 6];
      for (const c of cells.values()) {                                                  // dettagli: diversi nelle due metà, non contano per le regole
        const { q, r } = c, tone = Math.sin(q * .9 + pa) + Math.sin(r * 1.1 + pb) + Math.sin((q + r) * .7 + pc), pick = rnd();
        const shore = near(q, r).some(([a, b]) => at(a, b).tile === 'acqua');
        c.shade = c.road || c.tile === 'acqua' ? '' : tone > .8 ? 'rgba(255,240,170,.14)' : tone < -.8 ? 'rgba(20,40,50,.16)' : '';
        c.x = (rnd() - .5) * 46; c.y = (rnd() - .5) * 26; c.petal = of(['#fff3d6', '#f0c94a', '#d9604c']); c.rock = int(1, 4);
        c.prop = c.wall !== 'roccia' ? '' : of(c.tile === 'pietra' ? ['rock', 'cristallo', 'rock'] : M.base === 'rosso' ? ['cactus', 'rock', 'cactus'] : M.base === 'nero' ? ['rock', 'cristallo', 'rock'] : M.base === 'bianco' ? ['cristallo', 'rock', 'cristallo'] : ['rock', 'pino', 'cipresso', 'pino', 'rock']);
        c.decor = c.wall === 'roccia' || c.span ? '' : c.tile === 'acqua' ? (pick < .3 ? 'ninfee' : 'onde')
          : c.tile === 'terra' || c.tile === 'pietra' ? (pick < .3 ? 'sassi' : '')
          : c.tile === 'rosso' ? (pick < .25 ? 'sterpi' : pick < .4 ? 'sassi' : '')
          : c.tile === 'nero' ? (pick < .2 ? 'sassi' : '')
          : c.tile === 'bianco' ? (pick < .16 ? 'sassi' : '')
          : shore && pick < .5 ? 'canne' : pick < .34 ? 'ciuffo' : pick < .46 ? 'fiori' : pick < .5 ? 'sassi' : '';
      }
      return { type, name: M.name, edge: M.edge, cells };
    }
  }

  /* Schieramento della squadra 1: la torre a metà del lato corto, le truppe davanti. La squadra 2 è speculare. */
  const TOWER_AT = [0, 4];
  /* le due pedine della stessa figura partono vicine; davanti alla torre resta il posto per le reclute */
  const OTTO = [[1,0],[1,1],[1,2],[1,3],[1,5],[1,6],[1,7],[1,8]], DEPLOY = { semplice:OTTO.slice(1, 7), bipartito:OTTO, quadripartito:OTTO };
  const place = (side, [q, r]) => ({ q: side === 'A' ? q : COLS - 1 - (r & 1) - q, r });

  /* ---------- Partita ---------- */
  let S = null;
  /* La pagina ci attacca registro, suoni e animazioni; senza pagina non fanno nulla */
  const on = { log() {}, float() {}, fx() {}, clash() {}, step() {}, banner() {} };
  const sideOf = s => s === 'A' ? 'B' : 'A';
  const C = u => CREATURES[u.cre];
  const unitById = id => S.units.find(u => u.id === id) || null;
  const unitAt = (q, r) => S.units.find(u => u.hp > 0 && u.q === q && u.r === r) || null;
  const alive = side => S.units.filter(u => u.side === side && u.hp > 0 && !u.tower);
  const towerOf = side => S.units.find(u => u.tower && u.side === side);
  /* Una pedina che non può muoversi, attaccare né lanciare perde il turno e non va scelta */
  const canAct = u => {
    if (!u || u.tower || u.hp <= 0 || u.done) return false;
    if ([...reachable(u).values()].some(x => x.d > 0)) return true;
    if (targetsOf(u).length) return true;
    return magie(u.side).some(m => S.mana[u.side] >= m.costo && spellTargets(u.side, m.bg).length > 0);
  };
  const ready = side => alive(side).filter(canAct);
  const activeUnit = () => S.active == null ? null : unitById(S.active);
  const hearts = n => `${n} di salute`;

  function muster(side, f, at, recruit = false) {
    const D = CREATURES[f.cre], tower = f.cre === 'torre', K = tower ? {} : capoOf(side);
    const M = tower || f.nat ? {} : tintFor(f.cre, f.animal) || {};
    const lama = D.range ? 0 : (K.lama || 0) + (M.lama || 0);
    const cuori = Math.max(1, D.cuori + (M.salute || 0));
    const full = Math.max(1, cuori + (tower ? 0 : FORMS[COMP[side].forma].bonus) - (K.text ? CAPO_COSTO : 0)), hp = full + (recruit && K.recluta || 0);      // le reclute escono sempre con tutta la salute
    const u = { id: S.units.length + 1, side, cre: f.cre, donna: f.donna, tower: f.cre === 'torre', tid: f.nat ? null : f.animal || null, recruit, hp, maxHp: hp, vel: D.vel + (D.vel ? (M.vel || 0) + (D.fermo && K.passiLento != null ? K.passiLento : K.passi || 0) : 0),
      danno: Math.max(1, D.danno + (M.danno || 0)) + (D.ruolo === 'tiro' && K.mira || 0), vicino: Math.max(1, (D.vicino || D.danno) + (M.danno || 0)), lama,
      q: at.q, r: at.r, moved: 0, attacked: false, done: false, answered: false, stunned: false, reload: false, awake: false, idle: '', from: null, stomped: false };
    S.units.push(u);
    return u;
  }
  function newGame(seed) {
    S = { seed, map: makeMap(seed), first: hashSeed('primo:' + seed) % 2 ? 'A' : 'B', round: 0, turn: 'A', active: null, units: [], over: null, why: '', late: false, mana: { A: 0, B: 0 }, zones: [] };
    for (const side of ['A', 'B']) {
      const { forma, fields } = COMP[side];
      DEPLOY[forma].forEach((at, i) => muster(side, fields[Math.floor(i / FORMS[forma].figures / PER_FIGURA)], place(side, at)));
    }
    for (const side of ['A', 'B']) muster(side, { cre: 'torre' }, place(side, TOWER_AT));
    return S;
  }

  /* Inizio round: cure e tiri delle torri, reclute, e chi è di pietra o ricarica salta la mossa */
  function startRound(n) {
    if (n > MAX_ROUNDS) {
      const sum = side => alive(side).reduce((t, u) => t + u.hp, 0), d = towerOf('A').hp - towerOf('B').hp || sum('A') - sum('B');
      S.late = true;
      return finish(d > 0 ? 'win' : d < 0 ? 'lose' : 'draw', `Dopo ${MAX_ROUNDS} round ${d ? 'ha resistito meglio chi ha vinto' : 'le due casate sono pari'}.`);
    }
    S.round = n; S.active = null;
    on.log('sys', `— Round ${n} —`, 'sep');
    S.zones = S.zones.filter(z => z.until >= n);
    for (const c of S.map.cells.values()) if (c.wall === 'voragine' && c.until < n) { delete c.wall; delete c.until; }
    for (const side of ['A', 'B']) S.mana[side] = Math.min(MANA_MAX, S.mana[side] + 1 + (capoOf(side).mana || 0));
    for (const u of S.units) {
      if (u.rooted && n > (u.rootedRound || 0)) { u.rooted = false; u.rootedRound = 0; }
      u.idle = u.stunned ? 'pietra' : u.reload ? 'ricarica' : '';
      if (u.stunned) u.awake = true;
      u.novice = false;
      Object.assign(u, { moved: 0, attacked: false, answered: false, done: !!u.idle, stunned: false, reload: false, stomped: false });
    }
    for (const u of S.units) if (u.hp > 0 && burning(u)) { on.log(u.side, `Il fuoco brucia ${label(u)}.`); hurt(u, 1, 100); }
    if (checkOver()) return;
    for (const u of S.units) { const s = !u.tower && u.hp > 0 && siteAt(u.q, u.r); if (s && s.cura) heal(u, s.cura, 'Il tempio'); }
    for (const side of ['A', 'B']) {
      const t = towerOf(side);
      for (const u of alive(side)) if (hexDist(u.q, u.r, t.q, t.r) === 1) heal(u, 1, 'La torre');
      const { cura = 0, ogni = RECRUIT_EVERY } = capoOf(side);
      if (cura) for (const u of alive(side)) heal(u, cura, 'Il capo di Malta');
      if (n % ogni === 0) recruit(side, n / ogni - 1);
    }
    for (const side of [S.first, sideOf(S.first)]) {
      const t = towerOf(side), d = e => hexDist(t.q, t.r, e.q, e.r);
      const e = alive(sideOf(side)).filter(e => d(e) <= C(t).range).sort((a, b) => d(a) - d(b) || a.hp - b.hp || a.id - b.id)[0];
      if (!e) continue;
      on.clash(t, e, true);
      on.log(side, `La <b>torre</b> tira a ${label(e)}.`);
      hurt(e, C(t).danno, 260);
      if (checkOver()) return;
    }
    S.turn = S.first;
    if (!ready(S.turn).length) S.turn = sideOf(S.turn);
    if (!ready(S.turn).length) startRound(n + 1);
  }
  function recruit(side, k) {
    const t = towerOf(side), foe = towerOf(sideOf(side)), f = COMP[side].fields[k % COMP[side].fields.length];
    const at = neighbors(t.q, t.r).filter(([q, r]) => inBoard(q, r) && !isWall(q, r) && !unitAt(q, r))
      .sort((a, b) => hexDist(...a, foe.q, foe.r) - hexDist(...b, foe.q, foe.r) || a[1] - b[1])[0];
    if (!at) return on.log(side, 'La torre è circondata: nessuna recluta.');
    const u = muster(side, f, { q: at[0], r: at[1] }, true); u.novice = true;
    on.fx(u, 'cura'); on.log(side, `Dalla torre esce una recluta: ${label(u)}, ${hearts(u.hp)}. Per questo round è al riparo.`);
    if (capoOf(side).rinforzo) for (const a of alive(side)) { a.maxHp += capoOf(side).rinforzo; a.hp += capoOf(side).rinforzo; on.float(a, '+1', 'heal'); }
  }
  const label = u => `<b>${u.tower ? 'Torre' : CREATURES[u.cre].name} (squadra ${u.side === 'A' ? 1 : 2})</b>`;

  function heal(u, n, who) {
    const gain = Math.min(n, u.maxHp - u.hp);
    if (!gain) return;
    u.hp += gain; on.float(u, `+${gain}`, 'heal'); on.fx(u, 'cura');
    on.log(u.side, `${who} ridà ${hearts(gain)} a ${label(u)}.`);
  }
  function hurt(u, n, wait = 0) {
    if (n > 0 && warded(u)) { on.float(u, '0', 'ward'); on.fx(u, 'scudo', wait); on.log(u.side, `&nbsp;&nbsp;↳ ${label(u)} è <b>al riparo nella cupola</b>.`); return; }
    const loss = Math.min(n, u.hp);
    u.hp -= loss;
    on.float(u, `-${loss}`, 'dmg'); on.fx(u, u.hp ? 'colpo' : 'ko', wait);
    on.log(u.side, `&nbsp;&nbsp;↳ ${label(u)} perde ${hearts(loss)}${u.hp ? `, gliene resta ${u.hp}` : ': <b>fuori gioco</b>'}.`);
  }

  /* ---------- Mosse ---------- */
  function reachable(u) {
    if (u.rooted) return new Map([[key(u.q, u.r), { q: u.q, r: u.r, d: 0 }]]);
    const res = new Map([[key(u.q, u.r), { q: u.q, r: u.r, d: 0 }]]), seen = new Set(res.keys());
    let edge = [{ q: u.q, r: u.r }];
    for (let d = 1; d <= u.vel - u.moved && edge.length; d++) {
      const next = [];
      for (const c of edge) for (const [q, r] of neighbors(c.q, c.r)) {
        const k = key(q, r);
        if (!inBoard(q, r) || seen.has(k)) continue;
        const stop = isWall(q, r) || !!unitAt(q, r);
        if (stop && !C(u).fly) continue;
        seen.add(k); next.push({ q, r });
        if (!stop) res.set(k, { q, r, d });
      }
      edge = next;
    }
    return res;
  }
  function canHit(u, e, q = u.q, r = u.r) {
    if (e.novice) return false;                                                                    // la recluta è al riparo fino al round dopo
    const d = hexDist(q, r, e.q, e.r);
    if (d <= 1) return d === 1;
    return d <= (C(u).range || 1) && !hexLine(q, r, e.q, e.r).slice(1, d).some(([a, b]) => isRock(a, b));
  }
  const targetsOf = u => u.attacked ? [] : S.units.filter(e => e.side !== u.side && e.hp > 0 && canHit(u, e));
  const isStone = u => u.stunned || u.idle === 'pietra';
  const closeHit = u => u.vicino;

  /* Tutto quello che succede con un attacco, senza farlo: lo usano anteprima, IA e attacco vero, così non possono dire cose diverse. */
  /* Dove finisce chi viene spinto di `steps` esagoni lungo il vettore dv (in coordinate cubiche), senza spostarlo */
  function shove(def, dv, steps) {
    const o = { land: null, rock: false, edge: false, fall: false, drown: false, pit: false, crash: null }, d = toCube(def.q, def.r);
    for (let k = 1; k <= steps; k++) {
      const [q, r] = fromCube(d.x + dv.x * k, d.y + dv.y * k, d.z + dv.z * k), wall = inBoard(q, r) ? wallAt(S.map, q, r) : 'bordo';
      if (wall === 'bordo') {                                              // fuori dalla plancia: nel vuoto si cade, contro il muro si urta
        if (S.map.edge === 'vuoto') { o.land = { q, r }; o.fall = true; } else { o.rock = true; o.edge = true; }
        break;
      }
      if (wall === 'acqua' || wall === 'voragine') { if (!C(def).fly) { o.land = { q, r }; o.drown = true; o.pit = wall === 'voragine'; } break; }      // chi vola si ferma sulla riva
      if (wall === 'roccia') { o.rock = true; break; }
      if (unitAt(q, r)) { o.crash = unitAt(q, r); break; }
      o.land = { q, r };
    }
    return o;
  }
  const warded = u => S.zones.some(z => z.kind === 'cupola' && z.side === u.side && z.until >= S.round && z.cells.some(([q, r]) => q === u.q && r === u.r));
  const burning = u => S.zones.some(z => z.kind === 'rogo' && z.side !== u.side && z.until >= S.round && z.cells.some(([q, r]) => q === u.q && r === u.r));
  /* Nemici che il gigante scuote arrivando in (q, r): le reclute al riparo non contano */
  const stompTargets = (u, q, r) => C(u).terremoto ? S.units.filter(e => e.side !== u.side && e.hp > 0 && !e.novice && hexDist(q, r, e.q, e.r) === 1) : [];
  const fellTree = c => { if (!c?.tree) return false; delete c.wall; delete c.tree; delete c.prop; c.rock = 0; return true; };

  function outcome(att, def) {
    const A = C(att), dist = hexDist(att.q, att.r, def.q, def.r), far = dist > 1, ran = att.moved >= 2;
    const Kc = capoOf(att.side), Kd = capoOf(def.side);
    const post = far && siteAt(att.q, att.r)?.mira || 0;
    let dmg = ((far ? att.danno + post : closeHit(att) + att.lama + (A.assalto && ran ? A.assalto : 0)) + (Kc.impeto && ran ? Kc.impeto : 0)) * (def.tower && A.torri || 1);
    if (Kd.scaglie && !def.tower && dist >= 3) dmg = Math.max(1, dmg - Kd.scaglie);
    const o = { dmg, far, land: null, crash: null, rock: false, edge: false, fall: false, drown: false, pit: false, kill: false, ret: 0, stun: false, mute: false, ward: false, lost: 0, near: [], blast: 0 };
    if (warded(def)) { o.dmg = 0; o.ward = true; return o; }                          // sotto la cupola non succede niente
    let hp = def.hp - dmg;
    if (hp > 0 && !far && !C(def).fermo) {
      if (A.spinge && (!A.rincorsa || ran)) {
        const a = toCube(att.q, att.r), d = toCube(def.q, def.r);
        Object.assign(o, shove(def, { x: d.x - a.x, y: d.y - a.y, z: d.z - a.z }, A.spinge + (Kc.sfondamento || 0)));
        if (o.rock || o.crash) hp -= URTO;
      }
    }
    o.lost = o.drown || o.fall ? def.hp : Math.min(def.hp, def.hp - hp);
    o.kill = o.drown || o.fall || hp <= 0;
    const at = o.land || def, { scoppio = 0 } = Kc;
    o.near = scoppio ? alive(def.side).filter(e => e !== def && hexDist(e.q, e.r, def.q, def.r) === 1) : []; o.blast = scoppio;
    o.stun = !!A.pietrifica && !o.kill && !def.tower && !def.awake && !isStone(def);
    o.mute = !!A.distrae && !o.kill && !def.tower && !def.answered && !isStone(def);
    if (!o.kill && !far && !def.tower && !o.stun && !isStone(def) && !A.distrae && !def.answered && hexDist(att.q, att.r, at.q, at.r) === 1) o.ret = closeHit(def) + (Kd.zanne || 0);
    return o;
  }

  const select = u => { S.active = u.id; u.from = { q: u.q, r: u.r }; };
  function move(u, q, r, d) {
    u.q = q; u.r = r; u.moved += d; on.step(u); on.log(u.side, `${label(u)} si sposta in <b>${hexLabel(q, r)}</b>.`);
    const n = d > 0 && !u.stomped ? C(u).terremoto || 0 : 0;
    if (!n) return;
    const foes = stompTargets(u, q, r).filter(e => !warded(e));
    const trees = neighbors(q, r).filter(([a, b]) => inBoard(a, b)).map(([a, b]) => S.map.cells.get(key(a, b))).filter(c => c?.tree);
    if (!foes.length && !trees.length) return;
    u.stomped = true;
    if (foes.length) on.log(u.side, `&nbsp;&nbsp;↳ <b>Terremoto</b>: ${foes.length === 1 ? label(foes[0]) : `${foes.length} nemici`} ${foes.length === 1 ? 'perde' : 'perdono'} ${hearts(n)}.`);
    if (trees.length) { for (const c of trees) fellTree(c); on.log(u.side, `&nbsp;&nbsp;↳ <b>Terremoto</b>: ${trees.length === 1 ? 'un albero viene sradicato' : `${trees.length} alberi vengono sradicati`}.`); }
    for (const e of foes) if (e.hp > 0) hurt(e, n, 160);
    checkOver();
  }
  /* Finché non ha colpito, una pedina può tornare da dov'era partita; dopo il terremoto no */
  function undo(u) { if (u.attacked || !u.moved || u.stomped) return false; Object.assign(u, u.from, { moved: 0 }); return true; }

  /* Quel che succede a chi è stato spinto: sposta, annega, cade nel vuoto o urta */
  function settle(def, o) {
    if (o.land && !o.fall) { def.q = o.land.q; def.r = o.land.r; def.slid = true; }
    if (o.fall) { def.hp = 0; on.fx(def, 'ko', 260); on.log(def.side, `&nbsp;&nbsp;↳ ${label(def)} cade nel vuoto: <b>fuori gioco</b>.`); }
    else if (o.drown) { def.hp = 0; on.fx(def, o.pit ? 'nero' : 'azzurro', 260); on.log(def.side, `&nbsp;&nbsp;↳ ${label(def)} ${o.pit ? 'cade nella voragine' : 'finisce in acqua'}: <b>fuori gioco</b>.`); }
    else if (o.rock || o.crash) {
      on.log(def.side, `&nbsp;&nbsp;↳ <b>Urto</b> contro ${o.edge ? 'il muro' : o.rock ? 'una roccia' : label(o.crash)}.`);
      hurt(def, URTO, 320);
      if (o.crash) hurt(o.crash, URTO, 320);
    }
  }

  function attack(att, def) {
    const o = outcome(att, def);
    att.attacked = true;
    on.clash(att, def, o.far);
    on.log(att.side, `${label(att)} ${o.far ? 'tira a' : 'attacca'} ${label(def)}.`);
    hurt(def, o.dmg, o.far ? 260 : 120);
    settle(def, o);
    if (o.kill && att.hp > 0 && capoOf(att.side).preda) heal(att, capoOf(att.side).preda, 'Il capo del lupo');
    if (o.near.length) { on.log(att.side, '&nbsp;&nbsp;↳ <b>Scoppio</b>'); for (const e of o.near) if (e.hp > 0) hurt(e, o.blast, 320); }
    if (o.mute) def.answered = true;
    if (C(att).fugge) att.moved = Math.min(att.moved, att.vel - C(att).fugge);
    if (o.ret) { def.answered = true; on.log(def.side, `&nbsp;&nbsp;↳ <b>Risposta</b> di ${label(def)}.`); hurt(att, o.ret, 420); }
    if (o.stun) {                                                                // se deve ancora muovere perde questa mossa, se no la prossima
      if (def.done) def.stunned = true; else Object.assign(def, { done: true, awake: true, idle: 'pietra' });
      on.log(def.side, `&nbsp;&nbsp;↳ ${label(def)} <b>diventa pietra</b> e perde la mossa.`);
    }
    if (C(att).ricarica) att.reload = true;
    checkOver();
    return o;
  }

  /* ---------- Lancio delle magie ---------- */
  const around = (q, r, n) => { const out = []; for (let b = 0; b < ROWS; b++) for (let a = 0; a < COLS; a++) if (inBoard(a, b) && hexDist(q, r, a, b) <= n) out.push([a, b]); return out; };
  function lineCells(q, r, dir, len) {
    const out = [], c = toCube(q, r), d = DIRS[dir];
    for (let k = 0; k < len; k++) { const [a, b] = fromCube(c.x + d.x * k, c.y + d.y * k, c.z + d.z * k); if (!inBoard(a, b)) break; out.push([a, b]); }
    return out;
  }
  /* Dove crescono gli alberi del Bosco Vivo: gli esagoni liberi più vicini al punto scelto, mai accanto a una torre */
  function treeCells(n, q, r) {
    const towers = ['A', 'B'].map(towerOf);
    return around(q, r, 3).filter(([a, b]) => !isWall(a, b) && !unitAt(a, b) && !S.map.cells.get(key(a, b)).site && towers.every(t => hexDist(t.q, t.r, a, b) > 1))
      .sort((x, y) => hexDist(q, r, ...x) - hexDist(q, r, ...y) || x[1] - y[1] || x[0] - y[0]).slice(0, n);
  }
  /* Gli esagoni che una magia tocca, per l'anteprima e per il lancio */
  function spellCells(bg, forza, tgt) {
    const sp = SPELLS[bg], i = forza - 1;
    if (bg === 'verde') return treeCells(sp.alberi[i], tgt.q, tgt.r);
    if (sp.kind === 'zona') return around(tgt.q, tgt.r, sp.raggio[i]);
    if (sp.kind === 'amico') return around(tgt.q, tgt.r, sp.vicini[i] ? 1 : 0);
    if (sp.kind === 'linea') return lineCells(tgt.q, tgt.r, tgt.dir ?? 0, sp.lung[i]);
    return [[tgt.q, tgt.r]];
  }
  /* Bersagli validi di una magia: esagoni (zona, linea) o pedine */
  function spellTargets(side, bg) {
    const kind = SPELLS[bg].kind;
    if (kind === 'amico') return alive(side).map(u => ({ q: u.q, r: u.r }));
    if (kind === 'nemico') return alive(sideOf(side)).map(u => ({ q: u.q, r: u.r }));
    return around(0, 0, 99).map(([q, r]) => ({ q, r }));
  }
  const canCast = (u, bg) => { const m = magie(u.side).find(x => x.bg === bg); return !!m && !S.over && !u.done && !u.attacked && S.turn === u.side && S.mana[u.side] >= m.costo; };
  function cast(u, bg, tgt) {
    if (!SPELLS[bg] || !canCast(u, bg)) return null;
    const m = magie(u.side).find(x => x.bg === bg), sp = SPELLS[bg], i = m.forza - 1, side = u.side, other = unitAt(tgt.q, tgt.r);
    if (!inBoard(tgt.q, tgt.r)) return null;
    if (sp.kind === 'amico' && !(other && other.side === side && !other.tower)) return null;
    if (sp.kind === 'nemico' && !(other && other.side !== side && !other.tower)) return null;
    if (sp.kind === 'linea' && !(tgt.dir >= 0 && tgt.dir < 6)) return null;
    S.mana[side] -= m.costo; u.attacked = true;
    const cells = spellCells(bg, m.forza, tgt), foes = alive(sideOf(side)).concat(towerOf(sideOf(side))), inside = list => list.filter(e => e.hp > 0 && cells.some(([q, r]) => q === e.q && r === e.r));
    on.log(side, `${label(u)} lancia <b>${sp.name}</b>, forza ${m.forza}.`);
    on.banner(sp.name, bg);
    cells.forEach(([q, r], k) => on.fx({ q, r }, sp.fx, k * 40, k > 0));
    if (bg === 'oro') S.zones.push({ kind: 'cupola', side, cells, until: S.round + sp.dura[i] });
    else if (bg === 'argento') {
      heal(other, sp.cura[i], sp.name);
      for (const v of inside(alive(side))) if (v !== other && sp.vicini[i]) heal(v, sp.vicini[i], sp.name);
      if (m.forza === 3 && isStone(other)) { other.stunned = false; if (other.idle === 'pietra') Object.assign(other, { idle: '', done: false, awake: false }); on.log(side, `&nbsp;&nbsp;↳ ${label(other)} <b>torna di carne</b>.`); }
    } else if (bg === 'rosso') {
      S.zones.push({ kind: 'rogo', side, cells, until: S.round + sp.brucia[i] });
      let burned = 0; for (const [q, r] of cells) if (fellTree(S.map.cells.get(key(q, r)))) burned++;
      if (burned) on.log(side, `&nbsp;&nbsp;↳ <b>Rogo</b>: ${burned === 1 ? 'un albero brucia' : `${burned} alberi bruciano`}.`);
      for (const e of inside(foes)) hurt(e, sp.danno[i], 250);
    } else if (bg === 'azzurro') {
      const hit = inside(foes).filter(e => !e.tower && !C(e).fermo).sort((a, b) => hexDist(tgt.q, tgt.r, b.q, b.r) - hexDist(tgt.q, tgt.r, a.q, a.r));
      for (const e of hit) { if (warded(e)) { hurt(e, 1); continue; } settle(e, shove(e, DIRS[tgt.dir], sp.spinta[i])); if (e.hp > 0 && sp.danno[i]) hurt(e, sp.danno[i], 300); }
    } else if (bg === 'nero') {
      hurt(other, sp.danno[i] >= 99 ? C(other).fermo ? 4 : other.hp : sp.danno[i], 300);
      if (other.hp <= 0 && sp.voragine[i]) { const c = S.map.cells.get(key(other.q, other.r)); c.wall = 'voragine'; c.until = S.round + sp.voragine[i]; }
    } else if (bg === 'verde') {
      for (const [q, r] of cells) { const c = S.map.cells.get(key(q, r)); Object.assign(c, { wall: 'roccia', prop: (q + r) % 2 ? 'pino' : 'cipresso', rock: 1 + (q * 3 + r) % 4, tree: true }); }
      const near = foes.filter(e => e.hp > 0 && !e.tower && cells.some(([q, r]) => hexDist(q, r, e.q, e.r) === 1));
      for (const e of near) { e.rooted = true; e.rootedRound = S.round + (e.done ? 1 : 0); on.log(e.side, `&nbsp;&nbsp;↳ ${label(e)} <b>resta radicato</b>.`); if (sp.morso[i]) hurt(e, sp.morso[i], 300); }
    }
    checkOver();
    return { cells, bg, forza: m.forza };
  }

  /* Fine della mossa: tocca all'altra squadra, se ha ancora pedine da muovere */
  function endMove(u) {
    if (S.over) return;
    if (C(u).cura && u.hp > 0) {
      const a = alive(u.side).filter(o => o !== u && o.hp < o.maxHp && hexDist(o.q, o.r, u.q, u.r) === 1).sort((x, y) => (y.maxHp - y.hp) - (x.maxHp - x.hp) || x.id - y.id)[0];
      if (a) heal(a, C(u).cura, label(u));
    }
    if (u.hp > 0 && !u.tower && burning(u)) { on.log(u.side, `Il fuoco brucia ${label(u)}.`); hurt(u, 1, 100); if (checkOver()) return; }
    Object.assign(u, { done: true, awake: false, rooted: false, rootedRound: 0 });
    S.active = null;
    if (ready(sideOf(S.turn)).length) S.turn = sideOf(S.turn);
    else if (!ready(S.turn).length) startRound(S.round + 1);
  }
  function finish(over, why) { S.over = over; S.why = why; S.active = null; on.log('sys', `<b>${over === 'draw' ? 'Pareggio' : 'Vince ' + (over === 'win' ? 'la squadra 1' : 'la squadra 2')}.</b> ${why}`, 'sep'); }
  function checkOver() {
    if (S.over) return true;
    const down = side => !towerOf(side).hp || !alive(side).length, a = down('A'), b = down('B');
    if (!a && !b) return false;
    const n = a ? 1 : 2;
    finish(a && b ? 'draw' : a ? 'lose' : 'win', a && b ? 'Le due casate sono cadute insieme.' : towerOf(a ? 'A' : 'B').hp ? `Le pedine della squadra ${n} sono state eliminate.` : `La torre della squadra ${n} è caduta.`);
    return true;
  }

  /* ---------- IA: prova ogni pedina, ogni esagono e ogni bersaglio, e sceglie la mossa che rende di più ---------- */
  const worth = u => u.tower ? 0 : 2 + u.danno + (u.done ? 0 : 1);          // togliere di mezzo chi deve ancora muovere vale di più
  function stepsTo(goals, fly) {
    const dist = new Map(goals.map(g => [key(g.q, g.r), 0]));
    let edge = goals.map(g => [g.q, g.r]);
    for (let d = 1; edge.length; d++) {
      const next = [];
      for (const [q, r] of edge) for (const [a, b] of neighbors(q, r)) if (inBoard(a, b) && !dist.has(key(a, b)) && (fly || !isWall(a, b))) { dist.set(key(a, b), d); next.push([a, b]); }
      edge = next;
    }
    return (q, r) => dist.get(key(q, r)) ?? 30;
  }
  function danger(u, q, r) {
    const foes = alive(sideOf(u.side)).filter(e => !e.reload && !e.stunned), hit = foes.filter(e => hexDist(q, r, e.q, e.r) <= e.vel + (C(e).range || 1));        // chi è in un tempio, per l'IA, rischia un po' meno
    const wet = !C(u).fermo && hit.some(e => C(e).spinge) && neighbors(q, r).some(([a, b]) => !inBoard(a, b) ? S.map.edge === 'vuoto' : !C(u).fly && wallAt(S.map, a, b) === 'acqua');
    return hit.reduce((n, e) => n + e.danno * (e.done ? .5 : 1), 0) + (wet ? 3 : 0);
  }
  function rate(u, e, o, w) {
    let s = o.lost * (e.tower ? 1.4 * w : 1) + (o.kill ? (e.tower ? 1000 : worth(e)) : 0) - o.ret - (o.ret >= u.hp ? worth(u) : 0) + (o.stun ? e.danno * (e.done ? .8 : 1.2) : 0);
    if (o.crash) s += (o.crash.side === u.side ? -1.2 : 1) * (URTO * (o.crash.tower ? 1.4 : 1) + (o.crash.hp <= URTO ? worth(o.crash) + (o.crash.tower ? 1000 : 0) : 0));
    for (const v of o.near) s += Math.min(o.blast, v.hp) + (v.hp <= o.blast ? worth(v) : 0);
    if (o.mute) s += .5 * Math.min(2, alive(u.side).filter(a => !a.done).length - 1) * Math.min(1, closeHit(e) / 2);
    if (o.land && !o.kill) { const t = towerOf(u.side); s += .15 * (hexDist(o.land.q, o.land.r, t.q, t.r) - hexDist(e.q, e.r, t.q, t.r)) + .3 * alive(u.side).filter(a => a !== u && !a.done && hexDist(a.q, a.r, o.land.q, o.land.r) <= (C(a).range || 1)).length; }
    if (o.kill && capoOf(u.side).preda) s += Math.min(capoOf(u.side).preda, u.maxHp - u.hp);
    return s;
  }
  const FOCUS = { A: 1, B: 1 };
  /* Difficoltà dell'IA: 0 = facile, 1 = difficile (forza piena). Si abbassa solo il lato del computer;
     il bilanciamento IA-contro-IA (tools/campioni.mjs e i test) resta a 1 per entrambi. */
  const DIFFICULTY = { A: 1, B: 1 };
  const MANA_VALE = 1.4;                              // quanto vale per l'IA un punto di mana: lancia solo se la magia rende più di così
  const hitGain = (e, d, w) => { const lost = Math.min(d, e.hp); return lost * (e.tower ? 1.4 * w : 1) + (lost >= e.hp ? (e.tower ? 1000 : worth(e)) : 0); };
  /* La magia che rende di più in questo momento, con il bersaglio, oppure null */
  function bestSpell(side) {
    const w = FOCUS[side], foes = [...alive(sideOf(side)), towerOf(sideOf(side))].filter(e => !warded(e)), mine = [...alive(side), towerOf(side)];
    let best = null;
    const keep = (m, tgt, gain) => { const score = gain - MANA_VALE * m.costo; if (score > 0 && (!best || score > best.score)) best = { m, tgt, score }; };
    for (const m of magie(side)) {
      if (S.mana[side] < m.costo) continue;
      const sp = SPELLS[m.bg], i = m.forza - 1, inside = (cells, list) => list.filter(e => cells.some(([q, r]) => q === e.q && r === e.r));
      if (m.bg === 'oro') for (const a of mine) {
        const cells = spellCells('oro', m.forza, a), got = inside(cells, mine).filter(u => !warded(u));
        keep(m, { q: a.q, r: a.r }, got.reduce((n, u) => n + Math.min(u.hp, danger(u, u.q, u.r)) * .8 * (1 + sp.dura[i] * .5), 0));
      } else if (m.bg === 'argento') for (const a of alive(side)) {
        const near = alive(side).filter(v => v !== a && hexDist(v.q, v.r, a.q, a.r) <= (sp.vicini[i] ? 1 : 0));
        keep(m, { q: a.q, r: a.r }, 1.2 * (Math.min(sp.cura[i], a.maxHp - a.hp) + near.reduce((n, v) => n + Math.min(sp.vicini[i], v.maxHp - v.hp), 0)) + (m.forza === 3 && isStone(a) ? a.danno : 0));
      } else if (m.bg === 'rosso') for (const c of new Map(foes.flatMap(e => around(e.q, e.r, 1).map(p => [key(...p), p]))).values()) {
        const cells = spellCells('rosso', m.forza, { q: c[0], r: c[1] });
        keep(m, { q: c[0], r: c[1] }, inside(cells, foes).reduce((n, e) => n + hitGain(e, sp.danno[i], w) + (e.tower ? 0 : .35 * sp.brucia[i]), 0));
      } else if (m.bg === 'nero') for (const e of foes) { if (!e.tower) keep(m, { q: e.q, r: e.r }, hitGain(e, sp.danno[i] >= 99 ? C(e).fermo ? 4 : e.hp : sp.danno[i], w)); }
      else if (m.bg === 'verde') for (const c of new Map(foes.filter(e => !e.tower).flatMap(e => around(e.q, e.r, 1).map(p => [key(...p), p]))).values()) {
        const trees = treeCells(sp.alberi[i], c[0], c[1]);
        keep(m, { q: c[0], r: c[1] }, foes.filter(e => !e.tower && trees.some(([q, r]) => hexDist(q, r, e.q, e.r) === 1)).reduce((n, e) => n + (e.done ? .3 : 1) * e.danno * .9 + Math.min(sp.morso[i], e.hp) + (e.hp <= sp.morso[i] ? worth(e) : 0), 0));
      } else if (m.bg === 'azzurro') for (const e of foes) {
        if (e.tower || C(e).fermo) continue;
        for (let dir = 0; dir < 6; dir++) for (const back of [0, 1]) {
          const c = toCube(e.q, e.r), d = DIRS[dir], [q, r] = fromCube(c.x - d.x * back, c.y - d.y * back, c.z - d.z * back);
          if (!inBoard(q, r)) continue;
          const hit = inside(lineCells(q, r, dir, sp.lung[i]), foes).filter(v => !v.tower && !C(v).fermo);
          keep(m, { q, r, dir }, hit.reduce((n, v) => {
            const o = shove(v, d, sp.spinta[i]), dead = o.fall || o.drown, bump = o.rock || o.crash ? Math.min(URTO, v.hp) : 0;
            return n + hitGain(v, sp.danno[i], w) * .8 + (dead ? worth(v) + v.hp : bump + (bump >= v.hp ? worth(v) : 0) + (o.crash ? (o.crash.side === side ? -1.2 : 1) * URTO : 0)) + .12 * sp.spinta[i];
          }, 0));
        }
      }
    }
    return best;
  }
  /* Mossa a caso tra quelle legali: alle difficoltà basse l'IA ogni tanto sbaglia del tutto */
  function randomPlan(side) {
    const mine = ready(side);
    if (!mine.length) return null;
    const u = mine[Math.floor(Math.random() * mine.length)];
    const cells = [...reachable(u).values()];
    const dest = cells[Math.floor(Math.random() * cells.length)] || { q: u.q, r: u.r, d: 0 };
    const was = { q: u.q, r: u.r, moved: u.moved };
    Object.assign(u, { q: dest.q, r: dest.r, moved: dest.d });
    const ts = targetsOf(u);
    const target = ts.length && Math.random() < .5 ? ts[Math.floor(Math.random() * ts.length)] : null;
    Object.assign(u, was);
    return { u, dest, target, spell: null, score: -Infinity };
  }
  function plan(side) {
    const d = DIFFICULTY[side] ?? 1;
    const foes = [...alive(sideOf(side)), towerOf(sideOf(side))], bold = S.round > 3 ? .3 : 1;
    if (d < 1 && Math.random() < (1 - d) * .35) return randomPlan(side);  // a difficoltà basse ogni tanto una mossa a caso
    let best = null;
    const noise = () => (Math.random() * 2 - 1) * (1 - d) * 3;            // rumore sul punteggio: una mossa buona, non sempre la migliore
    const by = new Map(), keep = p => { p.score += noise(); if (!by.has(p.u) || p.score > by.get(p.u)) by.set(p.u, p.score); if (!best || p.score > best.score) best = p; };
    for (const u of ready(side)) {
      const steps = stepsTo(foes, C(u).fly), d0 = steps(u.q, u.r), was = { q: u.q, r: u.r, moved: u.moved };
      for (const i of reachable(u).values()) {
        Object.assign(u, was); const risk = danger(u, i.q, i.r) / u.hp;
        Object.assign(u, { q: i.q, r: i.r, moved: i.d });
        const tremor = i.d > 0 && C(u).terremoto ? C(u).terremoto : 0;
        const stunned = tremor ? stompTargets(u, i.q, i.r).filter(e => !warded(e)) : [];
        const stompGain = stunned.reduce((n, e) => n + hitGain(e, tremor, FOCUS[side]), 0);
        const slain = new Set(stunned.filter(e => e.hp <= tremor));
        for (const e of targetsOf(u)) {
          if (slain.has(e)) continue;
          const hp = e.hp, shaken = tremor && stunned.includes(e);
          if (shaken) e.hp -= tremor;
          const o = outcome(u, e);
          e.hp = hp;
          keep({ u, dest: i, target: e, score: rate(u, e, o, FOCUS[side]) + stompGain - risk * .5 });
        }
        const st = siteAt(i.q, i.r), gain = st ? (st.cura ? Math.min(st.cura, u.maxHp - u.hp) * .6 : C(u).range ? .6 : 0) : 0;
        keep({ u, dest: i, target: null, score: gain - 2 + (d0 - steps(i.q, i.r)) * .35 + stompGain - risk * bold - i.d * .01 });
        Object.assign(u, was);
      }
    }
    const sp = d >= .6 ? bestSpell(side) : null;                          // le magie ottimizzate solo da difficoltà media in su
    if (sp && (!best || sp.score > best.score)) {                         // lancia la pedina che avrebbe fatto meno
      const u = ready(side).sort((a, b) => by.get(a) - by.get(b) || a.id - b.id)[0];
      return { u, dest: { q: u.q, r: u.r, d: 0 }, target: null, spell: { bg: sp.m.bg, tgt: sp.tgt }, score: sp.score };
    }
    return best;
  }
  /* Aquila: dopo il colpo va dove rischia meno */
  function retreat(u) {
    if (!C(u).fugge || u.hp <= 0) return null;
    const to = [...reachable(u).values()].sort((a, b) => danger(u, a.q, a.r) - danger(u, b.q, b.r) || a.d - b.d)[0];
    return to && to.d ? to : null;
  }

  globalThis.Campioni = { CREATURES, ROSTER, FORMS, PER_FIGURA, TINT, tintFor, COMP, FOCUS, DIFFICULTY, MAX_ROUNDS, RECRUIT_EVERY, TINTS, on, company, hashSeed, randomSeed, opponentFromSeed, COLS, ROWS, HW, HH, FL, PR, VBW, VBH, hexCenter, key, inBoard, neighbors, hexDist,
    TERRAIN, makeMap, isWall, newGame, startRound, unitById, unitAt, alive, towerOf, ready, canAct, sideOf, activeUnit, reachable, canHit, isStone, targetsOf, CAPI, CAPO_COSTO, SITE, siteAt, SPELLS, MANA_MAX, DIRS, magie, spellCells, spellTargets, canCast, cast, warded, burning, shove, lineCells, treeCells, stompTargets, outcome, closeHit, select, move, undo, attack, endMove, plan, retreat, hearts };
})();
