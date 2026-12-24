/* Shields come from links and old saves: every value is checked before it is used. */
import { CAPI } from '../core/chiefs.ts';
import { FORMS } from '../core/company.ts';
import { ROSTER } from '../core/creatures.ts';
import type { BeastId, ChiefId, FormId, Tincture } from '../core/types.ts';
import { LOOKS } from './heraldry.ts';

const keyOf =
  <K extends string>(table: Record<K, unknown>) =>
  (v: unknown): v is K =>
    typeof v === 'string' && Object.hasOwn(table, v);

export const isForm = keyOf<FormId>(FORMS);
export const isTincture = keyOf<Tincture>(LOOKS);
export const isChief = keyOf<ChiefId>(CAPI);
export const isBeast = (v: unknown): v is BeastId => (ROSTER as unknown[]).includes(v);
