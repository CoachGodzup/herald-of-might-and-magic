/* The shield editor: click a field, choose figure, colour and background. */
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/editor.css';
import '../styles/components.css';
import { CAPI, CAPO_COSTO } from '../core/chiefs.ts';
import { FORMS as RULES_FORMS } from '../core/company.ts';
import { CREATURES, ROSTER } from '../core/creatures.ts';
import { hashSeed, mulberry32 } from '../core/random.ts';
import { SPELLS } from '../core/spells.ts';
import { tintFor } from '../core/tinctures.ts';
import type { BeastId, ChiefId, ChiefSpec, CreatureId, FormId, Tincture, TinctureEffect } from '../core/types.ts';
import { tokenHdUrl, tokenUrl, type Drawing, type TokenTint } from '../shared/assets.ts';
import { initAudio } from '../shared/audio.ts';
import { CHIEF_LOOKS, badge, band } from '../shared/chief.ts';
import { $, closest } from '../shared/dom.ts';
import { LOOKS, OLD_CREATURES, SHIELD_PATH, drawingOf } from '../shared/heraldry.ts';
import { drawIcons, icon, type IconName } from '../shared/icons.ts';
import { layoutOf } from '../shared/shield.ts';
import { isBeast, isChief, isForm, isTincture } from '../shared/guards.ts';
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

interface EditorField {
  creature: BeastId;
  tint: Tincture;
  bg: Tincture;
  nat: boolean;
  donna?: boolean;
}
interface EditorState {
  form: FormId;
  house: string;
  capo: ChiefId | null;
  seed: string | null;
  fields: EditorField[];
}
/** Icon of a number and how much it goes up or down. */
type Sway = [icon: IconName, change: number];

const scene = document.querySelector<HTMLElement>('.scene')!;
/** The focused element, if it is inside `box`: redrawing must give the focus back. */
const focusedIn = (box: Element) => {
  const el = document.activeElement;
  return el && box.contains(el) ? (el as HTMLElement | SVGElement) : null;
};
const fieldOf = (g: SVGElement): number | 'capo' => (g.dataset.i === 'capo' ? 'capo' : Number(g.dataset.i));

const ORDER: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];

const ROLES = { terra: 'Terra', volo: 'Volo', tiro: 'Tiro' };
const MAX_LEVEL = 3;

const chiefList = () => Object.keys(CAPI) as ChiefId[];
const chiefFits = (k: ChiefId, fields: EditorField[]) => {
  const K = CAPI[k];
  if (K.mira) return fields.some(f => CREATURES[f.creature].ruolo === 'tiro');
  if (K.sfondamento) return fields.some(f => CREATURES[f.creature].spinge);
  return true;
};
const chiefText = (k: ChiefId) => CAPI[k].text;
/* I numeri di una pedina con quel colore e quel capo: ogni figura ne mette in campo due */
function statsOf(cre: BeastId, capo: ChiefId | null = null, tint: Tincture | null = null) {
  const D = CREATURES[cre],
    K: Partial<ChiefSpec> = capo ? CAPI[capo] : {},
    M: TinctureEffect = tintFor(cre, tint) || {};
  const cuori = Math.max(
    1,
    Math.max(1, D.cuori + (M.salute || 0)) + RULES_FORMS[state.form].bonus - (capo ? CAPO_COSTO : 0)
  );
  const base = Math.max(1, D.danno + (M.danno || 0));
  const danno = D.range ? base + (K.mira || 0) : base + (K.lama || 0) + (M.lama || 0);
  const vel = D.vel + (D.vel ? (M.vel || 0) + (D.fermo && K.passiLento != null ? K.passiLento : K.passi || 0) : 0);
  return { danno, cuori, vel, range: D.range || 0 };
}
const colorText = (tint: Tincture | null, cre: BeastId) =>
  !tint ? 'al naturale, nessun effetto' : `${dot(tint)}, ${tintFor(cre, tint)?.text || 'nessun effetto sul gigante'}`;
/* Le icone con + e − di un colore su una creatura */
const swayOf = (cre: BeastId, tint: TokenTint): Sway[] => {
  const M = tint === 'nat' ? null : tintFor(cre, tint);
  if (!M) return [];
  const all: Sway[] = [
    ['attacco', (M.danno || 0) + (M.lama || 0)],
    ['salute', M.salute || 0],
    ['velocita', M.vel || 0]
  ];
  return all.filter(([, d]) => d);
};

const FORMS = {
  semplice: { ...RULES_FORMS.semplice, label: 'Un campo, 3 figure uguali (6 pedine) e una magia forte' },
  bipartito: { ...RULES_FORMS.bipartito, label: 'Due campi, 2 figure ciascuno (4 pedine) e due magie' },
  quadripartito: { ...RULES_FORMS.quadripartito, label: 'Quattro campi, 1 figura ciascuno (2 pedine) e quattro magie' }
};

const FIELD_NAMES: Record<number, string[]> = {
  1: ['Scudo'],
  2: ['Campo sinistro', 'Campo destro'],
  4: ['In alto a sinistra', 'In alto a destra', 'In basso a sinistra', 'In basso a destra']
};

/* Tinta a contrasto: metallo su smalto, smalto su metallo */
const CONTRAST: Record<Tincture, Tincture> = {
  oro: 'rosso',
  argento: 'azzurro',
  rosso: 'oro',
  azzurro: 'argento',
  nero: 'oro',
  verde: 'argento'
};
const DEFAULTS: Pick<EditorField, 'creature' | 'tint' | 'bg'>[] = [
  { creature: 'leone', tint: 'oro', bg: 'rosso' },
  { creature: 'grifone', tint: 'rosso', bg: 'oro' },
  { creature: 'aquila', tint: 'argento', bg: 'azzurro' },
  { creature: 'arciere', tint: 'azzurro', bg: 'argento' }
];

const newField = (i: number): EditorField => ({ ...DEFAULTS[i], nat: false });
const state: EditorState = { form: 'bipartito', house: '', capo: null, seed: null, fields: [0, 1, 2, 3].map(newField) };
/** Field open in the popup. */
let open: number | 'capo' | null = null;

const form = () => FORMS[state.form];
const active = () => state.fields.slice(0, form().fields);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/* La magia è forte quanto lo scudo che occupa il suo colore: un quarto 1, metà 2, tutto 3 */
const levelOf = (f: EditorField) =>
  Math.min(MAX_LEVEL, Math.round((4 * active().filter(o => o.bg === f.bg).length) / form().fields));
const tokenOf = (f: EditorField): TokenTint => (f.nat ? 'nat' : f.tint);
const beastName = (f: EditorField) =>
  `${CREATURES[f.creature].name} ${f.nat ? 'al naturale' : LOOKS[f.tint][CREATURES[f.creature].fem ? 'adjF' : 'adjM']}`;

/* Unica regola: figura e sfondo di colore diverso */
function normalize() {
  active().forEach(f => {
    if (!f.nat && f.tint === f.bg) f.bg = CONTRAST[f.tint];
  });
}

/* ---------- Token grandi: si parte da quelli piccoli e si passa all'alta risoluzione quando è caricata ---------- */
const hdReady = new Set<string>();
const drawn = (f: EditorField, cre: BeastId = f.creature) => drawingOf(cre, f.donna);
function tokenHref(creature: Drawing, tint: TokenTint): string {
  const url = tokenHdUrl(creature, tint);
  if (hdReady.has(url)) return url;
  const img = new Image();
  img.onload = () => {
    hdReady.add(url);
    document.querySelectorAll(`[data-hd="${url}"]`).forEach(el => el.setAttribute('href', url));
  };
  img.src = url;
  return tokenUrl(creature, tint);
}

const DEFS = `
  <clipPath id="shieldClip"><path d="${SHIELD_PATH}"/></clipPath>
  <linearGradient id="g-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7DA7A"/><stop offset=".5" stop-color="#E0A81E"/><stop offset="1" stop-color="#B98212"/></linearGradient>
  <linearGradient id="g-argento" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7F9FB"/><stop offset=".5" stop-color="#C9D0D8"/><stop offset="1" stop-color="#98A3AF"/></linearGradient>
  <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".30"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#b8862a"/><stop offset=".6" stop-color="#f3d27c"/><stop offset="1" stop-color="#7d5a1c"/></linearGradient>
  <pattern id="pat-oro" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.5" fill="#6b4a00" opacity=".4"/><circle cx="9" cy="9" r="1.5" fill="#6b4a00" opacity=".4"/></pattern>
  <pattern id="pat-rosso" width="8" height="8" patternUnits="userSpaceOnUse"><line x1="4" y1="0" x2="4" y2="8" stroke="#fff" stroke-opacity=".2" stroke-width="1.5"/></pattern>
  <pattern id="pat-azzurro" width="8" height="8" patternUnits="userSpaceOnUse"><line x1="0" y1="4" x2="8" y2="4" stroke="#fff" stroke-opacity=".2" stroke-width="1.5"/></pattern>
  <pattern id="pat-nero" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M4 0 V8 M0 4 H8" stroke="#fff" stroke-opacity=".2" stroke-width="1.2"/></pattern>
  <pattern id="pat-verde" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M-2 6 L2 10 M0 0 L8 8 M6 -2 L10 2" stroke="#fff" stroke-opacity=".2" stroke-width="1.5" fill="none"/></pattern>`;

const fillOf = (t: Tincture) => (LOOKS[t].grad ? `url(#${LOOKS[t].grad})` : LOOKS[t].hex);

function renderShield(stamp: number | 'all' = -1): void {
  const svg = $('shield'),
    f = form(),
    K = state.capo && CHIEF_LOOKS[state.capo],
    { fields: places, cut } = layoutOf(state.form, !!K);
  const focused = focusedIn(svg)?.dataset.i;
  let clips = '',
    fields = '';
  active().forEach((fl, i) => {
    const {
        area: [x, y, w, h],
        beasts
      } = places[i],
      tint = tokenOf(fl);
    const rect = (attrs: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
    clips += `<clipPath id="fc-${i}">${rect('')}</clipPath>`;
    const inner = beasts
      .map(
        ([bx, by, size]) =>
          `<image class="beast" data-hd="${tokenHdUrl(drawn(fl), tint)}" href="${tokenHref(drawn(fl), tint)}" x="${bx - size / 2}" y="${by - size / 2}" width="${size}" height="${size}"/>`
      )
      .join('');
    fields += `<g class="field${stamp === i || stamp === 'all' ? ' stamp' : ''}" data-i="${i}" style="--n:${i}" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="${open === i}"
      aria-label="${FIELD_NAMES[f.fields][i]}: ${beastName(fl)}, sfondo ${fl.bg}" clip-path="url(#fc-${i})">
      ${rect(`fill="${fillOf(fl.bg)}"`)}${LOOKS[fl.bg].pat ? rect(`fill="url(#pat-${LOOKS[fl.bg].pat})"`) : ''}${rect('fill="url(#shade)"')}
      ${inner}${rect('class="glow"')}${rect('class="veil"')}</g>`;
  });
  svg.innerHTML = `<defs>${DEFS}${clips}</defs>
    <g clip-path="url(#shieldClip)">${fields}${cut ? `<path d="${cut}" stroke="#3a2a12" stroke-width="3" pointer-events="none"/>` : ''}${K ? chief(`${band(K)}<rect class="glow" width="300" height="80"/>`, `${K.name}: ${chiefText(state.capo!)}`) : ''}</g>
    <g fill="none" stroke-linejoin="round" pointer-events="none"><path d="${SHIELD_PATH}" stroke="#3a2a12" stroke-width="15"/><path d="${SHIELD_PATH}" stroke="url(#rim)" stroke-width="11"/><path d="${SHIELD_PATH}" stroke="#3a2a12" stroke-width="1.5"/></g>
    ${K ? '' : chief('<path d="M84 15 H216 L208 26 L216 37 H84 L92 26 Z" fill="#e9b93c" stroke="#3a2a12" stroke-width="2"/><path class="glow" d="M84 15 H216 L208 26 L216 37 H84 L92 26 Z"/><text x="150" y="30" text-anchor="middle">Aggiungi un capo</text>', 'Aggiungi un capo allo scudo', ' tag')}`;
  if (focused !== undefined) focusField(focused);
}
/* Il capo: la fascia in cima se c'è, altrimenti un cartiglio per aggiungerlo */
const chief = (art: string, label: string, cls = '') =>
  `<g class="chief${cls}" data-i="capo" role="button" tabindex="0" aria-haspopup="dialog" aria-expanded="${open === 'capo'}" aria-label="${label}">${art}</g>`;
const focusField = (i: number | string) => {
  const el = $('shield').querySelector<SVGElement>(`[data-i="${i}"]`);
  if (el) el.focus({ preventScroll: true });
};

function renderForms() {
  $('forms').innerHTML = Object.entries(FORMS)
    .map(([key, f]) => {
      const label = f.label;
      return `<button type="button" class="chunk" data-form="${key}" aria-pressed="${state.form === key}" aria-label="${label}" title="${label}">
      <svg viewBox="30 12 240 342" aria-hidden="true"><g clip-path="url(#shieldClip)"><rect width="300" height="360" fill="#fffaeb"/><path d="${layoutOf(key as FormId).cut || 'M0 0'}" stroke="#2a2118" stroke-width="20"/></g><path d="${SHIELD_PATH}" fill="none" stroke="#2a2118" stroke-width="20" stroke-linejoin="round"/></svg></button>`;
    })
    .join('');
}

/* ---------- Mini tutorial ---------- */
const TUT_KEY = 'hornm.tutorial';
const token = (cre: CreatureId, t: TokenTint) => `<img src="${tokenUrl(cre, t)}" alt="">`;
const TUTORIAL = [
  {
    title: 'Lo scudo è il tuo esercito',
    art: () => `<div class="eight">${token('leone', 'oro').repeat(2)}${token('grifone', 'rosso').repeat(2)}</div>`,
    text: 'Ogni figura che disegni scende in campo come due pedine. Scegli una forma: tre figure uguali, due coppie o quattro figure diverse.'
  },
  {
    title: 'Il colore della figura',
    art: () =>
      (['rosso', 'oro', 'azzurro'] as const)
        .map(t => `<div class="trait">${token('leone', t)}${swayIcon(swayOf('leone', t)[0])}</div>`)
        .join(''),
    text: 'Ogni colore dà un piccolo vantaggio e uno svantaggio: rosso e nero colpiscono più forte, verde e oro resistono di più, azzurro e argento sono più veloci. Al naturale non cambia nulla; sul gigante azzurro e argento valgono metà passi, mentre nero e oro non hanno effetto.'
  },
  {
    title: 'Lo sfondo è la magia',
    art: () =>
      ORDER.map(
        t =>
          `<svg viewBox="26 8 248 350"><path d="${SHIELD_PATH}" fill="${LOOKS[t].hex}" stroke="#8a7650" stroke-width="10"/></svg>`
      ).join(''),
    text: "I metalli proteggono, gli smalti attaccano. Più scudo occupa un colore, più la sua magia è forte: costa quanto la sua forza e si lancia al posto dell'attacco di una pedina. Guadagni 1 mana a round."
  },
  {
    title: 'Abbatti la torre',
    art: () => `${token('torre', 'nat')}`,
    text: 'Vinci se cade la torre nemica o se elimini tutte le pedine. La torre tira a chi si avvicina, cura le pedine accanto e ogni tre round manda una recluta.'
  }
];
let tut = -1;
function showTut(i: number, focus = true): void {
  tut = i;
  const s = TUTORIAL[i],
    last = i === TUTORIAL.length - 1;
  scene.dataset.tut = String(i);
  $('shield').classList.remove('hello');
  $('tut').hidden = false;
  $('tut').innerHTML =
    `<div class="tut-art" aria-hidden="true">${s.art()}</div><h2 id="tutTitle">${s.title}</h2><p>${s.text}</p>
    <div class="tut-nav"><span>${i + 1} di ${TUTORIAL.length}</span>${last ? '' : '<button type="button" class="chunk" data-tut-go="end">Salta</button>'}<button type="button" class="chunk gold go" data-tut-go="${last ? 'end' : i + 1}">${last ? 'Ho capito' : 'Avanti'}</button></div>`;
  if (focus) $('tut').querySelector<HTMLElement>('.go')!.focus({ preventScroll: true });
}
function closeTut(refocus = false): void {
  if (tut < 0) return;
  tut = -1;
  $('tut').hidden = true;
  delete scene.dataset.tut;
  write(TUT_KEY, '1');
  if (refocus) $('btnHelp').focus({ preventScroll: true });
}

/* ---------- Popup del campo ---------- */
const dot = (t: Tincture) => `<span class="dot" style="background:${LOOKS[t].hex}"></span>${t}`;

/* Piccola icona con + o − */
const swayIcon = ([k, d]: Sway) => `<span class="${d < 0 ? 'down' : 'up'}">${d < 0 ? '−' : '+'}${icon(k)}</span>`;

function renderCapo(pop: HTMLElement): void {
  const key = focusedIn(pop)?.dataset.key;
  const row = (k: string, name: string, text: string, art: string, cost = 0) =>
    `<button type="button" class="capo" data-key="k:${k}" aria-pressed="${(state.capo || 'no') === k}"><svg viewBox="0 0 40 40" aria-hidden="true">${art}</svg><span><b>${name}</b><small>${text}</small></span>${cost ? `<span class="down" role="img" aria-label="costa ${cost} di salute">−${cost}${icon('salute')}</span>` : ''}</button>`;
  pop.innerHTML = `<div class="pop-h"><h2 id="popTitle" class="titolo">Il capo</h2><button type="button" class="sigillo" data-key="x" aria-label="Chiudi">×</button></div>
    <p class="pop-note">Un vantaggio per tutto l'esercito. Costa sempre ${CAPO_COSTO} di salute a ogni pedina.</p>
    <div class="capi">${chiefList()
      .map(k => {
        const K = CHIEF_LOOKS[k];
        return row(
          k,
          K.name,
          cap(chiefText(k)),
          `<rect width="40" height="40" fill="${K.bg}"/>${badge(K, 20, 20, 34)}`,
          CAPO_COSTO
        );
      })
      .join('')}
    ${row('no', 'Nessun capo', 'Nessun vantaggio, salute piena', '<rect x="1.5" y="1.5" width="37" height="37" fill="none" stroke="#8a7650" stroke-width="2" stroke-dasharray="5 4"/>')}</div>`;
  if (key) pop.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

function renderPop(): void {
  const pop = $('pop');
  if (open === null) return;
  if (open === 'capo') return renderCapo(pop);
  const f = state.fields[open],
    c = CREATURES[f.creature],
    bg = LOOKS[f.bg],
    lvl = levelOf(f);
  const key = focusedIn(pop)?.dataset.key;
  const scroll = pop.scrollTop;
  const tile = (k: string, on: boolean, label: string, pic: string, extra = '') =>
    `<button type="button" class="tile" data-key="${k}" aria-pressed="${on}" ${extra}>${pic}<span>${label}</span></button>`;
  const img = (cre: BeastId, t: TokenTint) => `<img src="${tokenUrl(drawn(f, cre), t)}" alt="">`;

  const beasts = Object.entries(ROLES)
    .map(
      ([role, label]) =>
        `<div class="role" role="group" aria-label="${label}"><h3>${label}</h3>` +
        ROSTER.filter(id => CREATURES[id].ruolo === role)
          .map(id => [id, CREATURES[id]] as const)
          .map(([id, k]) =>
            tile(
              'c:' + id,
              f.creature === id,
              k.name,
              `<span class="pic" style="background:${bg.hex}">${img(id, tokenOf(f))}</span>`,
              `title="${k.abil}"`
            )
          )
          .join('') +
        '</div>'
    )
    .join('');

  const tid = f.nat ? null : f.tint,
    K = state.capo && CHIEF_LOOKS[state.capo];
  const st = statsOf(f.creature, state.capo, tid),
    nat = statsOf(f.creature);
  const stats: [label: string, value: number, key: 'cuori' | 'danno' | 'vel' | '', icon: IconName][] = [
    ['Salute', st.cuori, 'cuori', 'salute'],
    ['Danno', st.danno, 'danno', 'attacco'],
    ['Passi', st.vel, 'vel', 'velocita'],
    ['Gittata', st.range, '', 'tiro']
  ];
  const capoLine = K ? `<p><strong>${K.name}:</strong> ${chiefText(state.capo!)}, −${CAPO_COSTO} salute</p>` : '';
  const sheet = `<div class="sheet"><dl>${stats
    .filter(([, v, key]) => key || v)
    .map(
      ([k, v, id, ico]) =>
        `<div${id && st[id] !== nat[id] ? ` class="${st[id] > nat[id] ? 'up' : 'down'}"` : ''}>${icon(ico)}<dt>${k}</dt><dd>${v}</dd></div>`
    )
    .join('')}</dl>
    <p>${c.abil}</p>
    <p><strong>Colore:</strong> ${colorText(tid, f.creature)}</p>${capoLine}</div>`;

  const tintTitle = (t: TokenTint) =>
    t === 'nat'
      ? 'Al naturale: nessun effetto'
      : `${cap(t)}: ${tintFor(f.creature, t)?.text || 'nessun effetto sul gigante'}`;
  const tints =
    `<h3>Colore</h3><div class="grid tints">` +
    ([...ORDER, 'nat'] as const)
      .map(t =>
        tile(
          't:' + t,
          tokenOf(f) === t,
          t === 'nat' ? 'Natura' : cap(t),
          `<span class="pic">${img(f.creature, t)}</span><span class="sway">${t === 'nat' ? '–' : swayOf(f.creature, t).map(swayIcon).join('')}</span>`,
          `title="${tintTitle(t)}"`
        )
      )
      .join('') +
    '</div>';

  const magicName = (t: Tincture) => SPELLS[t].name;
  const grounds = ORDER.map(t => {
    const same = !f.nat && t === f.tint;
    return tile(
      'b:' + t,
      f.bg === t,
      magicName(t),
      `<svg viewBox="26 8 248 350" aria-hidden="true"><path d="${SHIELD_PATH}" fill="${LOOKS[t].hex}"/>${LOOKS[t].pat ? `<path d="${SHIELD_PATH}" fill="url(#pat-${LOOKS[t].pat})"/>` : ''}<path class="edge" d="${SHIELD_PATH}" fill="none" stroke="#8a7650" stroke-width="10"/></svg>`,
      `aria-label="Sfondo ${t}, magia ${magicName(t)}" title="${same ? "È già il colore dell'animale" : `${cap(t)}: ${magicName(t)}`}"${same ? ' disabled' : ''}`
    );
  }).join('');

  const sp = SPELLS[f.bg];
  pop.innerHTML = `<div class="pop-h"><h2 id="popTitle" class="titolo">${beastName(f)}</h2><button type="button" class="sigillo" data-key="x" aria-label="Chiudi">×</button></div>
    <div class="beasts">${beasts}</div>
    ${sheet}
    ${tints}
    <h3>Sfondo e magia</h3><div class="grid grounds">${grounds}</div>
    <div class="spell">
      <p><strong>${sp.name}</strong> <span class="stars" role="img" aria-label="livello ${lvl} su ${MAX_LEVEL}">${'★'.repeat(lvl)}<i>${'★'.repeat(MAX_LEVEL - lvl)}</i></span> ${sp.text(lvl)} <small>forza ${lvl} · ${lvl} mana</small></p>
    </div>`;
  pop.scrollTop = scroll;
  if (key) {
    const el = pop.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (el) el.focus({ preventScroll: true });
  }
}

function placePop() {
  /* il popup sta appena fuori dallo scudo, dal lato del campo scelto */
  const half = Math.round($('shield').clientWidth / 2);
  $('pop').style.setProperty('--gap', `${half + 22}px`);
  scene.style.setProperty('--half', `${half}px`);
}

function openField(i: number | 'capo'): void {
  closeTut();
  $('shield').classList.remove('hello');
  open = i;
  const left = i !== 'capo' && layoutOf(state.form).fields[i].area[0] === 0 && form().fields > 1;
  const pop = $('pop');
  pop.className = `cornice ${left ? 'left' : 'right'} enter`;
  pop.hidden = false;
  pop.scrollTop = 0;
  document.body.className = `editing editing-${left ? 'left' : 'right'}`;
  renderShield();
  renderPop();
  placePop();
  const sel = pop.querySelector<HTMLElement>('.beasts [aria-pressed="true"], .capi [aria-pressed="true"]');
  if (sel) sel.focus({ preventScroll: true });
}
function closePop(refocus = false): void {
  if (open === null) return;
  const i = open;
  open = null;
  $('pop').hidden = true;
  document.body.className = '';
  renderShield();
  if (refocus) focusField(i);
}

function choose(key: string): void {
  const [kind, v] = key.split(':');
  if (key === 'x') return closePop(true);
  if (kind === 'k') {
    state.capo = isChief(v) ? v : null;
    renderShield();
    renderPop();
    return save();
  }
  if (typeof open !== 'number') return;
  const f = state.fields[open];
  if (kind === 'c' && isBeast(v)) f.creature = v;
  if (kind === 't') {
    f.nat = v === 'nat';
    if (isTincture(v)) {
      f.tint = v;
      if (f.bg === v) f.bg = CONTRAST[v];
    }
  }
  if (kind === 'b' && isTincture(v)) f.bg = v;
  normalize();
  renderShield(kind === 'c' || kind === 't' ? open : -1);
  renderPop();
  save();
}

function sway() {
  const s = $('shield');
  s.classList.remove('sway', 'hello');
  void s.getBoundingClientRect();
  s.classList.add('sway');
}

function setForm(key: FormId): void {
  if (state.form === key) return;
  closePop(false);
  state.form = key;
  normalize();
  renderForms();
  $('forms').querySelector<HTMLElement>(`[data-form="${key}"]`)!.focus({ preventScroll: true });
  renderShield('all');
  sway();
  save();
}

/* ---------- Scudi a caso: ogni seme dà sempre lo stesso scudo ---------- */
const cleanSeed = (v?: string | null) =>
  (v || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
const newSeed = () => Array.from({ length: 6 }, () => pick([...'abcdefghjkmnpqrstuvwxyz23456789'])).join('');
function shieldFromSeed(seed: string): Pick<EditorState, 'form' | 'fields' | 'capo'> {
  const rnd = mulberry32(hashSeed('scudo:' + seed)),
    draw = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)],
    used = new Set<Tincture>(),
    beasts = new Set<BeastId>();
  const form = draw(Object.keys(FORMS) as FormId[]),
    fields = [0, 1, 2, 3].map(newField);
  fields.slice(0, FORMS[form].fields).forEach(f => {
    f.creature = draw(ROSTER.filter(c => !beasts.has(c)));
    f.tint = draw(ORDER);
    f.nat = rnd() < 0.15;
    const free = ORDER.filter(t => t !== f.tint && !used.has(t));
    f.bg = free.includes(CONTRAST[f.tint]) && rnd() < 0.6 ? CONTRAST[f.tint] : draw(free);
    beasts.add(f.creature);
    used.add(f.bg);
  });
  return { form, fields, capo: rnd() < 0.5 ? draw(chiefList().filter(k => chiefFits(k, fields))) : null };
}
function growFrom(seed: string): void {
  closePop(false);
  Object.assign(state, shieldFromSeed(seed), { seed });
  renderForms();
  renderShield('all');
  sway();
  save();
}
/* Il seme resta scritto anche se poi lo scudo si modifica: il pulsante accanto rifà l'originale */
const signature = ({ form, capo, fields }: Pick<EditorState, 'form' | 'fields' | 'capo'>) =>
  JSON.stringify([form, capo, fields.slice(0, FORMS[form].fields).map(f => [f.creature, tokenOf(f), f.bg])]);
function renderSeed() {
  const s = state.seed && shieldFromSeed(state.seed);
  if (document.activeElement !== $('seedInput')) $<HTMLInputElement>('seedInput').value = state.seed || '';
  $('btnSeed').hidden = !s || signature(s) === signature(state);
}

/* ---------- Collegamento con la battaglia ---------- */
let team: 1 | 2 = 1; // 2 mentre la seconda persona disegna il suo scudo
/* Stato compatto: lo stesso formato letto dalla battaglia */
function compactState(): SavedShield {
  return {
    forma: state.form,
    capo: state.capo,
    seme: state.seed,
    nome: state.house.trim().slice(0, 24),
    campi: active().map(f => ({
      cre: f.creature,
      animale: f.tint,
      nat: f.nat,
      sfondo: f.bg,
      donna: f.donna || undefined
    }))
  };
}
function applyCompact(o: SavedShield | null): void {
  if (!o || !isForm(o.forma) || !Array.isArray(o.campi)) return;
  state.form = o.forma;
  state.capo = isChief(o.capo) ? o.capo : null;
  state.seed = cleanSeed(o.seme) || null;
  state.house = typeof o.nome === 'string' ? o.nome.slice(0, 24) : '';
  active().forEach((f, i) => {
    const c = o.campi[i];
    if (!c) return;
    if (isTincture(c.animale)) f.tint = c.animale;
    if (isTincture(c.sfondo)) f.bg = c.sfondo;
    f.creature = isBeast(c.cre) ? c.cre : OLD_CREATURES[c.cre ?? ''] || 'leone';
    f.nat = !!c.nat;
    f.donna = !!c.donna;
  });
}
function save() {
  renderSeed();
  write(team === 2 ? SHIELD_2_KEY : SHIELD_KEY, JSON.stringify(compactState()));
}
const BATTLE = 'battle.html';
function play() {
  save();
  if (team === 1) {
    closePop(false);
    closeTut();
    $<HTMLDialogElement>('modes').showModal();
    return;
  }
  location.href = `${BATTLE}#stemma=${packShield(readShield(SHIELD_KEY) || first!)}&stemma2=${packShield(compactState())}`;
}
/* Passa la mano: ogni squadra ritrova il suo ultimo scudo; la seconda, la prima volta, ne riceve uno a caso */
let first: SavedShield | null = null;
function setTeam(n: 1 | 2): void {
  closePop(false);
  if (n === 2) first = compactState();
  save();
  team = n;
  const own = n === 1 ? first : readShield(SHIELD_2_KEY),
    seed = newSeed();
  state.house = '';
  Object.assign(state, shieldFromSeed(seed), { seed });
  applyCompact(own);
  normalize();
  $<HTMLInputElement>('houseInput').value = state.house;
  $('turno').hidden = n === 1;
  renderForms();
  renderShield('all');
  placePop();
  sway();
  save();
}

/* ---------- Eventi ---------- */
$('shield').addEventListener('click', e => {
  const g = closest<SVGElement>(e, '.field, .chief');
  if (!g) return;
  const i = fieldOf(g);
  if (i === open) closePop(true);
  else openField(i);
});
$('shield').addEventListener('keydown', e => {
  const g = closest<SVGElement>(e, '.field, .chief');
  if (g && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    openField(fieldOf(g));
  }
});
$('pop').addEventListener('click', e => {
  const key = closest<HTMLButtonElement>(e, '[data-key]:not(:disabled)')?.dataset.key;
  if (!key) return;
  /* Easter egg: un clic sulla scheda del gigante già scelto alterna gigante e gigantessa */
  const f = typeof open === 'number' ? state.fields[open] : null;
  if (key === 'c:gigante' && f?.creature === 'gigante') f.donna = !f.donna;
  choose(key);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closePop(true);
    closeTut(true);
  }
});
$('btnHelp').addEventListener('click', () => {
  closePop(false);
  showTut(0);
});
$('tut').addEventListener('click', e => {
  const go = closest(e, '[data-tut-go]')?.dataset.tutGo;
  if (go === 'end') closeTut(true);
  else if (go) showTut(Number(go));
});
document.addEventListener('pointerdown', e => {
  if (!closest(e, '#pop, .field, .chief')) closePop(false);
});
window.addEventListener('resize', placePop);
$('forms').addEventListener('click', e => {
  const form = closest(e, '[data-form]')?.dataset.form;
  if (isForm(form)) setForm(form);
});
$('btnRandom').addEventListener('click', () => growFrom(newSeed()));
$('btnSeed').addEventListener('click', () => {
  if (state.seed) growFrom(state.seed);
  $('seedInput').focus();
});
const seedInput = $<HTMLInputElement>('seedInput');
seedInput.addEventListener('change', () => {
  const v = cleanSeed(seedInput.value);
  if (v) growFrom(v);
  seedInput.value = state.seed || '';
});
seedInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') seedInput.blur();
});
$('btnPlay').addEventListener('click', play);
$('modesClose').addEventListener('click', () => $<HTMLDialogElement>('modes').close());
$('goCpu').addEventListener('click', () => {
  location.href = BATTLE + '#stemma=' + packShield(compactState());
});
$('goDuo').addEventListener('click', () => {
  $<HTMLDialogElement>('modes').close();
  setTeam(2);
});
$('btnBack').addEventListener('click', () => setTeam(1));
const houseInput = $<HTMLInputElement>('houseInput');
houseInput.addEventListener('input', () => {
  state.house = houseInput.value;
  save();
});

/* Shield brought back by the battle (#stemma=...), or the last one saved */
applyCompact(shieldFromHash() || readShield(SHIELD_KEY));
if (hashParam('stemma')) setAddress();
houseInput.value = state.house;

drawIcons();
initAudio();
normalize();
renderForms();
renderShield();
placePop();
$('shield').classList.add('hello');
if (!read(TUT_KEY)) showTut(0, false); // only on the first visit
save();
