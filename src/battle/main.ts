/* The battle page. The rules are in src/core. */
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/battle.css';
import '../styles/components.css';
import * as G from '../core/rules.ts';
import {
  CAPI,
  CAPO_COSTO,
  COLS,
  COMP,
  CREATURES,
  FORMS,
  HH,
  HW,
  MANA_MAX,
  PR,
  ROWS,
  SPELLS,
  TERRAIN,
  activeUnit,
  company,
  hearts,
  hexCenter,
  inBoard,
  isStone,
  key,
  lineCells,
  magie,
  on,
  opponentFromSeed,
  outcome,
  randomSeed,
  reachable,
  ready,
  sideOf,
  spellCells,
  targetsOf,
  towerOf,
  unitAt,
  unitById
} from '../core/rules.ts';
import type {
  CreatureId,
  Field,
  FloatKind,
  FxKind,
  GameState,
  Hex,
  KnownSpell,
  Outcome,
  Pair,
  Point,
  Side,
  SpellSpec,
  SpellTarget,
  Step,
  Tincture,
  Unit
} from '../core/types.ts';
import { tokenHdUrl, tokenUrl, vfxUrl, type Drawing } from '../shared/assets.ts';
import * as audio from '../shared/audio.ts';
import { play as sound } from '../shared/audio.ts';
import { CHIEF_LOOKS, badge } from '../shared/chief.ts';
import { $, closest, esc } from '../shared/dom.ts';
import { LOOKS, OLD_CREATURES, SHIELD_PATH, drawingOf } from '../shared/heraldry.ts';
import { isBeast, isChief, isForm, isTincture } from '../shared/guards.ts';
import { drawIcons, icon, type IconName } from '../shared/icons.ts';
import {
  SHIELD_2_KEY,
  SHIELD_KEY,
  hashParam,
  packShield,
  read,
  readShield,
  setAddress,
  shieldFromHash,
  write,
  type SavedShield
} from '../shared/storage.ts';
import { achievementSvg, armsSvg } from './arms.ts';
import { fitBoard, initZoom, zoomBy } from './camera.ts';
import { FX_MS, VFX, calm, fxSvg, type Effect, type Shot } from './effects.ts';
import { edgePath, hexVerts, pts, reachBorderSvg, type Vertex } from './hexes.ts';
import { DECOR, SPAN, SPRITES, TREES, propSvg, shadeHex } from './scenery.ts';

type Battle = GameState & { fx: (Effect | Shot)[] };
interface LogLine {
  side: Side | 'sys';
  html: string;
  cls: string;
}
interface Floater extends Point {
  text: string;
  kind: FloatKind;
  t0: number;
}
/** Arrow left for a moment where a unit was pushed. */
interface Trail {
  from: Point;
  to: Point;
  t0: number;
}
/** What the pointer is on: an enemy to hit or a hex to walk to. */
interface Aim {
  act?: Unit;
  foe?: Unit;
  o?: Outcome;
  step?: Step;
}
interface Interface {
  hover: Pair | null;
  /** The blow the computer is about to give. */
  show: Aim | null;
  /** Chosen spell, waiting for its target. */
  spell: { bg: Tincture; start: Hex | null } | null;
  /** Spell that cannot be cast, explained in the hint. */
  note: Tincture | null;
}
/** Hexes to highlight, by key. */
interface BoardContext {
  act: Unit | null;
  reach: Map<string, Step>;
  atk: Set<string>;
  primary: Set<string>;
  splash: Set<string>;
  pick: Set<string>;
  spellKind: 'difesa' | 'offensiva' | null;
}

/** The shields as saved by the editor, and the seeds they came from. */
const shields: Record<Side, SavedShield | null> = { A: null, B: null };
const seeds: Record<Side, string | null> = { A: null, B: null };
const tokenId = (u: Unit) => `tk-${drawingOf(u.cre, u.donna)}-${u.tid || 'nat'}`;
const siteNote = (): string => {
  const site = ui.hover && G.siteAt(...ui.hover);
  return site ? ` · ${site.name}: ${site.text}` : '';
};

const BASE_FACE_RIGHT: Record<string, boolean> = {
  leone: false,
  aquila: false,
  grifone: true,
  cinghiale: false,
  lupo: false,
  viverna: false,
  serpente: false,
  cavallo: false,
  centauro: true,
  arciere: false,
  fuciliere: true,
  torre: true,
  fante: false,
  cavaliere: true,
  gigante: true,
  'gigante-femmina': false,
  albero: true,
  angelo: true
};
const artFlip = (cre: Drawing, side: Side) => !!BASE_FACE_RIGHT[cre] !== (side === 'A');

function pushFx(u: Hex, kind: FxKind, wait = 0, quiet = false): void {
  const c = hexCenter(u.q, u.r),
    fx: Effect = { x: c.x, y: c.y, kind, t0: now() + wait };
  S.fx.push(fx);
  if (kind !== 'colpo' && !quiet) sound(kind, wait);
  const game = S;
  setTimeout(() => {
    game.fx = game.fx.filter(f => f !== fx);
    if (game === S && !S.over) render();
  }, FX_MS + wait);
}

const SIDE_COL = { A: '#a32a2a', B: '#27588f' };

let S: Battle,
  duo = false,
  lockUntil = 0,
  aiTimer = 0,
  currentSeed = 'classico',
  log: LogLine[] = [],
  floats: Floater[] = [],
  trails: Trail[] = [];
let editHref = 'index.html'; // link to the editor with the current shield
const now = () => performance.now();
const ui: Interface = { hover: null, show: null, spell: null, note: null }; // note: magia che non si può lanciare, spiegata nel suggerimento         // spell: magia scelta, in attesa del bersaglio         // show: colpo che il computer sta per dare
const seat = (): Side => (duo ? S.turn : 'A');
const mine = () => !S.over && S.turn === seat() && now() >= lockUntil;
const unitName = (u: Unit) =>
  u.tower
    ? 'Torre'
    : `${CREATURES[u.cre].name} ${u.tid ? LOOKS[u.tid][CREATURES[u.cre].fem ? 'adjF' : 'adjM'] : 'al naturale'}`;

function applyShield(o: SavedShield | null, side: Side = 'A'): boolean {
  if (!o || !isForm(o.forma) || !Array.isArray(o.campi)) return false;
  const fields: Field[] = [];
  for (let i = 0; i < FORMS[o.forma].fields; i++) {
    const c = o.campi[i] || {},
      nat = !!c.nat;
    if (!isTincture(c.sfondo) || (!nat && (!isTincture(c.animale) || c.animale === c.sfondo))) return false;
    fields.push({
      bg: c.sfondo,
      animal: nat || !isTincture(c.animale) ? null : c.animale,
      cre: isBeast(c.cre) ? c.cre : OLD_CREATURES[c.cre ?? ''] || 'leone',
      nat,
      donna: !!c.donna
    });
  }
  const raw = String(o.nome || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 24);
  COMP[side] = company(
    !raw
      ? duo
        ? `Squadra ${side === 'A' ? 1 : 2}`
        : 'Casa senza nome'
      : /^casa(\s|$)/i.test(raw)
        ? raw
        : 'Casa ' + raw,
    o.forma,
    fields,
    isChief(o.capo) ? o.capo : null
  );
  seeds[side] =
    String(o.seme || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12) || null;
  shields[side] = o;
  return true;
}

/* ---------- Agganci delle regole ---------- */
on.log = (side, html, cls = '') => {
  log.push({ side, html, cls });
  if (log.length > 120) log.shift();
};
on.float = (u, text, kind) => {
  const f: Floater = { ...hexCenter(u.q, u.r), text, kind, t0: now() + (kind === 'dmg' ? 150 : 0) };
  f.y -= 22 * floats.filter(o => o.x === f.x && Math.abs(o.t0 - f.t0) < 300).length;
  floats.push(f);
  setTimeout(() => {
    floats = floats.filter(o => o !== f);
  }, 1500);
};
on.fx = pushFx;
let bannerTimer = 0;
on.banner = (text, bg) => {
  const b = $('banner'),
    board = $('board');
  b.innerHTML = `<b style="--c:${LOOKS[bg].hex === '#1B1B1F' ? '#6a4fa0' : LOOKS[bg].hex}">${esc(text)}!</b>`;
  board.classList.remove('shake');
  if (!calm.matches) {
    void board.getBoundingClientRect();
    board.classList.add('shake');
  }
  clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => {
    b.innerHTML = '';
    board.classList.remove('shake');
  }, 1700);
};
on.clash = (a, d, far) => {
  animateClash(a, d, far);
  sound('colpo');
};
on.step = u => sound(CREATURES[u.cre].fly ? 'volo' : 'passo');

function newGame(seed?: string | null): void {
  clearTimeout(aiTimer);
  currentSeed = seed ? String(seed).trim().toLowerCase().slice(0, 32) || randomSeed() : randomSeed();
  if (!duo) COMP.B = opponentFromSeed(currentSeed);
  log = [];
  floats = [];
  trails = [];
  ui.hover = ui.show = ui.spell = ui.note = null;
  anims.clear();
  lastPos.clear();
  S = Object.assign(G.newGame(currentSeed), { fx: [] });
  on.log(
    'sys',
    `<b>${S.map.name}</b>: ${esc(COMP.A.name)} contro ${esc(COMP.B.name)}. Abbatti la torre nemica o elimina tutte le pedine. Ai bordi: ${S.map.edge === 'vuoto' ? '<b>il vuoto</b>, chi viene spinto fuori è eliminato' : '<b>un muro</b>, chi vi viene spinto perde 1 di salute'}.`
  );
  for (const s of ['A', 'B'] as const) {
    const { capo } = COMP[s],
      K = capo && CHIEF_LOOKS[capo],
      text = capo && `${CHIEF_LOOKS[capo].name}: ${CAPI[capo].text}. Costa ${CAPO_COSTO} di salute a ogni pedina`;
    $('house' + s).textContent = COMP[s].name;
    $('capo' + s).innerHTML = K
      ? `<svg viewBox="0 0 40 40" role="img" aria-label="${esc(text)}"><title>${esc(text)}</title><rect x="1.5" y="1.5" width="37" height="37" fill="${K.bg}" stroke="#e9b93c" stroke-width="3"/>${badge(K, 20, 20, 29)}</svg>`
      : '';
  }
  $<HTMLAnchorElement>('btnEdit').href = editHref;
  $('btnRematch').lastChild!.textContent = duo ? 'Stessa mappa' : 'Stesso avversario';
  const seme = (side: Side, text: string) => (seeds[side] ? `${text}: <code>${seeds[side]}</code><br>` : '');
  $('seedLine').innerHTML =
    `Lo sfondo di ogni campo dà una magia.<br>${duo ? seme('A', 'Seme dello scudo 1') + seme('B', 'Seme dello scudo 2') : seme('A', 'Seme del tuo scudo')}${duo ? 'Mappa' : 'Avversario'}: <code>#seed=${esc(currentSeed)}</code>`;
  buildBoard();
  G.startRound(1);
  setAddress('#seed=' + encodeURIComponent(currentSeed) + (duo ? '&due=1' : ''));
  nextTurn();
}
function nextTurn() {
  render();
  if (!S.over && !duo && S.turn === 'B') aiTimer = window.setTimeout(aiTurn, 650);
}
function endMove(u: Unit): void {
  const was = S.turn;
  ui.spell = ui.note = null;
  G.endMove(u);
  if (duo && S.turn !== was) lockUntil = now() + 350; // cambio di mano: un doppio clic non muove la pedina dell'altro
  nextTurn();
}

/* ---------- In alto: round, torri, chi deve ancora muovere ---------- */
function renderStatus() {
  $('roundLabel').textContent = `Round ${S.round}`;
  const a = towerOf('A'),
    b = towerOf('B');
  $('balanceBar').innerHTML =
    `<span>${icon('torre')}${a.hp}</span><span class="track"><i style="width:${(a.hp + b.hp ? (a.hp / (a.hp + b.hp)) * 100 : 50).toFixed(1)}%"></i></span><span>${b.hp}${icon('torre')}</span>`;
  document.querySelectorAll('.team-num').forEach((el, i) => el.classList.toggle('now', !S.over && S.turn === 'AB'[i]));
  for (const s of ['A', 'B'] as const) {
    const n = ready(s).length;
    $(s === 'A' ? 'ownMagic' : 'rivalMagic').textContent =
      `Mana ${S.mana[s]}/${MANA_MAX} · ` +
      (n ? `${n === 1 ? 'resta 1 pedina' : `restano ${n} pedine`}` : 'ha finito il round');
  }
  const chip = (u: Unit) => {
    const stuck = !u.done && !G.canAct(u),
      t = `${unitName(u)}, squadra ${u.side === 'A' ? 1 : 2}, ${hearts(u.hp)}${u.done ? ', ha già mosso' : stuck ? ', intrappolata: perde il turno' : ''}`;
    return `<li class="${u.id === S.active ? 'active' : u.done || stuck ? 'done' : ''}" data-chip="${u.id}" style="--c:${SIDE_COL[u.side]}" title="${t}" aria-label="${t}"><img src="${tokenUrl(drawingOf(u.cre, u.donna), u.tid)}" alt="" draggable="false"${artFlip(drawingOf(u.cre, u.donna), u.side) ? ' style="transform:scaleX(-1)"' : ''}></li>`;
  };
  paint(
    $('initiative'),
    G.alive('A').map(chip).join('') + '<li class="vs" aria-hidden="true"></li>' + G.alive('B').map(chip).join('')
  );
  const ov = $('overlay');
  if (!S.over) {
    ov.innerHTML = '';
    return;
  }
  const lost = S.over === 'lose' && !duo,
    draw = S.over === 'draw',
    side = S.over === 'lose' ? 'B' : 'A';
  if (ov.innerHTML) return;
  ov.innerHTML = `<div class="overlay"><div class="cornice ov-card">${draw ? '' : achievementSvg(side)}<div class="ov-txt">${draw ? '' : `<div class="ov-segno">${icon(lost ? 'sconfitta' : 'vittoria')}</div>`}<h2 class="titolo">${draw ? 'Pareggio' : lost ? 'Sconfitta' : 'Vittoria!'}</h2><p>${draw ? '' : `${esc(COMP[side].name)} vince in ${S.round} round. `}${S.why}</p><div class="ov-btns"><button type="button" class="chunk gold" id="btnAgain">${icon('attacco')}Nuova battaglia</button><a class="chunk" href="${editHref}">${icon('scudo')}${duo ? 'Modifica scudi' : 'Modifica scudo'}</a></div></div></div></div>`;
}

function buildBoard() {
  const sprites = Object.entries(SPRITES)
    .filter(([k]) => !k.startsWith('tile-'))
    .map(([k, s]) => `<image id="sc-${k}" href="${s.src}" x="${-s.w / 2}" y="${-s.h}" width="${s.w}" height="${s.h}"/>`)
    .join('');
  const tiles = Object.keys(TERRAIN)
    .map(
      t =>
        `<image id="tile-${t}" href="${SPRITES['tile-' + t].src}" x="${-HW}" y="${-HH}" width="${2 * HW}" height="${2 * HH}" preserveAspectRatio="none"/>`
    )
    .join('');
  const looks = new Map(S.units.map(u => [tokenId(u), tokenHdUrl(drawingOf(u.cre, u.donna), u.tid)]));
  const tokens = [...looks]
    .map(([id, href]) => `<image id="${id}" href="${href}" x="-32" y="-46" width="64" height="64"/>`)
    .join('');
  fitBoard();
  $('board').innerHTML =
    `<defs>${sprites}${tiles}${tokens}<marker id="punta" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.200" markerHeight="3.200" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#ffd23e"/></marker></defs>` +
    ['hexlayer', 'artlayer', 'barlayer', 'prevlayer', 'fxlayer', 'floatlayer']
      .map(c => `<g class="${c}"></g>`)
      .join('');
}

function hexSvg(q: number, r: number, ctx: BoardContext): string {
  const c = hexCenter(q, r),
    k = key(q, r),
    g = S.map.cells.get(k)!,
    low = g.tile === 'acqua' ? 6 : 0,
    v = hexVerts({ x: c.x, y: c.y + low }),
    top = pts(v),
    col = TERRAIN[g.tile];
  const down = ([x, y]: Vertex): Vertex => [x, y + PR - low]; // l'acqua sta un po' più in basso: si vede la riva
  const face = (fill: string, stroke: string, w: number, dash = false) =>
    `<polygon points="${top}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"${dash ? ' stroke-dasharray="5 3"' : ''}/>`;
  const rch = ctx.reach.get(k),
    off = ctx.spellKind === 'offensiva';
  let ov = '';
  const site = g.site
    ? `<g pointer-events="none"><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 6).toFixed(1)}" rx="34" ry="16" fill="rgba(255,226,130,.28)" stroke="#ffe9a3" stroke-width="2" stroke-dasharray="5 4"/>${propSvg([g.site, c.x, c.y + (g.site === 'tempio' ? 20 : 22), g.site === 'tempio' ? 0.78 : 0.62])}</g>`
    : '';
  if (ctx.act && !S.over && ctx.act.q === q && ctx.act.r === r) ov = face('rgba(255,214,110,.3)', 'none', 0);
  if (rch && rch.d > 0) ov = face('rgba(190,222,255,.3)', 'rgba(226,237,255,.5)', 1.1);
  if (ctx.pick.has(k)) ov = face('rgba(255,255,255,.22)', '#fff', 2, true);
  if (ctx.atk.has(k)) ov = face('rgba(232,84,68,.6)', '#ffd0c7', 3);
  if (ctx.primary.has(k))
    ov = off ? face('rgba(240,110,50,.6)', '#ffe0c4', 3) : face('rgba(60,190,150,.6)', '#c8f5e6', 3);
  else if (ctx.splash.has(k))
    ov = off ? face('rgba(240,110,50,.24)', '#ffd9bd', 1.4, true) : face('rgba(60,190,150,.24)', '#c8f5e6', 1.4, true);
  return `<g class="hex" data-hex data-q="${q}" data-r="${r}">
    <polygon points="${pts([v[2], v[3], down(v[3]), down(v[2])])}" fill="${shadeHex(col, 0.6)}"/><polygon points="${pts([v[3], v[4], down(v[4]), down(v[3])])}" fill="${shadeHex(col, 0.72)}"/>
    ${face(col, col, 1)}<use href="#tile-${g.tile}" transform="translate(${c.x.toFixed(1)} ${(c.y + low).toFixed(1)}) scale(${(q * 7 + r * 5) % 3 ? 1 : -1} ${(q * 3 + r * 11) % 4 > 1 ? 1 : -1})"/>${g.shade ? face(g.shade, 'none', 0) : ''}${face('none', 'rgba(255,255,255,.22)', 1)}${g.decor ? `<g transform="translate(${(c.x + g.x!).toFixed(1)} ${(c.y + g.y!).toFixed(1)})">${DECOR[g.decor](g.petal)}</g>` : ''}${g.span ? `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})">${SPAN[g.span]}</g>` : ''}${site}${ov}<polygon class="lit" points="${top}" fill="#fff"/></g>`;
}
const at = (u: Unit) => {
  const c = hexCenter(u.q, u.r);
  return `transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"`;
};
const SIZE: Partial<Record<CreatureId, number>> = { gigante: 1.5, torre: 1.75 };
/* Il gigante copre le tre righe dietro di lui: se lì c'è qualcuno diventa semitrasparente */
const hides = (u: Unit) =>
  (SIZE[u.cre] || 1) > 2 &&
  S.units.some(
    o =>
      o !== u &&
      o.hp > 0 &&
      o.r < u.r &&
      u.r - o.r <= 3 &&
      Math.abs(hexCenter(o.q, o.r).x - hexCenter(u.q, u.r).x) < HW * 1.2
  );
const tokenUse = (u: Unit) =>
  `<use href="#${tokenId(u)}" transform="translate(0 18) scale(${(artFlip(drawingOf(u.cre, u.donna), u.side) ? -1 : 1) * (SIZE[u.cre] || 1)} ${SIZE[u.cre] || 1}) translate(0 -18)"/>`;
function unitArtSvg(u: Unit): string {
  const free =
    mine() &&
    u.side === S.turn &&
    !u.done &&
    !u.tower &&
    G.canAct(u) &&
    !activeUnit()?.moved &&
    !activeUnit()?.attacked;
  const ring = u.id === S.active ? ['#ffd23e', 'ring'] : free ? ['#fff4d0', 'ring lieve'] : null;
  return `<g class="unit${u.done && !S.over ? ' done' : ''}" ${at(u)}>${ring ? `<g class="${ring[1]}"><ellipse cy="5" rx="41" ry="26" stroke="#2a2118" stroke-width="7" opacity=".55"/><ellipse cy="5" rx="41" ry="26" stroke="${ring[0]}" stroke-width="4"/></g>` : ''}
    <ellipse cy="12" rx="24" ry="9" fill="#000" opacity=".34"/><g data-u="${u.id}"${hides(u) ? ' opacity=".55"' : ''}${isStone(u) ? ' class="pietra"' : ''}>${tokenUse(u)}${u.tower ? `<g transform="translate(-18 -50) scale(.12)">${armsSvg(u.side, 'arms' + u.side)}</g>` : ''}</g></g>`;
}
/* Barra della salute sotto la pedina, con la cornice del colore della squadra */
function unitUiSvg(u: Unit): string {
  const disc = (x: number, y: number, r: number, fill: string, ink: string, text: string | number, title: string) =>
    `<g transform="translate(${x} ${y})"><title>${title}</title><circle r="${r}" fill="${fill}" stroke="#2a2118" stroke-width="1.800"/><text y="${r * 0.38}" text-anchor="middle" font-size="${r * 1.15}" font-weight="700" fill="${ink}">${text}</text></g>`;
  const pct = u.hp / u.maxHp,
    col = pct > 0.5 ? '#5cb85c' : pct > 0.25 ? '#e0a02a' : '#d64535';
  const row = u.tower
    ? disc(0, 24, 14, SIDE_COL[u.side], '#fff4e2', u.hp, 'Salute della torre')
    : `<rect x="-27" y="15" width="54" height="12" rx="6" fill="${SIDE_COL[u.side]}" stroke="#160f08" stroke-width="1.5"/><rect x="-23.500" y="18" width="47" height="6" rx="3" fill="#160f08"/><rect x="-23.500" y="18" width="${(47 * pct).toFixed(1)}" height="6" rx="3" fill="${col}"/>`;
  const x = u.side === 'A' ? 26 : -26,
    st = isStone(u)
      ? ['P', '#d5d5d0', 'Di pietra: perde la mossa']
      : u.reload || u.idle === 'ricarica'
        ? ['R', '#e3d3b4', 'Ricarica: perde la mossa']
        : !u.tower && !u.done && !G.canAct(u)
          ? ['!', '#c9a86a', 'Intrappolata: perde il turno']
          : null;
  return `<g class="unit" ${at(u)}><g data-u="${u.id}">${row}${st ? disc(x, -24, 10, st[1], '#2a2118', st[0], st[2]) : ''}</g></g>`;
}

const anims = new Map<number, { frames: Keyframe[]; dur: number; t0: number }>(),
  lastPos = new Map<number, Point>();
const shift = (x: number, y: number) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
function startAnim(u: Unit, frames: Keyframe[], dur: number): void {
  if (!calm.matches) anims.set(u.id, { frames, dur, t0: now() });
}
function trackMove(u: Unit): void {
  const c = hexCenter(u.q, u.r),
    p = lastPos.get(u.id);
  lastPos.set(u.id, c);
  if (!p || (p.x === c.x && p.y === c.y)) return;
  const dx = p.x - c.x,
    dy = p.y - c.y,
    hop = u.slid ? 0 : CREATURES[u.cre].fly ? 46 : 16; // chi è spinto striscia
  if (u.slid) {
    u.slid = false;
    const from = { transform: shift(dx, dy) };
    return startAnim(u, [from, { ...from, offset: 0.35 }, { transform: 'none' }], 650);
  } // prima il colpo, poi la scivolata
  startAnim(
    u,
    [0, 0.25, 0.5, 0.75, 1].map(t => ({ transform: shift(dx * (1 - t), dy * (1 - t) - hop * 4 * t * (1 - t)) })),
    380
  );
}
function animateClash(att: Unit, def: Unit, far: boolean): void {
  const a = hexCenter(att.q, att.r),
    d = hexCenter(def.q, def.r),
    dx = d.x - a.x,
    dy = d.y - a.y;
  if (far) {
    S.fx.push({ kind: 'freccia', ball: att.tower, x: a.x, y: a.y, dx, dy, t0: now() });
    const game = S;
    setTimeout(() => {
      game.fx = game.fx.filter(f => f.kind !== 'freccia');
    }, 320);
  }
  startAnim(
    att,
    (far ? [0, -0.05, 0] : [0, -0.15, 0.5, 0]).map(k => ({ transform: shift(dx * k, dy * k) })),
    360
  );
  startAnim(
    def,
    [0, 0, 0.16, -0.08, 0].map(k => ({ transform: shift(dx * k, dy * k) })),
    480
  );
}
function playAnims() {
  for (const [id, a] of anims) {
    const t = now() - a.t0;
    if (t >= a.dur) {
      anims.delete(id);
      continue;
    }
    $('board')
      .querySelectorAll(`[data-u="${id}"]`)
      .forEach(el => {
        el.animate(a.frames, { duration: a.dur, easing: 'ease-out' }).currentTime = t;
      });
  }
}
function boardCtx(): BoardContext {
  const act = activeUnit(),
    ctx: BoardContext = {
      act,
      reach: new Map(),
      atk: new Set(),
      primary: new Set(),
      splash: new Set(),
      pick: new Set(),
      spellKind: null
    };
  if (!act || !mine()) return ctx;
  if (ui.spell) {
    const { bg, start } = ui.spell,
      sp: SpellSpec = SPELLS[bg],
      m = magie(act.side).find(x => x.bg === bg)!,
      tgt = spellAim();
    ctx.spellKind = sp.dif ? 'difesa' : 'offensiva';
    if (sp.kind === 'amico' || sp.kind === 'nemico')
      for (const t of G.spellTargets(act.side, bg)) ctx.pick.add(key(t.q, t.r));
    if (sp.kind === 'linea' && start)
      for (let d = 0; d < 6; d++) {
        const c = lineCells(start.q, start.r, d, 2)[1];
        if (c) ctx.pick.add(key(...c));
      }
    if (tgt) {
      for (const [q, r] of spellCells(bg, m.forza, tgt)) ctx.splash.add(key(q, r));
      ctx.primary.add(key(tgt.q, tgt.r));
    }
    return ctx;
  }
  ctx.reach = reachable(act);
  for (const e of targetsOf(act)) ctx.atk.add(key(e.q, e.r));
  return ctx;
}
/* Cupole, fuochi e voragini che restano sulla plancia */
function zonesSvg(): string {
  const out: string[] = [];
  for (const z of S.zones)
    for (const [q, r] of z.cells) {
      const c = hexCenter(q, r),
        poly = hexVerts(c);
      if (z.kind === 'cupola')
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(255,214,90,.3)" stroke="#ffe08a" stroke-width="3" stroke-dasharray="6 4" stroke-linejoin="round"/>`
        );
      else
        out.push(
          `<polygon points="${pts(poly)}" fill="rgba(235,90,30,.4)" stroke="#ff9a52" stroke-width="2.5" stroke-linejoin="round"/><image class="fiamma" href="${vfxUrl('fuoco-fiamma')}" x="${(c.x - 22).toFixed(1)}" y="${(c.y - 34).toFixed(1)}" width="44" height="44"/>`
        );
    }
  for (const g of S.map.cells.values())
    if (g.wall === 'voragine') {
      const c = hexCenter(g.q, g.r);
      out.push(
        `<polygon points="${pts(hexVerts(c))}" fill="rgba(12,4,24,.88)" stroke="#6a4fa0" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 2).toFixed(1)}" rx="26" ry="12" fill="#000" stroke="#3b2566" stroke-width="3"/><ellipse cx="${c.x.toFixed(1)}" cy="${(c.y + 4).toFixed(1)}" rx="15" ry="6" fill="#1a0b30"/>`
      );
    }
  return out.length ? `<g pointer-events="none">${out.join('')}</g>` : '';
}
/* Riscrive un contenitore solo se è cambiato: rifarlo uguale butterebbe via l'elemento che si sta premendo, e il clic andrebbe perso */
const painted = new WeakMap<Element, string>();
const paint = (el: Element, html: string) => {
  if (painted.get(el) !== html) {
    el.innerHTML = html;
    painted.set(el, html);
  }
};
function renderBoard() {
  const svg = $<SVGSVGElement>('board'),
    layer = (c: string, html: string) => paint(svg.querySelector('.' + c)!, html),
    ctx = boardCtx(),
    t = now();
  let hexes = '';
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (inBoard(q, r)) hexes += hexSvg(q, r, ctx);
  const rim =
    S.map.edge === 'muro'
      ? [...S.map.cells.values()].map(c => edgePath(c.q, c.r, (a, b) => !inBoard(a, b))).join('')
      : '';
  layer(
    'hexlayer',
    hexes +
      zonesSvg() +
      (rim
        ? `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${rim}" stroke="#3b2a1c" stroke-width="11"/><path d="${rim}" stroke="#a98a63" stroke-width="6" stroke-dasharray="14 3"/></g>`
        : '') +
      reachBorderSvg(ctx.reach)
  );
  const units = S.units.filter(u => u.hp > 0).sort((a, b) => a.r - b.r || a.q - b.q);
  units.forEach(trackMove);
  if (units.some(u => !document.getElementById(tokenId(u)))) throw new Error('manca il disegno di una pedina');
  const rocks = [...S.map.cells.values()]
    .filter(c => c.wall === 'roccia')
    .map(({ q, r, rock, prop = '' }) => {
      const c = hexCenter(q, r);
      return {
        r,
        svg: TREES[prop]
          ? `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="24" ry="9" opacity=".25"/>${propSvg([prop, c.x, c.y + 18, TREES[prop]])}</g>`
          : `<g pointer-events="none"><ellipse cx="${c.x}" cy="${c.y + 12}" rx="32" ry="11" opacity=".25"/>${propSvg(['rock' + rock, c.x - 5, c.y + 18, 1])}${propSvg(['stone1', c.x + 22, c.y + 22, 0.7])}</g>`
      };
    });
  layer(
    'artlayer',
    [...units.map(u => ({ r: u.r, svg: unitArtSvg(u) })), ...rocks]
      .sort((a, b) => a.r - b.r)
      .map(x => x.svg)
      .join('')
  );
  layer('barlayer', units.map(unitUiSvg).join(''));
  layer('fxlayer', S.fx.map(f => fxSvg(f, t)).join(''));
  layer(
    'floatlayer',
    trails
      .map(({ from: a, to: b, t0 }) => {
        const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        return `<g class="scia" fill="none" style="animation-delay:${((t0 - t) / 1000).toFixed(2)}s"><path d="${d}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="${d}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/></g>`;
      })
      .join('') +
      floats
        .map(
          f =>
            `<g class="floater" transform="translate(${f.x.toFixed(1)} ${(f.y - 36).toFixed(1)})"><text text-anchor="middle" font-size="30" font-weight="700" fill="${f.kind === 'heal' ? '#b6ffc5' : '#ff8f7a'}" stroke="#160f08" stroke-width="5" paint-order="stroke" style="animation-delay:${((f.t0 - t) / 1000).toFixed(2)}s">${f.text}</text></g>`
        )
        .join('')
  );
  svg.classList.toggle('can-move', mine());
  playAnims();
}

/* ---------- Anteprima: dove finisce chi viene colpito e quanta salute perde ---------- */
const lossSvg = (c: Point, text: string, col = '#c62828') =>
  `<g transform="translate(${c.x.toFixed(1)} ${(c.y - 50).toFixed(1)})"><rect x="-27" y="-14" width="54" height="27" rx="13" fill="${col}" stroke="#fff0e0" stroke-width="2.500"/><text y="7" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${text}</text></g>`;
function hitSvg(att: Unit, def: Unit, o: Outcome): string {
  const d = hexCenter(def.q, def.r),
    bump = (o.rock || o.crash) && !o.land;
  let out = '';
  if (o.land || o.rock || o.crash) {
    let e = o.land ? hexCenter(o.land.q, o.land.r) : d;
    const wall = o.crash ? hexCenter(o.crash.q, o.crash.r) : null;
    if (bump) {
      const a = hexCenter(att.q, att.r);
      e = { x: d.x + (d.x - a.x) * 0.45, y: d.y + (d.y - a.y) * 0.45 };
    }
    if (o.land && !o.drown && !o.fall)
      out += `<g transform="translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})" opacity=".55">${tokenUse(def)}</g>`;
    out += `<path d="M${d.x.toFixed(1)} ${d.y.toFixed(1)} L${e.x.toFixed(1)} ${e.y.toFixed(1)}" stroke="#2a2118" stroke-width="13" stroke-linecap="round"/><path d="M${d.x.toFixed(1)} ${d.y.toFixed(1)} L${e.x.toFixed(1)} ${e.y.toFixed(1)}" stroke="#ffd23e" stroke-width="7" marker-end="url(#punta)"/>`;
    if (wall) out += lossSvg(wall, '−1');
  }
  for (const e of o.near) out += lossSvg(hexCenter(e.q, e.r), '−' + o.blast);
  out += lossSvg(d, o.kill ? '✕' : '−' + o.lost, o.kill ? '#1b1b1f' : undefined);
  if (o.ret) out += lossSvg(hexCenter(att.q, att.r), '−' + o.ret, '#8a5310');
  return out;
}
/* Puntando un esagono libero: chi potresti colpire da lì, e con che effetto */
function fromThere<T>(act: Unit, step: Step, fn: () => T): T {
  const was = { q: act.q, r: act.r, moved: act.moved };
  Object.assign(act, { q: step.q, r: step.r, moved: act.moved + step.d });
  try {
    return fn();
  } finally {
    Object.assign(act, was);
  }
}
function aim(): Aim {
  // che cosa c'è sotto il puntatore
  const act = activeUnit(),
    none: Aim = {};
  if (!act || !mine() || !ui.hover) return none;
  const foe = unitAt(...ui.hover);
  if (foe && targetsOf(act).includes(foe)) return { act, foe, o: outcome(act, foe) };
  const step = reachable(act).get(key(...ui.hover));
  return step && step.d ? { act, step } : none;
}
/* Dove cadrebbe la magia scelta, secondo il puntatore */
function dirOf(st: Hex, q: number, r: number): number {
  for (let d = 0; d < 6; d++) {
    const c = lineCells(st.q, st.r, d, 2)[1];
    if (c && c[0] === q && c[1] === r) return d;
  }
  return -1;
}
function spellAim(): SpellTarget | null {
  const act = activeUnit();
  if (!ui.spell || !act || !ui.hover) return null;
  const [q, r] = ui.hover,
    sp: SpellSpec = SPELLS[ui.spell.bg],
    other = unitAt(q, r);
  if (sp.kind === 'zona') return { q, r };
  if (sp.kind === 'amico') return other && other.side === act.side && !other.tower ? { q, r } : null;
  if (sp.kind === 'nemico') return other && other.side !== act.side && !other.tower ? { q, r } : null;
  const st = ui.spell.start,
    dir = st ? dirOf(st, q, r) : -1;
  return st && dir >= 0 ? { ...st, dir } : null;
}
function spellPreview(): string {
  const act = activeUnit(),
    tgt = spellAim();
  if (!act || !ui.spell || !tgt) return '';
  const bg = ui.spell.bg,
    m = magie(act.side).find(x => x.bg === bg)!,
    i = m.forza - 1,
    cells = spellCells(bg, m.forza, tgt);
  const inside = (list: Unit[]) => list.filter(u => u.hp > 0 && cells.some(([q, r]) => q === u.q && r === u.r)),
    foes = [...G.alive(sideOf(act.side)), towerOf(sideOf(act.side))],
    mates = [...G.alive(act.side), towerOf(act.side)];
  const bub = (u: Unit, t: string, col?: string) => lossSvg(hexCenter(u.q, u.r), t, col);
  if (bg === 'rosso')
    return inside(foes)
      .map(u => bub(u, `−${Math.min(SPELLS.rosso.danno[i], u.hp)}`))
      .join('');
  if (bg === 'nero') {
    const e = unitAt(tgt.q, tgt.r)!,
      { danno } = SPELLS.nero;
    return bub(e, danno[i] >= 99 ? (CREATURES[e.cre].fermo ? '−4' : '☠') : `−${Math.min(danno[i], e.hp)}`);
  }
  if (bg === 'argento')
    return inside(mates.filter(u => !u.tower))
      .map(u =>
        bub(
          u,
          `+${Math.min(u === unitAt(tgt.q, tgt.r) ? SPELLS.argento.cura[i] : SPELLS.argento.vicini[i], u.maxHp - u.hp)}`,
          '#2a8a4a'
        )
      )
      .join('');
  if (bg === 'oro')
    return inside(mates)
      .map(u => bub(u, 'al riparo', '#b98a12'))
      .join('');
  if (bg === 'azzurro')
    return inside(foes.filter(u => !u.tower && !CREATURES[u.cre].fermo))
      .map(u => bub(u, '→ ' + SPELLS.azzurro.spinta[i], '#1e5aa8'))
      .join('');
  if (bg === 'verde')
    return inside(foes.filter(u => !u.tower)).length || cells.length
      ? cells
          .map(([q, r]) => {
            const c = hexCenter(q, r);
            return `<g transform="translate(${c.x.toFixed(1)} ${(c.y - 8).toFixed(1)})"><use href="#sc-pino" transform="scale(1.4)" opacity=".7"/></g>`;
          })
          .join('')
      : '';
  return '';
}
function renderPreview() {
  const a = ui.show || aim();
  let html = '';
  if (a.act && a.foe && a.o) html = hitSvg(a.act, a.foe, a.o);
  else if (a.act && a.step) {
    const { act, step } = a;
    html = fromThere(act, step, () =>
      targetsOf(act)
        .map(e => hitSvg(act, e, { ...outcome(act, e), ret: 0 }))
        .join('')
    );
    const n = CREATURES[act.cre].terremoto;
    if (n && step.d)
      for (const e of G.stompTargets(act, step.q, step.r).filter(e => !G.warded(e))) {
        const c = hexCenter(e.q, e.r);
        html += lossSvg({ x: c.x + 26, y: c.y + 8 }, '−' + n, '#6b4a1b');
      }
  }
  if (ui.spell) html = spellPreview();
  $('board').querySelector('.prevlayer')!.innerHTML = html ? `<g pointer-events="none" fill="none">${html}</g>` : '';
}
function hintText(): string {
  if (S.over) return '';
  const act = activeUnit(),
    a = ui.show || aim();
  if (ui.spell) {
    const { bg, start: st } = ui.spell,
      sp: SpellSpec = SPELLS[bg],
      m = magie(S.turn).find(x => x.bg === bg)!;
    const ask =
      sp.kind === 'amico'
        ? 'tocca un alleato'
        : sp.kind === 'nemico'
          ? 'tocca un nemico'
          : sp.kind === 'linea'
            ? st
              ? "tocca l'esagono accanto che dà la direzione dell'onda"
              : "tocca l'esagono da cui parte l'onda"
            : "tocca l'esagono centrale";
    return `<b>${sp.name}</b> (forza ${m.forza}): ${sp.text(m.forza)}. ${ask[0].toUpperCase() + ask.slice(1)} (Esc annulla)`;
  }
  const note = ui.note && magie(seat()).find(x => x.bg === ui.note);
  if (note) return `<b>${SPELLS[note.bg].name}</b>: ${SPELLS[note.bg].text(note.forza)}. ${spellWhy(note)}`;
  if (!duo && S.turn === 'B' && !a.foe) return 'Tocca al nemico';
  if (a.act && a.foe && a.o) {
    const { o, foe } = a,
      bits = [
        o.fall
          ? '<b class="good">cade nel vuoto, fuori gioco</b>'
          : o.drown
            ? '<b class="good">finisce in acqua, fuori gioco</b>'
            : o.kill
              ? `<b class="good">${foe.tower ? 'la torre cade' : 'fuori gioco'}</b>`
              : `perde <b>${hearts(o.lost)}</b>`
      ];
    if (o.rock || o.crash)
      bits.push(
        `urta ${o.edge ? 'il muro' : o.rock ? 'la roccia' : o.crash!.side === a.act.side && !ui.show ? `<b class="bad">${unitName(o.crash!)}, della tua squadra</b>` : unitName(o.crash!)}`
      );
    else if (o.land && !o.drown && !o.fall) bits.push('arretra');
    if (o.near.length)
      bits.push(
        `scoppio: <b>${o.blast}</b> a ${o.near.length === 1 ? unitName(o.near[0]) : `${o.near.length} vicini`}`
      );
    if (o.stun) bits.push('diventa pietra');
    if (o.mute) bits.push('non risponde più per questo round');
    if (o.ret) bits.push(`risponde: <b class="bad">−${o.ret}</b>`);
    return `${ui.show ? `${unitName(a.act)} attacca ` : ''}${unitName(foe)}: ${bits.join(', ')}`;
  }
  if (!act) return 'Scegli quale pedina muovere' + siteNote();
  if (a.step) {
    const n = fromThere(act, a.step, () => targetsOf(act).length),
      tr = CREATURES[act.cre].terremoto,
      shakes = tr && a.step.d ? G.stompTargets(act, a.step.q, a.step.r).filter(e => !G.warded(e)) : [];
    return `Muovi di ${a.step.d}${n ? `: da qui colpisci ${n === 1 ? 'un nemico' : n + ' nemici'}` : ''}${shakes.length ? `. Terremoto: −${tr} a ${shakes.length === 1 ? unitName(shakes[0]) : shakes.length + ' nemici'}` : ''}${siteNote()}`;
  }
  const n = targetsOf(act).length,
    go = [...reachable(act).values()].some(x => x.d);
  return (
    (n
      ? go
        ? 'Attacca un nemico rosso o muovi'
        : 'Attacca un nemico rosso'
      : go
        ? `Muovi ${unitName(act)}`
        : 'Nessuna mossa: premi Fine mossa') + (act.moved && !act.attacked ? ' (Esc torna indietro)' : '')
  );
}
function renderHint() {
  const h = $('hintbar'),
    tip = hintText();
  h.className = 'hint' + (ui.spell ? ' spellmode' : !S.over && !duo && S.turn === 'B' ? ' ai' : '');
  h.innerHTML =
    tip && duo ? `<span class="turno t${S.turn === 'A' ? 1 : 2}">Squadra ${S.turn === 'A' ? 1 : 2}</span>${tip}` : tip;
  h.style.visibility = tip ? '' : 'hidden';
  renderPreview();
  renderUnitCard();
}
function renderUnitCard() {
  const u = (ui.hover && unitAt(...ui.hover)) || activeUnit(),
    el = $('unitCard'),
    ab = $('abil');
  el.style.visibility = ab.style.visibility = u ? '' : 'hidden';
  if (!u) return;
  const C = CREATURES[u.cre],
    stat = (i: IconName, label: string, v: string | number) =>
      `<span title="${label}"><i class="i-${i}">${icon(i, label)}</i>${v}</span>`;
  el.style.setProperty('--c', SIDE_COL[u.side]);
  el.innerHTML = `<span class="pic"><img src="${tokenUrl(drawingOf(u.cre, u.donna), u.tid)}" alt=""${artFlip(drawingOf(u.cre, u.donna), u.side) ? ' style="transform:scaleX(-1)"' : ''}></span><div><h2>${unitName(u)}${u.recruit ? ', recluta' : ''}</h2><div class="stats">${stat('salute', 'Salute', `${u.hp}/${u.maxHp}`)}${stat('attacco', 'Danno', u.danno + (C.range ? 0 : u.lama))}${u.tower ? '' : stat('velocita', 'Passi', u.vel)}${C.range ? stat('tiro', 'Gittata', C.range) : ''}</div><div class="state">${isStone(u) ? 'di pietra: perde la mossa' : u.reload || u.idle === 'ricarica' ? 'ricarica: perde la mossa' : u.tower ? '' : !u.done && !G.canAct(u) ? 'intrappolata: perde il turno' : u.done ? 'ha già mosso' : 'deve ancora muovere'}</div></div>`;
  const col = u.tid && G.TINT[u.tid],
    mod = u.tid && G.tintFor(u.cre, u.tid);
  ab.innerHTML =
    C.abil +
    (C.fly ? ' Vola sopra rocce, acqua e pedine.' : '') +
    (col ? (mod ? ` · Colore: ${mod.text}.` : ' · Colore: nessun effetto sul gigante.') : '');
}
/* ---------- Magie della squadra di turno ---------- */
const SPELL_ICON: Record<Tincture, string> = {
  oro: 'scudo-cupola',
  argento: 'cura-cuore',
  rosso: 'fuoco-colonna',
  azzurro: 'onda-cresta',
  nero: 'ombra-vortice',
  verde: 'radice-viticcio'
};
/* Perché questa magia ora non si può lanciare ('' se si può) */
function spellWhy(m: KnownSpell): string {
  const side = seat(),
    mana = S.mana[side],
    act = activeUnit()?.side === side ? activeUnit() : null;
  return S.over
    ? 'La partita è finita'
    : !mine()
      ? 'Aspetta il tuo turno'
      : mana < m.costo
        ? `Servono ${m.costo} mana, ne hai ${mana}`
        : !act
          ? 'Scegli prima una pedina: la magia prende il posto del suo attacco'
          : act.attacked
            ? 'Questa pedina ha già agito'
            : '';
}
function spellButton(m: KnownSpell): string {
  const sp = SPELLS[m.bg],
    armed = !!ui.spell && ui.spell.bg === m.bg,
    why = spellWhy(m);
  const ready = armed || !why,
    dark = m.bg === 'argento' || m.bg === 'oro';
  return `<button type="button" class="card spell${armed ? ' armed' : ''}${ready ? ' ready' : ''}" data-spell="${m.bg}" aria-pressed="${armed}" aria-disabled="${!ready}">
    <svg class="crest" viewBox="30 12 240 342" aria-hidden="true"><path d="${SHIELD_PATH}" fill="${LOOKS[m.bg].hex}" stroke="#8d6414" stroke-width="16" stroke-linejoin="round"/><image href="${vfxUrl(SPELL_ICON[m.bg])}" x="50" y="50" width="200" height="200"${dark ? ' style="filter:brightness(0) opacity(.6)"' : ''}/></svg>
    <span class="spell-txt"><b>${sp.name}</b><span class="eff">forza ${m.forza} · ${m.costo} mana</span></span>
    <span class="tip">${why ? `<em>${why}</em>` : ''}${sp.text(m.forza)}.</span></button>`;
}
function renderSpells() {
  const side = seat(),
    box = $('spells'),
    mana = S.mana[side];
  const focused =
    document.activeElement instanceof HTMLElement && box.contains(document.activeElement)
      ? document.activeElement.dataset.spell
      : null;
  const scrolled = box.querySelector('.spell-row')?.scrollLeft || 0; // sui telefoni le magie scorrono: ridisegnando si resta dov'eri
  paint(
    box,
    `<span class="manabar" title="+1 mana a round, al massimo ${MANA_MAX}. Una magia costa tanto mana quanto la sua forza">Mana<span class="pips" role="img" aria-label="Mana ${mana} su ${MANA_MAX}">${Array.from({ length: MANA_MAX }, (_, i) => `<i${i < mana ? ' class="on"' : ''}></i>`).join('')}</span></span><div class="spell-row">${magie(side).map(spellButton).join('')}</div>`
  );
  box.querySelector('.spell-row')!.scrollLeft = scrolled;
  if (focused) box.querySelector<HTMLElement>(`[data-spell="${focused}"]`)?.focus({ preventScroll: true });
}
function toggleSpell(bg: Tincture): void {
  const m = magie(seat()).find(x => x.bg === bg);
  if (!m) return;
  ui.note = null;
  if (spellWhy(m))
    ui.note = bg; // non si può lanciare: il suggerimento dice che cosa fa e perché
  else ui.spell = ui.spell && ui.spell.bg === bg ? null : { bg, start: null };
  render();
}
function spellClick(q: number, r: number): void {
  const act = activeUnit(),
    other = unitAt(q, r);
  if (!act || !ui.spell) return;
  const { bg } = ui.spell,
    sp: SpellSpec = SPELLS[bg];
  let tgt: SpellTarget | null;
  if (sp.kind === 'zona') tgt = { q, r };
  else if (sp.kind === 'amico') tgt = other && other.side === act.side && !other.tower ? { q, r } : null;
  else if (sp.kind === 'nemico') tgt = other && other.side !== act.side && !other.tower ? { q, r } : null;
  else {
    const st = ui.spell.start,
      dir = st ? dirOf(st, q, r) : -1;
    if (!st || dir < 0) {
      ui.spell.start = { q, r };
      return render();
    }
    tgt = { ...st, dir };
  }
  if (!tgt) return;
  ui.spell = null;
  G.cast(act, bg, tgt);
  render();
  if (!S.over) endMove(act);
}
function renderLog() {
  const list = $('logList');
  list.innerHTML = log
    .map(e =>
      e.cls === 'sep'
        ? `<div class="log-sep">${e.html}</div>`
        : `<div class="log-line ${e.side === 'A' ? 'la' : e.side === 'B' ? 'lb' : ''}">${e.html}</div>`
    )
    .join('');
  list.scrollTop = list.scrollHeight;
}
function render(): void {
  for (const u of S.units) if (!document.getElementById(tokenId(u))) return;
  renderStatus();
  renderSpells();
  renderBoard();
  renderHint();
  renderLog();
  $<HTMLButtonElement>('btnWait').disabled = !mine() || !activeUnit();
}

/* Colpo vero: se il nemico si sposta, la freccia resta un momento sulla plancia */
function hit(act: Unit, def: Unit): void {
  const from = hexCenter(def.q, def.r),
    o = G.attack(act, def);
  ui.show = null;
  if (!o.land) return;
  const t: Trail = { from, to: hexCenter(o.land.q, o.land.r), t0: now() };
  trails.push(t);
  setTimeout(() => {
    trails = trails.filter(x => x !== t);
  }, 1700);
}

/* ---------- Comandi ---------- */
function strike(act: Unit, def: Unit): void {
  hit(act, def);
  if (S.over) return render();
  if (CREATURES[act.cre].fugge && G.canAct(act)) return render(); // l'aquila può ancora allontanarsi
  endMove(act);
}
function pick(u: Unit | null): void {
  const act = activeUnit();
  if (!u || u.tower || u.side !== S.turn || u.done || !G.canAct(u) || (act && (act.moved || act.attacked))) return;
  G.select(u);
  render();
}
function boardClick(q: number, r: number): void {
  if (!mine()) return;
  ui.note = null;
  if (ui.spell) return spellClick(q, r);
  const act = activeUnit(),
    tgt = unitAt(q, r);
  if (tgt && tgt.side === S.turn) return pick(tgt);
  if (!act) return;
  if (tgt) {
    if (!targetsOf(act).includes(tgt)) return;
    return strike(act, tgt);
  }
  const step = reachable(act).get(key(q, r));
  if (step && step.d) {
    G.move(act, q, r, step.d);
    if (S.over) return render();
    if (!G.canAct(act)) return endMove(act); // senza altre azioni la mossa si chiude subito
    render();
  }
}
const pass = () => {
  const u = activeUnit();
  if (u && mine()) endMove(u);
};
function back(): void {
  ui.note = null;
  if (ui.spell) {
    if (ui.spell.start) ui.spell.start = null;
    else ui.spell = null;
    return render();
  }
  const u = activeUnit();
  if (!u || !mine()) return;
  if (u.moved && !u.attacked) {
    if (G.undo(u)) on.log(u.side, 'Torna indietro.');
  } else if (!u.attacked) S.active = null;
  render();
}

/* ---------- Computer ---------- */
function aiTurn() {
  const game = S,
    p = G.plan('B'),
    later = (f: () => void, ms: number) => {
      aiTimer = window.setTimeout(() => {
        if (S === game && !S.over) f();
      }, ms);
    };
  if (!p) return;
  G.select(p.u);
  render();
  later(() => {
    if (p.spell) {
      G.cast(p.u, p.spell.bg, p.spell.tgt);
      render();
      return later(() => endMove(p.u), 500);
    }
    if (p.dest.d) {
      G.move(p.u, p.dest.q, p.dest.r, p.dest.d);
      render();
      if (S.over) return;
    }
    const target = p.target && p.target.hp > 0 ? p.target : p.target && targetsOf(p.u)[0];
    if (!target) return later(() => endMove(p.u), 150);
    ui.show = { act: p.u, foe: target, o: outcome(p.u, target) };
    renderHint(); // fa vedere chi colpisce e dove lo manda
    later(() => {
      hit(p.u, target);
      render();
      const to = G.retreat(p.u);
      if (to) {
        G.move(p.u, to.q, to.r, to.d);
        render();
      }
      later(() => endMove(p.u), to ? 300 : 60);
    }, 320);
  }, 200);
}

/* ---------- Avvio ---------- */
const DIFF: Record<string, number> = { facile: 0.25, normale: 0.6, difficile: 1 };
const DIFF_KEY = 'hornm.campioni.diff';
function setDiff(key: string): void {
  if (!Object.hasOwn(DIFF, key)) key = 'normale';
  G.DIFFICULTY.B = DIFF[key];
  write(DIFF_KEY, key);
  document
    .querySelectorAll<HTMLElement>('[data-diff]')
    .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diff === key)));
}
function init() {
  const board = $<SVGSVGElement>('board');
  initZoom(board);
  const hexOf = (e: Event): Pair | null => {
    const g = closest<SVGElement>(e, '[data-hex]');
    return g ? [Number(g.dataset.q), Number(g.dataset.r)] : null;
  };
  board.addEventListener('click', e => {
    const h = hexOf(e);
    if (h) boardClick(...h);
  });
  board.addEventListener('mouseover', e => {
    const h = hexOf(e);
    if (String(h) !== String(ui.hover)) {
      ui.hover = h;
      ui.note = null;
      if (ui.spell) render();
      else renderHint();
    }
  });
  board.addEventListener('mouseleave', () => {
    if (ui.hover) {
      ui.hover = null;
      if (ui.spell) render();
      else renderHint();
    }
  });
  new Set(
    Object.values(VFX)
      .flat()
      .map(l => l[0])
  ).forEach(name => {
    new Image().src = vfxUrl(name);
  });
  $('initiative').addEventListener('click', e => {
    const c = closest(e, '[data-chip]');
    if (c && mine()) pick(unitById(Number(c.dataset.chip)));
  });
  $('btnWait').addEventListener('click', pass);
  $('spells').addEventListener('click', e => {
    const b = closest(e, '[data-spell]');
    if (b) toggleSpell(b.dataset.spell as Tincture);
  });
  document.querySelector<HTMLElement>('.hud')!.addEventListener('click', e => {
    if (e.detail > 0 && document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  $('overlay').addEventListener('click', e => {
    if (closest(e, '#btnAgain')) newGame();
  });
  $('btnNew').addEventListener('click', () => {
    $('menu').hidePopover();
    newGame();
  });
  $('btnRematch').addEventListener('click', () => {
    $('menu').hidePopover();
    newGame(currentSeed);
  });
  $('logPanel').addEventListener('toggle', renderLog);
  document.addEventListener('click', e => {
    const b = closest(e, '[data-diff]');
    if (b?.dataset.diff) setDiff(b.dataset.diff);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') return back();
    if (e.key === ' ') {
      if (e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      return pass();
    }
    if (e.ctrlKey || e.metaKey) return;
    if (/^[1-6]$/.test(e.key)) {
      const m = magie(seat())[+e.key - 1];
      if (m) toggleSpell(m.bg);
    }
    if (e.key === '+') zoomBy(1.4);
    if (e.key === '-') zoomBy(1 / 1.4);
    if (e.key === '0') fitBoard();
  });
  const store = (key: string, side: Side) => {
    if (shields[side]) write(key, JSON.stringify(shields[side]));
  };
  const guest = shieldFromHash('stemma2') || (/[#&]due=1/.test(location.hash) ? readShield(SHIELD_2_KEY) : null);
  duo = !!guest;
  if (duo && applyShield(guest, 'B')) store(SHIELD_2_KEY, 'B');
  else duo = false;
  const seed = hashParam('seed');
  if (applyShield(shieldFromHash()) || applyShield(readShield(SHIELD_KEY))) store(SHIELD_KEY, 'A');
  if (shields.A) editHref = 'index.html#stemma=' + packShield(shields.A);
  setDiff(read(DIFF_KEY) || 'normale');
  newGame(seed);
}

drawIcons();
audio.initAudio();
/* Handle for the browser console and for the tests, which drive the real page */
declare global {
  interface Window {
    herald: { rules: typeof G; audio: typeof audio };
  }
}
window.herald = { rules: G, audio };
init();
