/* Shields saved in the browser and carried by links. The Italian field names are the saved format: do not rename them. */
export const SHIELD_KEY = 'hornm.stemma.v05';
/** Shield of the second team in a two-player game. */
export const SHIELD_2_KEY = 'hornm.stemma2';

export interface SavedField {
  cre: string;
  animale: string | null;
  nat: boolean;
  sfondo: string;
  donna?: boolean;
}
export interface SavedShield {
  forma: string;
  capo?: string | null;
  seme?: string | null;
  nome?: string;
  campi: Partial<SavedField>[];
}

/** Private browsing can refuse access to the storage: the game goes on, and says so in the console. */
export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('Saved data not readable', e);
    return null;
  }
}
export function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (e) {
    console.warn('Data not saved', e);
  }
}
export function readShield(key: string): SavedShield | null {
  const text = read(key);
  if (!text) return null;
  try {
    return JSON.parse(text) as SavedShield;
  } catch (e) {
    console.warn('Saved shield not readable', e);
    return null;
  }
}

export function packShield(shield: SavedShield): string {
  const bytes = new TextEncoder().encode(JSON.stringify(shield));
  const text = Array.from(bytes, b => String.fromCharCode(b)).join('');
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpackShield(text: string): SavedShield {
  const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as SavedShield;
}
/** A value in the address, after the `#`. */
export const hashParam = (name: string): string | null =>
  location.hash.match(new RegExp(`[#&]${name}=([A-Za-z0-9_-]+)`))?.[1] ?? null;
export function shieldFromHash(name = 'stemma'): SavedShield | null {
  const text = hashParam(name);
  if (!text) return null;
  try {
    return unpackShield(text);
  } catch (e) {
    console.warn('Shield in the address not readable', e);
    return null;
  }
}
export function setAddress(hash = ''): void {
  try {
    history.replaceState(null, '', location.pathname + location.search + hash);
  } catch (e) {
    console.warn('Address not updated', e);
  }
}
