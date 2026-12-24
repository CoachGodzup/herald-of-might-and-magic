/* A game in progress: rounds, moves, attacks and spells. */
import { CAPO_COSTO } from './chiefs.ts';
import { COMP, FORMS, PER_FIGURA, capoOf, magie } from './company.ts';
import { CREATURES } from './creatures.ts';
import { COLS, DIRS, ROWS, fromCube, hexDist, hexLabel, hexLine, inBoard, key, neighbors, toCube } from './hex.ts';
import { SITE, makeMap, wallAt } from './map.ts';
import { hashSeed } from './random.ts';
import { MANA_MAX, SPELLS } from './spells.ts';
import { tintFor } from './tinctures.ts';
import type {
  Cube,
  Field,
  FormId,
  GameState,
  Hex,
  Hooks,
  MapCell,
  Outcome,
  Pair,
  Result,
  Shove,
  Side,
  SpellTarget,
  Step,
  Tincture,
  TinctureEffect,
  Unit
} from './types.ts';

export const MAX_ROUNDS = 20,
  RECRUIT_EVERY = 3;
/** Damage of a collision. */
export const URTO = 1;
const TOWER_AT: Pair = [0, 4];
/* le due pedine della stessa figura partono vicine; davanti alla torre resta il posto per le reclute */
const OTTO: Pair[] = [
    [1, 0],
    [1, 1],
    [1, 2],
    [1, 3],
    [1, 5],
    [1, 6],
    [1, 7],
    [1, 8]
  ],
  DEPLOY: Record<FormId, Pair[]> = { semplice: OTTO.slice(1, 7), bipartito: OTTO, quadripartito: OTTO };
const place = (side: Side, [q, r]: Pair): Hex => ({ q: side === 'A' ? q : COLS - 1 - (r & 1) - q, r });

/* ---------- Partita ---------- */
export let S: GameState;
export const siteAt = (q: number, r: number) => {
  const site = S?.map.cells.get(key(q, r))?.site;
  return site ? SITE[site] : null;
};
const isRock = (q: number, r: number) => wallAt(S.map, q, r) === 'roccia';
export const isWall = (q: number, r: number) => !!wallAt(S.map, q, r);
/* La pagina ci attacca registro, suoni e animazioni; senza pagina non fanno nulla */
export const on: Hooks = { log() {}, float() {}, fx() {}, clash() {}, step() {}, banner() {} };
export const sideOf = (s: Side): Side => (s === 'A' ? 'B' : 'A');
export const C = (u: Unit) => CREATURES[u.cre];
export const unitById = (id: number) => S.units.find(u => u.id === id) || null;
export const unitAt = (q: number, r: number) => S.units.find(u => u.hp > 0 && u.q === q && u.r === r) || null;
export const alive = (side: Side) => S.units.filter(u => u.side === side && u.hp > 0 && !u.tower);
export const towerOf = (side: Side) => S.units.find(u => u.tower && u.side === side)!;
/* Una pedina che non può muoversi, attaccare né lanciare perde il turno e non va scelta */
export const canAct = (u: Unit | null): boolean => {
  if (!u || u.tower || u.hp <= 0 || u.done) return false;
  if ([...reachable(u).values()].some(x => x.d > 0)) return true;
  if (targetsOf(u).length) return true;
  return magie(u.side).some(m => S.mana[u.side] >= m.costo && spellTargets(u.side, m.bg).length > 0);
};
export const ready = (side: Side) => alive(side).filter(canAct);
export const activeUnit = () => (S.active == null ? null : unitById(S.active));
export const hearts = (n: number) => `${n} di salute`;

/** A field of the shield, or the tower. */
type Recruit = Partial<Omit<Field, 'cre'>> & Pick<Unit, 'cre'>;
const NO_EFFECT: TinctureEffect = {};
function muster(side: Side, f: Recruit, at: Hex, recruit = false): Unit {
  const D = CREATURES[f.cre],
    tower = f.cre === 'torre',
    K = tower ? {} : capoOf(side);
  const M = tower || f.nat ? NO_EFFECT : tintFor(f.cre, f.animal ?? null) || NO_EFFECT;
  const lama = D.range ? 0 : (K.lama || 0) + (M.lama || 0);
  const cuori = Math.max(1, D.cuori + (M.salute || 0));
  const full = Math.max(1, cuori + (tower ? 0 : FORMS[COMP[side].forma].bonus) - (K.text ? CAPO_COSTO : 0)),
    hp = full + ((recruit && K.recluta) || 0); // le reclute escono sempre con tutta la salute
  const u: Unit = {
    id: S.units.length + 1,
    side,
    cre: f.cre,
    donna: f.donna,
    tower: f.cre === 'torre',
    tid: f.nat ? null : f.animal || null,
    recruit,
    hp,
    maxHp: hp,
    vel: D.vel + (D.vel ? (M.vel || 0) + (D.fermo && K.passiLento != null ? K.passiLento : K.passi || 0) : 0),
    danno: Math.max(1, D.danno + (M.danno || 0)) + ((D.ruolo === 'tiro' && K.mira) || 0),
    vicino: Math.max(1, (D.vicino || D.danno) + (M.danno || 0)),
    lama,
    q: at.q,
    r: at.r,
    moved: 0,
    attacked: false,
    done: false,
    answered: false,
    stunned: false,
    reload: false,
    awake: false,
    idle: '',
    from: null,
    stomped: false
  };
  S.units.push(u);
  return u;
}
export function newGame(seed: string): GameState {
  S = {
    seed,
    map: makeMap(seed),
    first: hashSeed('primo:' + seed) % 2 ? 'A' : 'B',
    round: 0,
    turn: 'A',
    active: null,
    units: [],
    over: null,
    why: '',
    late: false,
    mana: { A: 0, B: 0 },
    zones: []
  };
  for (const side of ['A', 'B'] as const) {
    const { forma, fields } = COMP[side];
    DEPLOY[forma].forEach((at, i) =>
      muster(side, fields[Math.floor(i / FORMS[forma].figures / PER_FIGURA)], place(side, at))
    );
  }
  for (const side of ['A', 'B'] as const) muster(side, { cre: 'torre' }, place(side, TOWER_AT));
  return S;
}

/* Inizio round: cure e tiri delle torri, reclute, e chi è di pietra o ricarica salta la mossa */
export function startRound(n: number): void {
  if (n > MAX_ROUNDS) {
    const sum = (side: Side) => alive(side).reduce((t, u) => t + u.hp, 0),
      d = towerOf('A').hp - towerOf('B').hp || sum('A') - sum('B');
    S.late = true;
    return finish(
      d > 0 ? 'win' : d < 0 ? 'lose' : 'draw',
      `Dopo ${MAX_ROUNDS} round ${d ? 'ha resistito meglio chi ha vinto' : 'le due casate sono pari'}.`
    );
  }
  S.round = n;
  S.active = null;
  on.log('sys', `— Round ${n} —`, 'sep');
  S.zones = S.zones.filter(z => z.until >= n);
  for (const c of S.map.cells.values())
    if (c.wall === 'voragine' && c.until! < n) {
      delete c.wall;
      delete c.until;
    }
  for (const side of ['A', 'B'] as const)
    S.mana[side] = Math.min(MANA_MAX, S.mana[side] + 1 + (capoOf(side).mana || 0));
  for (const u of S.units) {
    if (u.rooted && n > (u.rootedRound || 0)) {
      u.rooted = false;
      u.rootedRound = 0;
    }
    u.idle = u.stunned ? 'pietra' : u.reload ? 'ricarica' : '';
    if (u.stunned) u.awake = true;
    u.novice = false;
    Object.assign(u, {
      moved: 0,
      attacked: false,
      answered: false,
      done: !!u.idle,
      stunned: false,
      reload: false,
      stomped: false
    });
  }
  for (const u of S.units)
    if (u.hp > 0 && burning(u)) {
      on.log(u.side, `Il fuoco brucia ${label(u)}.`);
      hurt(u, 1, 100);
    }
  if (checkOver()) return;
  for (const u of S.units) {
    const s = !u.tower && u.hp > 0 && siteAt(u.q, u.r);
    if (s && s.cura) heal(u, s.cura, 'Il tempio');
  }
  for (const side of ['A', 'B'] as const) {
    const t = towerOf(side);
    for (const u of alive(side)) if (hexDist(u.q, u.r, t.q, t.r) === 1) heal(u, 1, 'La torre');
    const { cura = 0, ogni = RECRUIT_EVERY } = capoOf(side);
    if (cura) for (const u of alive(side)) heal(u, cura, 'Il capo di Malta');
    if (n % ogni === 0) recruit(side, n / ogni - 1);
  }
  for (const side of [S.first, sideOf(S.first)]) {
    const t = towerOf(side),
      d = (e: Unit) => hexDist(t.q, t.r, e.q, e.r);
    const e = alive(sideOf(side))
      .filter(e => d(e) <= C(t).range!)
      .sort((a, b) => d(a) - d(b) || a.hp - b.hp || a.id - b.id)[0];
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
function recruit(side: Side, k: number): void {
  const t = towerOf(side),
    foe = towerOf(sideOf(side)),
    f = COMP[side].fields[k % COMP[side].fields.length];
  const at = neighbors(t.q, t.r)
    .filter(([q, r]) => inBoard(q, r) && !isWall(q, r) && !unitAt(q, r))
    .sort((a, b) => hexDist(...a, foe.q, foe.r) - hexDist(...b, foe.q, foe.r) || a[1] - b[1])[0];
  if (!at) return on.log(side, 'La torre è circondata: nessuna recluta.');
  const u = muster(side, f, { q: at[0], r: at[1] }, true);
  u.novice = true;
  on.fx(u, 'cura');
  on.log(side, `Dalla torre esce una recluta: ${label(u)}, ${hearts(u.hp)}. Per questo round è al riparo.`);
  const { rinforzo } = capoOf(side);
  if (rinforzo)
    for (const a of alive(side)) {
      a.maxHp += rinforzo;
      a.hp += rinforzo;
      on.float(a, '+1', 'heal');
    }
}
const label = (u: Unit) => `<b>${u.tower ? 'Torre' : CREATURES[u.cre].name} (squadra ${u.side === 'A' ? 1 : 2})</b>`;

function heal(u: Unit, n: number, who: string): void {
  const gain = Math.min(n, u.maxHp - u.hp);
  if (!gain) return;
  u.hp += gain;
  on.float(u, `+${gain}`, 'heal');
  on.fx(u, 'cura');
  on.log(u.side, `${who} ridà ${hearts(gain)} a ${label(u)}.`);
}
function hurt(u: Unit, n: number, wait = 0): void {
  if (n > 0 && warded(u)) {
    on.float(u, '0', 'ward');
    on.fx(u, 'scudo', wait);
    on.log(u.side, `&nbsp;&nbsp;↳ ${label(u)} è <b>al riparo nella cupola</b>.`);
    return;
  }
  const loss = Math.min(n, u.hp);
  u.hp -= loss;
  on.float(u, `-${loss}`, 'dmg');
  on.fx(u, u.hp ? 'colpo' : 'ko', wait);
  on.log(
    u.side,
    `&nbsp;&nbsp;↳ ${label(u)} perde ${hearts(loss)}${u.hp ? `, gliene resta ${u.hp}` : ': <b>fuori gioco</b>'}.`
  );
}

/* ---------- Mosse ---------- */
export function reachable(u: Unit): Map<string, Step> {
  if (u.rooted) return new Map([[key(u.q, u.r), { q: u.q, r: u.r, d: 0 }]]);
  const res = new Map([[key(u.q, u.r), { q: u.q, r: u.r, d: 0 }]]),
    seen = new Set(res.keys());
  let edge = [{ q: u.q, r: u.r }];
  for (let d = 1; d <= u.vel - u.moved && edge.length; d++) {
    const next: Hex[] = [];
    for (const c of edge)
      for (const [q, r] of neighbors(c.q, c.r)) {
        const k = key(q, r);
        if (!inBoard(q, r) || seen.has(k)) continue;
        const stop = isWall(q, r) || !!unitAt(q, r);
        if (stop && !C(u).fly) continue;
        seen.add(k);
        next.push({ q, r });
        if (!stop) res.set(k, { q, r, d });
      }
    edge = next;
  }
  return res;
}
export function canHit(u: Unit, e: Unit, q = u.q, r = u.r): boolean {
  if (e.novice) return false; // la recluta è al riparo fino al round dopo
  const d = hexDist(q, r, e.q, e.r);
  if (d <= 1) return d === 1;
  return (
    d <= (C(u).range || 1) &&
    !hexLine(q, r, e.q, e.r)
      .slice(1, d)
      .some(([a, b]) => isRock(a, b))
  );
}
export const targetsOf = (u: Unit) =>
  u.attacked ? [] : S.units.filter(e => e.side !== u.side && e.hp > 0 && canHit(u, e));
export const isStone = (u: Unit) => u.stunned || u.idle === 'pietra';
export const closeHit = (u: Unit) => u.vicino;

/* Tutto quello che succede con un attacco, senza farlo: lo usano anteprima, IA e attacco vero, così non possono dire cose diverse. */
/* Dove finisce chi viene spinto di `steps` esagoni lungo il vettore dv (in coordinate cubiche), senza spostarlo */
export function shove(def: Unit, dv: Cube, steps: number): Shove {
  const o: Shove = { land: null, rock: false, edge: false, fall: false, drown: false, pit: false, crash: null },
    d = toCube(def.q, def.r);
  for (let k = 1; k <= steps; k++) {
    const [q, r] = fromCube(d.x + dv.x * k, d.y + dv.y * k, d.z + dv.z * k),
      wall = inBoard(q, r) ? wallAt(S.map, q, r) : 'bordo';
    if (wall === 'bordo') {
      // fuori dalla plancia: nel vuoto si cade, contro il muro si urta
      if (S.map.edge === 'vuoto') {
        o.land = { q, r };
        o.fall = true;
      } else {
        o.rock = true;
        o.edge = true;
      }
      break;
    }
    if (wall === 'acqua' || wall === 'voragine') {
      if (!C(def).fly) {
        o.land = { q, r };
        o.drown = true;
        o.pit = wall === 'voragine';
      }
      break;
    } // chi vola si ferma sulla riva
    if (wall === 'roccia') {
      o.rock = true;
      break;
    }
    if (unitAt(q, r)) {
      o.crash = unitAt(q, r);
      break;
    }
    o.land = { q, r };
  }
  return o;
}
export const warded = (u: Unit) =>
  S.zones.some(
    z =>
      z.kind === 'cupola' && z.side === u.side && z.until >= S.round && z.cells.some(([q, r]) => q === u.q && r === u.r)
  );
export const burning = (u: Unit) =>
  S.zones.some(
    z =>
      z.kind === 'rogo' && z.side !== u.side && z.until >= S.round && z.cells.some(([q, r]) => q === u.q && r === u.r)
  );
/* Nemici che il gigante scuote arrivando in (q, r): le reclute al riparo non contano */
export const stompTargets = (u: Unit, q: number, r: number) =>
  C(u).terremoto
    ? S.units.filter(e => e.side !== u.side && e.hp > 0 && !e.novice && hexDist(q, r, e.q, e.r) === 1)
    : [];
const fellTree = (c: MapCell | undefined) => {
  if (!c?.tree) return false;
  delete c.wall;
  delete c.tree;
  delete c.prop;
  c.rock = 0;
  return true;
};

export function outcome(att: Unit, def: Unit): Outcome {
  const A = C(att),
    dist = hexDist(att.q, att.r, def.q, def.r),
    far = dist > 1,
    ran = att.moved >= 2;
  const Kc = capoOf(att.side),
    Kd = capoOf(def.side);
  const post = (far && siteAt(att.q, att.r)?.mira) || 0;
  let dmg =
    ((far ? att.danno + post : closeHit(att) + att.lama + (A.assalto && ran ? A.assalto : 0)) +
      (Kc.impeto && ran ? Kc.impeto : 0)) *
    ((def.tower && A.torri) || 1);
  if (Kd.scaglie && !def.tower && dist >= 3) dmg = Math.max(1, dmg - Kd.scaglie);
  const o: Outcome = {
    dmg,
    far,
    land: null,
    crash: null,
    rock: false,
    edge: false,
    fall: false,
    drown: false,
    pit: false,
    kill: false,
    ret: 0,
    stun: false,
    mute: false,
    ward: false,
    lost: 0,
    near: [],
    blast: 0
  };
  if (warded(def)) {
    o.dmg = 0;
    o.ward = true;
    return o;
  } // sotto la cupola non succede niente
  let hp = def.hp - dmg;
  if (hp > 0 && !far && !C(def).fermo) {
    if (A.spinge && (!A.rincorsa || ran)) {
      const a = toCube(att.q, att.r),
        d = toCube(def.q, def.r);
      Object.assign(o, shove(def, { x: d.x - a.x, y: d.y - a.y, z: d.z - a.z }, A.spinge + (Kc.sfondamento || 0)));
      if (o.rock || o.crash) hp -= URTO;
    }
  }
  o.lost = o.drown || o.fall ? def.hp : Math.min(def.hp, def.hp - hp);
  o.kill = o.drown || o.fall || hp <= 0;
  const at = o.land || def,
    { scoppio = 0 } = Kc;
  o.near = scoppio ? alive(def.side).filter(e => e !== def && hexDist(e.q, e.r, def.q, def.r) === 1) : [];
  o.blast = scoppio;
  o.stun = !!A.pietrifica && !o.kill && !def.tower && !def.awake && !isStone(def);
  o.mute = !!A.distrae && !o.kill && !def.tower && !def.answered && !isStone(def);
  if (
    !o.kill &&
    !far &&
    !def.tower &&
    !o.stun &&
    !isStone(def) &&
    !A.distrae &&
    !def.answered &&
    hexDist(att.q, att.r, at.q, at.r) === 1
  )
    o.ret = closeHit(def) + (Kd.zanne || 0);
  return o;
}

export const select = (u: Unit): void => {
  S.active = u.id;
  u.from = { q: u.q, r: u.r };
};
export function move(u: Unit, q: number, r: number, d: number): void {
  u.q = q;
  u.r = r;
  u.moved += d;
  on.step(u);
  on.log(u.side, `${label(u)} si sposta in <b>${hexLabel(q, r)}</b>.`);
  const n = d > 0 && !u.stomped ? C(u).terremoto || 0 : 0;
  if (!n) return;
  const foes = stompTargets(u, q, r).filter(e => !warded(e));
  const trees = neighbors(q, r)
    .filter(([a, b]) => inBoard(a, b))
    .map(([a, b]) => S.map.cells.get(key(a, b)))
    .filter(c => c?.tree);
  if (!foes.length && !trees.length) return;
  u.stomped = true;
  if (foes.length)
    on.log(
      u.side,
      `&nbsp;&nbsp;↳ <b>Terremoto</b>: ${foes.length === 1 ? label(foes[0]) : `${foes.length} nemici`} ${foes.length === 1 ? 'perde' : 'perdono'} ${hearts(n)}.`
    );
  if (trees.length) {
    for (const c of trees) fellTree(c);
    on.log(
      u.side,
      `&nbsp;&nbsp;↳ <b>Terremoto</b>: ${trees.length === 1 ? 'un albero viene sradicato' : `${trees.length} alberi vengono sradicati`}.`
    );
  }
  for (const e of foes) if (e.hp > 0) hurt(e, n, 160);
  checkOver();
}
/* Finché non ha colpito, una pedina può tornare da dov'era partita; dopo il terremoto no */
export function undo(u: Unit): boolean {
  if (u.attacked || !u.moved || u.stomped) return false;
  Object.assign(u, u.from, { moved: 0 });
  return true;
}

/* Quel che succede a chi è stato spinto: sposta, annega, cade nel vuoto o urta */
function settle(def: Unit, o: Shove): void {
  if (o.land && !o.fall) {
    def.q = o.land.q;
    def.r = o.land.r;
    def.slid = true;
  }
  if (o.fall) {
    def.hp = 0;
    on.fx(def, 'ko', 260);
    on.log(def.side, `&nbsp;&nbsp;↳ ${label(def)} cade nel vuoto: <b>fuori gioco</b>.`);
  } else if (o.drown) {
    def.hp = 0;
    on.fx(def, o.pit ? 'nero' : 'azzurro', 260);
    on.log(
      def.side,
      `&nbsp;&nbsp;↳ ${label(def)} ${o.pit ? 'cade nella voragine' : 'finisce in acqua'}: <b>fuori gioco</b>.`
    );
  } else if (o.rock || o.crash) {
    on.log(
      def.side,
      `&nbsp;&nbsp;↳ <b>Urto</b> contro ${o.edge ? 'il muro' : o.rock ? 'una roccia' : label(o.crash!)}.`
    );
    hurt(def, URTO, 320);
    if (o.crash) hurt(o.crash, URTO, 320);
  }
}

export function attack(att: Unit, def: Unit): Outcome {
  const o = outcome(att, def);
  att.attacked = true;
  on.clash(att, def, o.far);
  on.log(att.side, `${label(att)} ${o.far ? 'tira a' : 'attacca'} ${label(def)}.`);
  hurt(def, o.dmg, o.far ? 260 : 120);
  settle(def, o);
  const { preda } = capoOf(att.side),
    { fugge } = C(att);
  if (o.kill && att.hp > 0 && preda) heal(att, preda, 'Il capo del lupo');
  if (o.near.length) {
    on.log(att.side, '&nbsp;&nbsp;↳ <b>Scoppio</b>');
    for (const e of o.near) if (e.hp > 0) hurt(e, o.blast, 320);
  }
  if (o.mute) def.answered = true;
  if (fugge) att.moved = Math.min(att.moved, att.vel - fugge);
  if (o.ret) {
    def.answered = true;
    on.log(def.side, `&nbsp;&nbsp;↳ <b>Risposta</b> di ${label(def)}.`);
    hurt(att, o.ret, 420);
  }
  if (o.stun) {
    // se deve ancora muovere perde questa mossa, se no la prossima
    if (def.done) def.stunned = true;
    else Object.assign(def, { done: true, awake: true, idle: 'pietra' });
    on.log(def.side, `&nbsp;&nbsp;↳ ${label(def)} <b>diventa pietra</b> e perde la mossa.`);
  }
  if (C(att).ricarica) att.reload = true;
  checkOver();
  return o;
}

/* ---------- Lancio delle magie ---------- */
export const around = (q: number, r: number, n: number): Pair[] => {
  const out: Pair[] = [];
  for (let b = 0; b < ROWS; b++)
    for (let a = 0; a < COLS; a++) if (inBoard(a, b) && hexDist(q, r, a, b) <= n) out.push([a, b]);
  return out;
};
export function lineCells(q: number, r: number, dir: number, len: number): Pair[] {
  const out: Pair[] = [],
    c = toCube(q, r),
    d = DIRS[dir];
  for (let k = 0; k < len; k++) {
    const [a, b] = fromCube(c.x + d.x * k, c.y + d.y * k, c.z + d.z * k);
    if (!inBoard(a, b)) break;
    out.push([a, b]);
  }
  return out;
}
/* Dove crescono gli alberi del Bosco Vivo: gli esagoni liberi più vicini al punto scelto, mai accanto a una torre */
export function treeCells(n: number, q: number, r: number): Pair[] {
  const towers = (['A', 'B'] as const).map(towerOf);
  return around(q, r, 3)
    .filter(
      ([a, b]) =>
        !isWall(a, b) &&
        !unitAt(a, b) &&
        !S.map.cells.get(key(a, b))!.site &&
        towers.every(t => hexDist(t.q, t.r, a, b) > 1)
    )
    .sort((x, y) => hexDist(q, r, ...x) - hexDist(q, r, ...y) || x[1] - y[1] || x[0] - y[0])
    .slice(0, n);
}
/* Gli esagoni che una magia tocca, per l'anteprima e per il lancio */
export function spellCells(bg: Tincture, forza: number, tgt: SpellTarget): Pair[] {
  const sp = SPELLS[bg],
    i = forza - 1;
  if (bg === 'verde') return treeCells(SPELLS.verde.alberi[i], tgt.q, tgt.r);
  if (sp.kind === 'zona' && 'raggio' in sp) return around(tgt.q, tgt.r, sp.raggio[i]);
  if (sp.kind === 'amico') return around(tgt.q, tgt.r, sp.vicini[i] ? 1 : 0);
  if (sp.kind === 'linea') return lineCells(tgt.q, tgt.r, tgt.dir ?? 0, sp.lung[i]);
  return [[tgt.q, tgt.r]];
}
/* Bersagli validi di una magia: esagoni (zona, linea) o pedine */
export function spellTargets(side: Side, bg: Tincture): Hex[] {
  const kind = SPELLS[bg].kind;
  if (kind === 'amico') return alive(side).map(u => ({ q: u.q, r: u.r }));
  if (kind === 'nemico') return alive(sideOf(side)).map(u => ({ q: u.q, r: u.r }));
  return around(0, 0, 99).map(([q, r]) => ({ q, r }));
}
export const canCast = (u: Unit, bg: Tincture) => {
  const m = magie(u.side).find(x => x.bg === bg);
  return !!m && !S.over && !u.done && !u.attacked && S.turn === u.side && S.mana[u.side] >= m.costo;
};
export function cast(u: Unit, bg: Tincture, tgt: SpellTarget) {
  if (!SPELLS[bg] || !canCast(u, bg)) return null;
  const m = magie(u.side).find(x => x.bg === bg)!,
    sp = SPELLS[bg],
    i = m.forza - 1,
    side = u.side,
    other = unitAt(tgt.q, tgt.r);
  if (!inBoard(tgt.q, tgt.r)) return null;
  if (sp.kind === 'amico' && !(other && other.side === side && !other.tower)) return null;
  if (sp.kind === 'nemico' && !(other && other.side !== side && !other.tower)) return null;
  if (sp.kind === 'linea' && !(tgt.dir! >= 0 && tgt.dir! < 6)) return null;
  S.mana[side] -= m.costo;
  u.attacked = true;
  const cells = spellCells(bg, m.forza, tgt),
    foes = alive(sideOf(side)).concat(towerOf(sideOf(side))),
    inside = (list: Unit[]) => list.filter(e => e.hp > 0 && cells.some(([q, r]) => q === e.q && r === e.r));
  on.log(side, `${label(u)} lancia <b>${sp.name}</b>, forza ${m.forza}.`);
  on.banner(sp.name, bg);
  cells.forEach(([q, r], k) => on.fx({ q, r }, sp.fx, k * 40, k > 0));
  if (bg === 'oro') S.zones.push({ kind: 'cupola', side, cells, until: S.round + SPELLS.oro.dura[i] });
  else if (bg === 'argento') {
    const { cura, vicini } = SPELLS.argento,
      mate = other!;
    heal(mate, cura[i], sp.name);
    for (const v of inside(alive(side))) if (v !== mate && vicini[i]) heal(v, vicini[i], sp.name);
    if (m.forza === 3 && isStone(mate)) {
      mate.stunned = false;
      if (mate.idle === 'pietra') Object.assign(mate, { idle: '', done: false, awake: false });
      on.log(side, `&nbsp;&nbsp;↳ ${label(mate)} <b>torna di carne</b>.`);
    }
  } else if (bg === 'rosso') {
    S.zones.push({ kind: 'rogo', side, cells, until: S.round + SPELLS.rosso.brucia[i] });
    let burned = 0;
    for (const [q, r] of cells) if (fellTree(S.map.cells.get(key(q, r)))) burned++;
    if (burned)
      on.log(side, `&nbsp;&nbsp;↳ <b>Rogo</b>: ${burned === 1 ? 'un albero brucia' : `${burned} alberi bruciano`}.`);
    for (const e of inside(foes)) hurt(e, SPELLS.rosso.danno[i], 250);
  } else if (bg === 'azzurro') {
    const { spinta, danno } = SPELLS.azzurro,
      hit = inside(foes)
        .filter(e => !e.tower && !C(e).fermo)
        .sort((a, b) => hexDist(tgt.q, tgt.r, b.q, b.r) - hexDist(tgt.q, tgt.r, a.q, a.r));
    for (const e of hit) {
      if (warded(e)) {
        hurt(e, 1);
        continue;
      }
      settle(e, shove(e, DIRS[tgt.dir!], spinta[i]));
      if (e.hp > 0 && danno[i]) hurt(e, danno[i], 300);
    }
  } else if (bg === 'nero') {
    const { danno, voragine } = SPELLS.nero,
      foe = other!;
    hurt(foe, danno[i] >= 99 ? (C(foe).fermo ? 4 : foe.hp) : danno[i], 300);
    if (foe.hp <= 0 && voragine[i]) {
      const c = S.map.cells.get(key(foe.q, foe.r))!;
      c.wall = 'voragine';
      c.until = S.round + voragine[i];
    }
  } else if (bg === 'verde') {
    for (const [q, r] of cells) {
      const c = S.map.cells.get(key(q, r))!;
      Object.assign(c, {
        wall: 'roccia',
        prop: (q + r) % 2 ? 'pino' : 'cipresso',
        rock: 1 + ((q * 3 + r) % 4),
        tree: true
      });
    }
    const near = foes.filter(e => e.hp > 0 && !e.tower && cells.some(([q, r]) => hexDist(q, r, e.q, e.r) === 1));
    for (const e of near) {
      e.rooted = true;
      e.rootedRound = S.round + (e.done ? 1 : 0);
      on.log(e.side, `&nbsp;&nbsp;↳ ${label(e)} <b>resta radicato</b>.`);
      if (SPELLS.verde.morso[i]) hurt(e, SPELLS.verde.morso[i], 300);
    }
  }
  checkOver();
  return { cells, bg, forza: m.forza };
}

/* Fine della mossa: tocca all'altra squadra, se ha ancora pedine da muovere */
export function endMove(u: Unit): void {
  if (S.over) return;
  const { cura } = C(u);
  if (cura && u.hp > 0) {
    const a = alive(u.side)
      .filter(o => o !== u && o.hp < o.maxHp && hexDist(o.q, o.r, u.q, u.r) === 1)
      .sort((x, y) => y.maxHp - y.hp - (x.maxHp - x.hp) || x.id - y.id)[0];
    if (a) heal(a, cura, label(u));
  }
  if (u.hp > 0 && !u.tower && burning(u)) {
    on.log(u.side, `Il fuoco brucia ${label(u)}.`);
    hurt(u, 1, 100);
    if (checkOver()) return;
  }
  Object.assign(u, { done: true, awake: false, rooted: false, rootedRound: 0 });
  S.active = null;
  if (ready(sideOf(S.turn)).length) S.turn = sideOf(S.turn);
  else if (!ready(S.turn).length) startRound(S.round + 1);
}
function finish(over: Result, why: string): void {
  S.over = over;
  S.why = why;
  S.active = null;
  on.log(
    'sys',
    `<b>${over === 'draw' ? 'Pareggio' : 'Vince ' + (over === 'win' ? 'la squadra 1' : 'la squadra 2')}.</b> ${why}`,
    'sep'
  );
}
function checkOver(): boolean {
  if (S.over) return true;
  const down = (side: Side) => !towerOf(side).hp || !alive(side).length,
    a = down('A'),
    b = down('B');
  if (!a && !b) return false;
  const n = a ? 1 : 2;
  finish(
    a && b ? 'draw' : a ? 'lose' : 'win',
    a && b
      ? 'Le due casate sono cadute insieme.'
      : towerOf(a ? 'A' : 'B').hp
        ? `Le pedine della squadra ${n} sono state eliminate.`
        : `La torre della squadra ${n} è caduta.`
  );
  return true;
}
