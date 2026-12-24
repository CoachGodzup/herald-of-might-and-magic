/* The heraldic tinctures: what the colour of a figure does. */
import { CREATURES } from './creatures.ts';
import type { CreatureId, Tincture, TinctureEffect } from './types.ts';

export const TINTS: Tincture[] = ['oro', 'argento', 'rosso', 'azzurro', 'nero', 'verde'];
/* Colori della figura: vantaggio e svantaggio in punti interi; minimo 1. Sul gigante i colori veloci valgono metà passi, i lenti non hanno effetto. */
export const TINT: Record<Tincture, TinctureEffect> = {
  rosso: { lama: 1, salute: -1 },
  verde: { salute: 1, danno: -1 },
  nero: { danno: 1, vel: -1, salute: -1 },
  oro: { salute: 1, vel: -2 },
  azzurro: { vel: 2, danno: -1 },
  argento: { vel: 2, salute: -1 }
};
const tintText = (M: TinctureEffect): string => {
  const p: string[] = [];
  if (M.lama)
    p.push(`${M.lama > 0 ? '+' : '−'}${Math.abs(M.lama)} danno da vicino${M.lama > 0 ? ' (non in risposta)' : ''}`);
  if (M.danno) p.push(`${M.danno > 0 ? '+' : '−'}${Math.abs(M.danno)} danno${M.danno < 0 ? ' (minimo 1)' : ''}`);
  if (M.salute) p.push(`${M.salute > 0 ? '+' : '−'}${Math.abs(M.salute)} salute`);
  if (M.vel) p.push(`${M.vel > 0 ? '+' : '−'}${Math.abs(M.vel)} ${Math.abs(M.vel) === 1 ? 'passo' : 'passi'}`);
  return p.join(', ');
};
export const tintFor = (cre: CreatureId, tint: Tincture | null): (TinctureEffect & { text: string }) | null => {
  const M = tint && TINT[tint];
  if (!M) return null;
  if (CREATURES[cre]?.fermo && M.vel) {
    if (M.vel < 0) return null;
    const vel = Math.max(1, Math.floor(M.vel / 2));
    return { ...M, vel, text: tintText({ ...M, vel }) };
  }
  return { ...M, text: tintText(M) };
};
