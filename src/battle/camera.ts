/* The view of the board: zoom from 1 (all of it) to 3, always inside the edges. */
import { VBH, VBW } from '../core/hex.ts';
import { $ } from '../shared/dom.ts';

const board = () => $<SVGSVGElement>('board');
const button = (id: string) => $<HTMLButtonElement>(id);

/* Inquadratura: solo gli esagoni, con lo spazio per le teste delle pedine in alto */
const VIEW = { x: 14, y: 12, w: VBW - 28, h: VBH - 18 };

const cam = { z: 1, x: 0, y: 0 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function applyCam(): void {
  const v = VIEW,
    w = v.w / cam.z,
    h = v.h / cam.z;
  cam.x = clamp(cam.x, v.x + w / 2, v.x + v.w - w / 2);
  cam.y = clamp(cam.y, v.y + h / 2, v.y + v.h - h / 2);
  board().setAttribute('viewBox', [cam.x - w / 2, cam.y - h / 2, w, h].map(n => n.toFixed(1)).join(' '));
  board().classList.toggle('zoomed', cam.z > 1);
  button('zoomIn').disabled = cam.z >= 3;
  button('zoomOut').disabled = button('zoomFit').disabled = cam.z <= 1;
}
export function fitBoard(): void {
  cam.z = 1;
  applyCam();
}
const toBoard = (x: number, y: number) => new DOMPoint(x, y).matrixTransform(board().getScreenCTM()!.inverse());
export function zoomBy(k: number, x?: number, y?: number): void {
  // il punto sotto il puntatore (o il centro) resta fermo
  const p = x === undefined || y === undefined ? cam : toBoard(x, y),
    z = clamp(cam.z * k, 1, 3),
    f = cam.z / z;
  cam.x = p.x - (p.x - cam.x) * f;
  cam.y = p.y - (p.y - cam.y) * f;
  cam.z = z;
  applyCam();
}
interface Finger {
  x: number;
  y: number;
}
export function initZoom(board: SVGSVGElement): void {
  const fingers = new Map<number, Finger>();
  let start: Finger = { x: 0, y: 0 },
    dragged = false;
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  board.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    },
    { passive: false }
  );
  board.addEventListener('pointerdown', e => {
    if (e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) {
      start = { x: e.clientX, y: e.clientY };
      dragged = false;
    }
  });
  board.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    if (fingers.size === 2) {
      const a = spread();
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const b = spread();
      dragged = true;
      zoomBy(b.d / a.d, b.x, b.y);
      return;
    }
    if (!dragged && (cam.z === 1 || Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6)) return;
    if (!dragged) {
      dragged = true;
      board.setPointerCapture(e.pointerId);
      board.classList.add('panning');
    }
    const a = toBoard(was.x, was.y),
      b = toBoard(e.clientX, e.clientY);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    cam.x += a.x - b.x;
    cam.y += a.y - b.y;
    applyCam();
  });
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    board.classList.remove('panning');
  };
  for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, lift);
  board.addEventListener(
    'click',
    e => {
      if (dragged) {
        e.stopImmediatePropagation();
        dragged = false;
      }
    },
    true
  ); // trascinare non è cliccare
  $('zoomIn').addEventListener('click', () => zoomBy(1.4));
  $('zoomOut').addEventListener('click', () => zoomBy(1 / 1.4));
  $('zoomFit').addEventListener('click', fitBoard);
}
