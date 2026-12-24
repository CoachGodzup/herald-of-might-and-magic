/* Music and sounds of both pages. The choices stay in localStorage.
   Buttons are [data-audio="music"] and [data-audio="sfx"]. Music starts at the first gesture: browsers refuse it before. */
import { audioUrl } from './assets.ts';
import { closest } from './dom.ts';
import { read, write } from './storage.ts';

const KEY = 'hornm.audio';
/** Where the music was, to go on from there in the other page. */
const POSITION_KEY = 'hornm.musica';
type Channel = 'music' | 'sfx';

const enabled: Record<Channel, boolean> = { music: true, sfx: true };
try {
  Object.assign(enabled, JSON.parse(read(KEY) ?? '{}'));
} catch (e) {
  console.warn('Saved audio settings not readable', e);
}

export const music = new Audio();
music.preload = 'none';
music.loop = true;
music.volume = 0.35;
music.src = audioUrl('medieval-dream-frank-schroter.ogg');

let gesture = false;
function syncMusic(): void {
  if (enabled.music && gesture && !document.hidden) music.play().catch(e => console.warn('Music not started', e));
  else music.pause();
}
music.addEventListener(
  'loadedmetadata',
  () => {
    let at = 0;
    try {
      at = Number(sessionStorage.getItem(POSITION_KEY)) || 0;
    } catch (e) {
      console.warn('Saved data not readable', e);
    }
    if (at < music.duration) music.currentTime = at;
  },
  { once: true }
);
addEventListener('pagehide', () => {
  try {
    if (music.currentTime) sessionStorage.setItem(POSITION_KEY, String(music.currentTime));
  } catch (e) {
    console.warn('Data not saved', e);
  }
});

const VOLUMES: Record<string, number> = { passo: 0.5, volo: 0.5, colpo: 0.8, ko: 0.8, nero: 0.5, verde: 0.55 };
const clips = new Map<string, HTMLAudioElement>();
const lastPlayed = new Map<string, number>();
export function play(name: string, delay = 0): void {
  if (!enabled.sfx || !gesture || document.hidden) return;
  if (delay) {
    setTimeout(() => play(name), delay);
    return;
  }
  const t = performance.now();
  if (t - (lastPlayed.get(name) ?? -Infinity) < 120) return; // an area spell sounds only once
  lastPlayed.set(name, t);
  let clip = clips.get(name);
  if (!clip) clips.set(name, (clip = new Audio(audioUrl(`${name}.mp3`))));
  const sound = clip.cloneNode() as HTMLAudioElement;
  sound.volume = VOLUMES[name] ?? 0.7;
  sound.play().catch(e => console.warn('Sound not played', e));
}

function showChoices(): void {
  document
    .querySelectorAll<HTMLElement>('[data-audio]')
    .forEach(b => b.setAttribute('aria-pressed', String(enabled[b.dataset.audio as Channel])));
}
/** Wires the audio buttons of the page. */
export function initAudio(): void {
  document.addEventListener('click', e => {
    const button = closest(e, '[data-audio]');
    if (!button) return;
    const channel = button.dataset.audio as Channel;
    enabled[channel] = !enabled[channel];
    write(KEY, JSON.stringify(enabled));
    showChoices();
    syncMusic();
  });
  const wake = () => {
    if (gesture) return;
    gesture = true;
    syncMusic();
  };
  for (const type of ['pointerup', 'keydown']) addEventListener(type, wake, true);
  document.addEventListener('visibilitychange', syncMusic);
  showChoices();
}
