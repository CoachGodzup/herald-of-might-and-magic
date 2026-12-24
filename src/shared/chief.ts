/* How a chief is drawn: a band on top with three badges (or crossed swords, once), and the rest of the shield moved below.
   Coordinates of the shield: 300×360, edge from x 40 to 260 and from y 22. */
import type { ChiefId } from '../core/types.ts';
import { badgeUrl, tokenUrl, type Drawing } from './assets.ts';
import { iconPaths } from './icons.ts';

export interface ChiefLook {
  name: string;
  bg: string;
  /** The badge comes from a real coat of arms (assets/insegne, see CREDITS.md), a token of the game or a drawn icon. */
  img?: string;
  token?: Drawing;
  icon?: 'croce';
}
export const CHIEF_LOOKS: Record<ChiefId, ChiefLook> = {
  spada: { name: 'Capo di spada', img: 'spada', bg: '#CD0707' },
  aquila: { name: "Capo d'aquila", token: 'aquila', bg: '#E0A81E' },
  croce: { name: 'Capo di Malta', icon: 'croce', bg: '#B32020' },
  cannone: { name: 'Capo di cannone', img: 'cannone', bg: '#1B7F4B' },
  giglio: { name: 'Capo del giglio', img: 'giglio', bg: '#1E5AA8' },
  api: { name: 'Capo delle api', img: 'api', bg: '#C62828' },
  corona: { name: 'Capo di corona', img: 'corona', bg: '#5A2D6E' },
  arco: { name: "Capo d'arco", img: 'arco', bg: '#8E3A8C' },
  leone: { name: 'Capo del leone', token: 'leone', bg: '#8E5B16' },
  cinghiale: { name: 'Capo del cinghiale', token: 'cinghiale', bg: '#4B5D3A' },
  gigante: { name: 'Capo del gigante', token: 'gigante', bg: '#5A5148' },
  lupo: { name: 'Capo del lupo', token: 'lupo', bg: '#4A4E69' },
  viverna: { name: 'Capo della viverna', token: 'viverna', bg: '#7A3E48' }
};

const BAND = 80;
/** How much what is below the band shrinks. */
const SQUEEZE = (344 - BAND) / 322;
const lower = (y: number): number => BAND + (y - 22) * SQUEEZE;
/** Wide and short badges: bigger, to weigh as much as the others. */
const WIDE = ['arco', 'cannone', 'corona', 'spada'];

export function badge(look: ChiefLook, cx: number, cy: number, side: number): string {
  const s = look.img && WIDE.includes(look.img) ? side * 1.2 : side;
  const box = `x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"`;
  if (look.icon) return `<svg ${box} viewBox="-32 -32 64 64" fill="#fff">${iconPaths(look.icon)}</svg>`;
  const href = look.img ? badgeUrl(look.img) : tokenUrl(look.token!, look.token === 'aquila' ? 'nero' : 'nat');
  return `<image href="${href}" ${box}/>`;
}
export function band(look: ChiefLook): string {
  const badges =
    look.img === 'spada' ? badge(look, 150, 56, 66) : [86, 150, 214].map(x => badge(look, x, 53, 46)).join('');
  return `<rect x="0" y="0" width="300" height="${BAND}" fill="${look.bg}"/>${badges}<path d="M0 ${BAND} H300" stroke="#3a2a12" stroke-width="4"/>`;
}

/** Area of a field: x, y, width, height. */
export type Area = [x: number, y: number, w: number, h: number];
/** Centre and side of a figure. */
export type Spot = [x: number, y: number, size: number];
export function lowerArea([x, y, w, h]: Area): Area {
  const top = y ? lower(y) : 0;
  return [x, top, w, (y + h >= 360 ? 360 : lower(y + h)) - top];
}
export const lowerSpot = ([x, y, size]: Spot): Spot => [150 + (x - 150) * 0.92, lower(y), size * 0.84];
export const lowerCut = (cut: string): string => cut.replace('M0 180', `M0 ${lower(180)}`);
