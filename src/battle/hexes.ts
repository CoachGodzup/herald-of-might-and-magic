/* Outlines of hexes, as SVG. */
import { HH, HW, hexCenter, key } from '../core/hex.ts';
import type { Pair, Point, Step } from '../core/types.ts';

export type Vertex = [x: number, y: number];

export const pts = (list: Vertex[]) => list.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');

const EDGE_NB_EVEN: Pair[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1]
];
const EDGE_NB_ODD: Pair[] = [
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 0],
  [0, -1]
];
export const hexVerts = (c: Point): Vertex[] => [
  [c.x, c.y - HH],
  [c.x + HW, c.y - HH / 2],
  [c.x + HW, c.y + HH / 2],
  [c.x, c.y + HH],
  [c.x - HW, c.y + HH / 2],
  [c.x - HW, c.y - HH / 2]
];
/* Lati dell'esagono (q, r) oltre i quali vale test(q, r): tracciato SVG. */
export function edgePath(q: number, r: number, test: (q: number, r: number) => boolean): string {
  const v = hexVerts(hexCenter(q, r)),
    dirs = r & 1 ? EDGE_NB_ODD : EDGE_NB_EVEN;
  return dirs.map(([dq, dr], i) => (test(q + dq, r + dr) ? `M${pts([v[i]])}L${pts([v[(i + 1) % 6]])}` : '')).join('');
}
/* Bordo spesso e tratteggiato attorno all'area di movimento (unione degli esagoni raggiungibili). */
export function reachBorderSvg(reach: Map<string, Step>): string {
  const dest = [...reach].filter(([, v]) => v.d > 0).map(([k]) => k),
    set = new Set(dest);
  const d = dest.map(k => edgePath(...(k.split(',').map(Number) as Pair), (q, r) => !set.has(key(q, r)))).join('');
  if (!d) return '';
  return `<g pointer-events="none" fill="none" stroke-linecap="round"><path d="${d}" stroke="rgba(8,14,22,.6)" stroke-width="7.5"/><path d="${d}" stroke="#d3eaff" stroke-width="4.2" stroke-dasharray="11 7"/></g>`;
}
