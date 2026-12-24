/* How tinctures and shields are drawn and named. What they do is in the rules. */
import type { BeastId, CreatureId, Tincture } from '../core/types.ts';
import type { Drawing } from './assets.ts';

interface TinctureLook {
  hex: string;
  /** Gradient and hatching of the editor's shield, by id. */
  grad: string | null;
  pat: string | null;
  /** Italian adjective, masculine and feminine. */
  adjM: string;
  adjF: string;
}
export const LOOKS: Record<Tincture, TinctureLook> = {
  oro: { hex: '#E0A81E', grad: 'g-oro', pat: 'oro', adjM: "d'oro", adjF: "d'oro" },
  argento: { hex: '#C9D0D8', grad: 'g-argento', pat: null, adjM: "d'argento", adjF: "d'argento" },
  rosso: { hex: '#C62828', grad: null, pat: 'rosso', adjM: 'rosso', adjF: 'rossa' },
  azzurro: { hex: '#1E5AA8', grad: null, pat: 'azzurro', adjM: 'azzurro', adjF: 'azzurra' },
  nero: { hex: '#1B1B1F', grad: null, pat: 'nero', adjM: 'nero', adjF: 'nera' },
  verde: { hex: '#1B7F4B', grad: null, pat: 'verde', adjM: 'verde', adjF: 'verde' }
};

/** Outline of the shield in 300×360 coordinates. */
export const SHIELD_PATH = 'M 40 22 H 260 V 160 C 260 250 205 316 150 344 C 95 316 40 250 40 160 Z';

/** Shields saved when the bestiary had other creatures. */
export const OLD_CREATURES: Record<string, BeastId> = { fante: 'cinghiale', cavaliere: 'cavallo', lupo: 'cavallo' };

/** Easter egg chosen in the editor: only the drawing of the giant changes. */
export const drawingOf = (cre: CreatureId, woman?: boolean): Drawing =>
  cre === 'gigante' && woman ? 'gigante-femmina' : cre;
