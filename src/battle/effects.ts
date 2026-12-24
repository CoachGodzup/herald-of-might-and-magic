/* Layered effects (Kenney Particle Pack, already tinted by tools/build-fx.py). */
import { FL } from '../core/hex.ts';
import type { FxKind } from '../core/types.ts';
import { vfxUrl } from '../shared/assets.ts';

/** With reduced motion only the first layer is drawn. */
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Sprite, side, animation, delay in s, dx, dy, on the ground (flattened like the hexes). */
type Layer = [sprite: string, side: number, anim: string, wait: number, dx?: number, dy?: number, ground?: number];
export interface Effect {
  kind: FxKind;
  x: number;
  y: number;
  t0: number;
}
export interface Shot {
  kind: 'freccia';
  ball: boolean;
  x: number;
  y: number;
  dx: number;
  dy: number;
  t0: number;
}

export const VFX: Record<FxKind, Layer[]> = {
  rosso: [
    ['fuoco-alone', 150, 'glow', 0, 0, 14, 1],
    ['fuoco-colonna', 120, 'grow', 0.04, 0, -26],
    ['fuoco-scoppio', 130, 'burst', 0.08],
    ['fuoco-fiamma', 60, 'rise', 0.2, -22, 0],
    ['fuoco-fiamma', 74, 'rise', 0.28, 4, -8],
    ['fuoco-fiamma', 56, 'rise', 0.36, 24, 2]
  ],
  azzurro: [
    ['onda-anello', 150, 'ring', 0, 0, 14, 1],
    ['onda-anello', 150, 'ring', 0.2, 0, 14, 1],
    ['onda-vortice', 110, 'spin', 0.02],
    ['onda-cresta', 104, 'rise', 0.1, 0, 4],
    ['onda-gocce', 110, 'burst', 0.2, 0, -14]
  ],
  nero: [
    ['ombra-fumo', 130, 'glow', 0],
    ['ombra-vortice', 150, 'implode', 0.04],
    ['ombra-spirale', 120, 'implode', 0.2],
    ['ombra-lampo', 110, 'burst', 0.55]
  ],
  verde: [
    ['radice-cerchio', 150, 'ring', 0, 0, 14, 1],
    ['radice-terra', 110, 'burst', 0.04, 0, 8],
    ['radice-viticcio', 100, 'grow', 0.08, -24, -6],
    ['radice-viticcio', 124, 'grow', 0.16, 0, -16],
    ['radice-viticcio', 96, 'grow', 0.24, 24, -4]
  ],
  cura: [
    ['cura-alone', 130, 'glow', 0, 0, 14, 1],
    ['cura-raggio', 130, 'grow', 0.04, 0, -26],
    ['cura-cuore', 46, 'rise', 0.15, -18, 0],
    ['cura-cuore', 60, 'rise', 0.28, 4, -8],
    ['cura-cuore', 40, 'rise', 0.42, 22, 2]
  ],
  scudo: [
    ['scudo-rune', 150, 'spin', 0, 0, 14, 1],
    ['scudo-cupola', 120, 'glow', 0.06],
    ['scudo-stella', 100, 'burst', 0.3]
  ],
  ko: [
    ['ko-fumo', 120, 'burst', 0.05],
    ['ko-fumo', 80, 'rise', 0.2, 0, -6]
  ],
  colpo: [
    ['colpo-lampo', 100, 'burst', 0],
    ['colpo-fendente', 96, 'slash', 0]
  ]
};
export const FX_MS = 1300;

export function fxSvg(f: Effect | Shot, t: number): string {
  if (f.kind === 'freccia')
    return calm.matches
      ? ''
      : `<g transform="translate(${f.x.toFixed(1)} ${(f.y - 16).toFixed(1)})"><g class="shot" style="--dx:${f.dx.toFixed(1)}px;--dy:${f.dy.toFixed(1)}px;animation-delay:${((f.t0 - t) / 1000).toFixed(2)}s"><g transform="rotate(${((Math.atan2(f.dy, f.dx) * 180) / Math.PI).toFixed(1)})">${f.ball ? '<circle r="6" fill="#2d2d2d" stroke="#f6ecd4" stroke-width="2"/><path d="M-10 0 H-30" stroke="#f6ecd4" stroke-width="3" opacity=".7"/></g></g></g>' : `<path d="M-22 0 H14" stroke="#5a3a12" stroke-width="4"/><path d="M12 -7 L26 0 L12 7 Z" fill="#dfe6ea" stroke="#2a2118" stroke-width="2"/><path d="M-22 0 l-7 -6 M-22 0 l-7 6 M-16 0 l-7 -6 M-16 0 l-7 6" stroke="#f6ecd4" stroke-width="2.5"/></g></g></g>`}`;
  const layers = calm.matches ? VFX[f.kind].slice(0, 1) : VFX[f.kind]; // con meno movimento: un solo alone
  return (
    `<g class="fx" data-fx="${f.kind}" transform="translate(${f.x.toFixed(1)} ${(f.y - 12).toFixed(1)})">` +
    layers
      .map(
        ([name, s, anim, wait, dx = 0, dy = 0, ground]) =>
          `<g transform="translate(${dx} ${dy})${ground ? ` scale(1 ${FL})` : ''}"><image class="v-${anim}" href="${vfxUrl(name)}" x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" style="animation-delay:${(wait + (f.t0 - t) / 1000).toFixed(2)}s"/></g>`
      )
      .join('') +
    '</g>'
  );
}
