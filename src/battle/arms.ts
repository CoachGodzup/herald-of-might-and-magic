/* The coats of arms of the battle: the small shield on the tower and the winner's achievement. */
import { COMP, FORMS } from '../core/company.ts';
import type { Side } from '../core/types.ts';
import { tokenUrl } from '../shared/assets.ts';
import { CHIEF_LOOKS, band, type Area, type Spot } from '../shared/chief.ts';
import { esc } from '../shared/dom.ts';
import { LOOKS, SHIELD_PATH, drawingOf } from '../shared/heraldry.ts';
import { layoutOf } from '../shared/shield.ts';
import achievement from '../../assets/victory/molony-achievement.png';
import mantling from '../../assets/victory/molony-mantling.png';
import crown from '../../assets/victory/corona.png';
import ribbon from '../../assets/kenney/ui/nastro.svg';

const chiefOf = (side: Side) => {
  const { capo } = COMP[side];
  return capo && CHIEF_LOOKS[capo];
};

export function armsSvg(side: Side, id: string): string {
  const { forma, fields } = COMP[side],
    per = FORMS[forma].figures,
    K = chiefOf(side),
    layout = layoutOf(forma, !!K),
    beasts = layout.fields.flatMap(f => f.beasts);
  return `<clipPath id="${id}"><path d="${SHIELD_PATH}"/></clipPath><g clip-path="url(#${id})">${layout.fields.map(({ area: [x, y, w, h] }, i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${LOOKS[fields[i].bg].hex}"/>`).join('')}
    ${beasts
      .map(([x, y, z], k) => {
        const f = fields[Math.floor(k / per)];
        return `<image href="${tokenUrl(drawingOf(f.cre, f.donna), f.animal)}" x="${x - z / 2}" y="${y - z / 2}" width="${z}" height="${z}"/>`;
      })
      .join('')}<path d="${layout.cut}" stroke="#3a2a12" stroke-width="5"/>${K ? band(K) : ''}</g>
    <path d="${SHIELD_PATH}" fill="none" stroke="#3a2a12" stroke-width="22"/><path d="${SHIELD_PATH}" fill="none" stroke="#e9b93c" stroke-width="12"/>`;
}
/* Stemma del vincitore dentro l'achievement di Robin S. Taylor (PNG 522×659, disegnato qui in coordinate 960×1212):
   scudo nuovo sopra quello originale, poi di nuovo la punta dell'elmo, la corona al posto del cimiero e il nome della casata su un nastro Kenney.
   ovResto taglia via dall'originale il cimiero (braccio, giglio, cercine) e il cartiglio del motto.
   I lambrecchini rossi dell'achievement sono ritinti con la maschera del PNG derivato (stesso colore del primo campo). */
export function achievementSvg(side: Side): string {
  const fs = COMP[side].fields,
    count = fs.length as 1 | 2 | 4,
    K = chiefOf(side),
    img = `<image href="${achievement}" width="960" height="1212"/>`;
  const tint = LOOKS[fs[0].bg].hex,
    nome = COMP[side].name;
  const shield = 'M230 556 H734 V800 C734 965 610 1085 482 1138 C354 1085 230 965 230 800 Z';
  const spots = (
    {
      1: [
        [362, 695, 200],
        [602, 695, 200],
        [482, 915, 240]
      ],
      2: [
        [362, 695, 190],
        [372, 905, 170],
        [602, 695, 190],
        [592, 905, 170]
      ],
      4: [
        [358, 675, 165],
        [606, 675, 165],
        [376, 905, 150],
        [588, 905, 150]
      ]
    } satisfies Record<number, Spot[]>
  )[count];
  const area = (
    {
      1: [[230, 556, 504, 590]],
      2: [
        [230, 556, 252, 590],
        [482, 556, 252, 590]
      ],
      4: [
        [230, 556, 252, 239],
        [482, 556, 252, 239],
        [230, 795, 252, 350],
        [482, 795, 252, 350]
      ]
    } satisfies Record<number, Area[]>
  )[count];
  const cut = { 1: '', 2: 'M482 556 V1138', 4: 'M482 556 V1138 M230 795 H734' }[count];
  /* con il capo, campi e figure scendono sotto la fascia (da y 661) */
  const low = (y: number) => (K ? 661 + (y - 556) * 0.82 : y);
  return `<svg class="ov-arms" viewBox="0 165 960 1095" role="img" aria-label="Stemma di ${esc(COMP[side].name)}">
    <defs><clipPath id="ovShield"><path d="${shield}"/></clipPath><clipPath id="ovHelm"><path d="M380 520 H585 L546 552 Q520 566 481 602 Q442 566 418 552 Z"/></clipPath><clipPath id="ovResto"><path d="M0 0 H350 V320 H605 V0 H960 V1112 H0 Z"/></clipPath></defs><g clip-path="url(#ovResto)">${img}
    <defs><mask id="ovMantle" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="1212"><image href="${mantling}" width="960" height="1212"/></mask></defs>
    <rect width="960" height="1212" fill="${tint}" mask="url(#ovMantle)"/></g>
    <g clip-path="url(#ovShield)">${fs
      .map((f, i) => {
        const [x, y, w, h] = area[i];
        return `<rect x="${x}" y="${low(y)}" width="${w}" height="${h}" fill="${LOOKS[f.bg].hex}"/>`;
      })
      .join('')}${spots
      .map(([x, y, z], k) => {
        const cx = K ? 482 + (x - 482) * 0.92 : x,
          cy = low(y),
          s = K ? z * 0.84 : z,
          f = fs[Math.floor((k * fs.length) / spots.length)];
        return `<image href="${tokenUrl(drawingOf(f.cre, f.donna), f.animal)}" x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"/>`;
      })
      .join(
        ''
      )}<path d="${cut.replace('795', String(low(795)))}" stroke="#3a2a12" stroke-width="6"/>${K ? `<g transform="translate(138.4 505.6) scale(2.291 1.94)">${band(K)}</g>` : ''}</g>
    <path d="${shield}" fill="none" stroke="#3a2a12" stroke-width="18"/><path d="${shield}" fill="none" stroke="#e9b93c" stroke-width="10"/>
    <g clip-path="url(#ovHelm)">${img}</g>
    <image href="${crown}" x="359" y="220" width="238" height="109"/>
    <image href="${ribbon}" x="90" y="1072" width="780" height="180" preserveAspectRatio="none"/>
    <text x="480" y="1170" text-anchor="middle" font-size="${Math.min(54, 1060 / nome.length).toFixed(1)}" font-weight="700" fill="#fff1d2" stroke="#8e3f38" stroke-width="5" paint-order="stroke">${esc(nome)}</text></svg>`;
}
