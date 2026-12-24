/* Geometry of the 9×9 board: pointy-top hexes, odd-r offset coordinates. */
import type { Cube, Pair, Point } from './types.ts';

export const COLS = 9,
  ROWS = 9;
export const R = 56,
  FL = 0.64,
  SQ3 = Math.sqrt(3);
export const HW = (R * SQ3) / 2; // metà larghezza dell'esagono (≈39,8)
export const HH = FL * R; // metà altezza schiacciata (≈29,4)
const ROWP = 1.5 * FL * R; // passo tra righe (≈44,2)
export const PR = 13; // spessore del prisma (facce laterali)
const PADX = 24,
  PADT = 44,
  PADB = 16;
export const VBW = Math.round(PADX * 2 + SQ3 * R * COLS);
export const VBH = Math.round(PADT + 2 * HH + ROWP * (ROWS - 1) + PR + PADB);

export const hexCenter = (q: number, r: number): Point => ({
  x: PADX + HW + SQ3 * R * (q + 0.5 * (r & 1)),
  y: PADT + HH + ROWP * r
});
export const key = (q: number, r: number): string => q + ',' + r;
export const inBoard = (q: number, r: number): boolean => r >= 0 && r < ROWS && q >= 0 && q < COLS - (r & 1); // righe dispari più corte: le due metà sono speculari
const NB_EVEN = [
  [1, 0],
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1]
];
const NB_ODD = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 1]
];
export const neighbors = (q: number, r: number): Pair[] => (r & 1 ? NB_ODD : NB_EVEN).map(d => [q + d[0], r + d[1]]);
export function hexDist(q1: number, r1: number, q2: number, r2: number): number {
  const x1 = q1 - ((r1 - (r1 & 1)) >> 1),
    z1 = r1,
    y1 = -x1 - z1;
  const x2 = q2 - ((r2 - (r2 & 1)) >> 1),
    z2 = r2,
    y2 = -x2 - z2;
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}
export const toCube = (q: number, r: number): Cube => {
  const x = q - ((r - (r & 1)) >> 1),
    z = r;
  return { x, y: -x - z, z };
};
export const fromCube = (x: number, _y: number, z: number): Pair => [x + ((z - (z & 1)) >> 1), z];
function cubeRound(x: number, y: number, z: number): Cube {
  let rx = Math.round(x),
    ry = Math.round(y),
    rz = Math.round(z);
  const dx = Math.abs(rx - x),
    dy = Math.abs(ry - y),
    dz = Math.abs(rz - z);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy > dz) ry = -rx - rz;
  else rz = -rx - ry;
  return { x: rx, y: ry, z: rz };
}
/* Linea di esagoni da a a b (cubi con arrotondamento), estesa oltre b nella stessa direzione. */
export function hexLine(aq: number, ar: number, bq: number, br: number): Pair[] {
  const A = toCube(aq, ar),
    B = toCube(bq, br);
  const N = hexDist(aq, ar, bq, br);
  const cubes: Cube[] = [];
  for (let i = 0; i <= N; i++) {
    const t = N === 0 ? 0 : i / N;
    cubes.push(cubeRound(A.x + (B.x - A.x) * t + 1e-6, A.y + (B.y - A.y) * t + 2e-6, A.z + (B.z - A.z) * t - 1e-6));
  }
  const cells: Pair[] = [];
  for (const c of cubes) {
    const [q, r] = fromCube(c.x, c.y, c.z);
    if (inBoard(q, r)) cells.push([q, r]);
  }
  if (cubes.length >= 2) {
    const last = cubes[cubes.length - 1],
      prev = cubes[cubes.length - 2];
    const sx = last.x - prev.x,
      sy = last.y - prev.y,
      sz = last.z - prev.z;
    for (let k = 1; k <= 14; k++) {
      const [q, r] = fromCube(last.x + sx * k, last.y + sy * k, last.z + sz * k);
      if (!inBoard(q, r)) break;
      cells.push([q, r]);
    }
  }
  return cells;
}
export const hexLabel = (q: number, r: number): string => String.fromCharCode(65 + q) + (r + 1);
export const DIRS: Cube[] = [
  { x: 1, y: -1, z: 0 },
  { x: 1, y: 0, z: -1 },
  { x: 0, y: 1, z: -1 },
  { x: -1, y: 1, z: 0 },
  { x: -1, y: 0, z: 1 },
  { x: 0, y: -1, z: 1 }
];
