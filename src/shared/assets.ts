/* Addresses of the images and sounds, resolved by Vite at build time: a missing file is an error, not a broken image. */
import type { CreatureId, Tincture } from '../core/types.ts';

const TOKENS = import.meta.glob<string>('../../assets/tokens/*.png', { eager: true, query: '?url', import: 'default' });
const TOKENS_HD = import.meta.glob<string>('../../assets/tokens-hd/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
const BADGES = import.meta.glob<string>('../../assets/insegne/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
const VFX = import.meta.glob<string>('../../assets/kenney/vfx/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
});
const AUDIO = import.meta.glob<string>('../../assets/audio/*.{mp3,ogg}', {
  eager: true,
  query: '?url',
  import: 'default'
});

function find(files: Record<string, string>, path: string): string {
  const found = files[`../../assets/${path}`];
  if (!found) throw new Error(`missing asset ${path}`);
  return found;
}

/** Drawings: the creatures, the giantess and the wolf of a chief. */
export type Drawing = CreatureId | 'gigante-femmina' | 'lupo';
/** `nat` is the figure in its natural colours. */
export type TokenTint = Tincture | 'nat';

export const tokenUrl = (drawing: Drawing, tint: TokenTint | null): string =>
  find(TOKENS, `tokens/${drawing}-${tint || 'nat'}.png`);
export const tokenHdUrl = (drawing: Drawing, tint: TokenTint | null): string =>
  find(TOKENS_HD, `tokens-hd/${drawing}-${tint || 'nat'}.png`);
export const badgeUrl = (name: string): string => find(BADGES, `insegne/${name}.png`);
export const vfxUrl = (name: string): string => find(VFX, `kenney/vfx/${name}.png`);
export const audioUrl = (file: string): string => find(AUDIO, `audio/${file}`);
