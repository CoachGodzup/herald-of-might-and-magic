/* Rocks, trees, terrain and small details of the board. */
import { HW } from '../core/hex.ts';
import OBJECTS from '../../assets/kenney/scenery-campioni.json';
import TERRAINS from '../../assets/kenney/scenery.json';

export interface Sprite {
  w: number;
  h: number;
  src: string;
}
export const SPRITES: Record<string, Sprite> = { ...TERRAINS, ...OBJECTS };
/** Sprite, position and scale. */
export type Prop = [name: string, x: number, y: number, scale: number];
/** Trees and the like: bigger than the rocks. */
export const TREES: Record<string, number> = { pino: 1.7, cipresso: 1.7, cactus: 1.9, cristallo: 1.7 };

export const SPAN = {
  ponte: `<path d="M${-HW} 20 H${HW} V27 H${-HW} Z" fill="#5d3f22"/><rect x="${-HW}" y="-18" width="${2 * HW}" height="39" fill="#a9794a"/><path d="${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `M${i * 10.6} -18 V21`).join('')}" stroke="#7b5430" stroke-width="2"/><path d="M${-HW} -18 H${HW} M${-HW} 21 H${HW}" stroke="#5d3f22" stroke-width="4"/>`,
  guado:
    '<g fill="#b9b7ab" stroke="#77756b" stroke-width="1.4"><ellipse cx="-34" cy="4" rx="11" ry="6.5"/><ellipse cx="-12" cy="-5" rx="12" ry="7"/><ellipse cx="11" cy="7" rx="12" ry="7"/><ellipse cx="34" cy="-1" rx="11" ry="6.5"/></g>'
};
export const DECOR: Record<string, (petal?: string) => string> = {
  onde: () =>
    '<path d="M-14 0 q4 -4 8 0 t8 0 M0 7 q4 -4 8 0 t8 0" fill="none" stroke="#d6ecf7" stroke-width="2" stroke-linecap="round" opacity=".75"/>',
  ninfee: () =>
    '<g fill="#5f9a5a" stroke="#3d6b41" stroke-width="1"><path d="M-6 1 L-15 -2 A9 5.4 0 1 0 -14 4 Z"/><path d="M9 5 L3 2 A7 4.2 0 1 0 4 8 Z"/></g><circle cx="-9" cy="-2" r="2.6" fill="#f7d3dc"/>',
  canne: () =>
    '<path d="M-8 6 V-9 M-2 6 V-14 M4 6 V-8 M9 6 V-11" stroke="#55753f" stroke-width="2.2" stroke-linecap="round"/><path d="M-2 -14 V-9 M9 -11 V-6" stroke="#7a5230" stroke-width="4.4" stroke-linecap="round"/>',
  sterpi: () =>
    '<path d="M0 5 Q-2 -2 -10 -6 M0 5 Q1 -4 -2 -11 M0 5 Q3 -2 10 -7 M-5 -2 L-10 0 M5 -2 L9 1" fill="none" stroke="#6e3f36" stroke-width="2.2" stroke-linecap="round"/>',
  ciuffo: () =>
    '<path d="M-7 4 Q-7 -3 -11 -7 M-3 4 Q-3 -6 -4 -11 M1 4 Q2 -4 6 -9 M4 4 Q6 0 11 -3" fill="none" stroke="#4f7449" stroke-width="2.4" stroke-linecap="round"/>',
  fiori: p =>
    `<path d="M-8 5 V-2 M3 7 V-1 M10 2 V-4" stroke="#4f7449" stroke-width="2" stroke-linecap="round"/><g fill="${p}" stroke="#5b4a2a" stroke-width=".8"><circle cx="-8" cy="-4" r="3.6"/><circle cx="3" cy="-3" r="4"/><circle cx="10" cy="-6" r="3.2"/></g>`,
  sassi: () =>
    '<g fill="#a9a79c" stroke="#77756b" stroke-width="1.2"><ellipse cx="-5" cy="2" rx="6" ry="3.8"/><ellipse cx="5" cy="4" rx="4" ry="2.6"/></g>'
};

export const shadeHex = (hex: string, f: number) =>
  '#' +
  hex
    .slice(1)
    .match(/../g)!
    .map(x =>
      Math.round(parseInt(x, 16) * f)
        .toString(16)
        .padStart(2, '0')
    )
    .join('');

export const propSvg = ([name, x, y, s]: Prop) =>
  `<use href="#sc-${name}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})"/>`;
