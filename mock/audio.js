/* Musica e suoni condivisi da editor e battaglia. Le scelte restano in localStorage (hornm.audio).
   I pulsanti sono [data-audio="music"] e [data-audio="sfx"]. La musica parte al primo gesto: i browser non la lasciano partire prima. */
(() => {
  'use strict';
  const DIR = '../assets/audio/', KEY = 'hornm.audio', AT = 'hornm.musica';
  const on = { music: true, sfx: true };
  try { Object.assign(on, JSON.parse(localStorage.getItem(KEY))); } catch (e) { console.warn('Lettura dei dati salvati non riuscita', e); }

  const music = new Audio();
  music.preload = 'none'; music.loop = true; music.volume = .35;
  music.src = DIR + 'medieval-dream-frank-schroter.ogg';
  let gesture = false;
  const syncMusic = () => {
    if (on.music && gesture && !document.hidden) music.play().catch(e => console.warn('Musica non avviata', e)); else music.pause();
  };
  music.addEventListener('loadedmetadata', () => {        // riprende da dov'era nell'altra pagina
    let t = 0;
    try { t = +sessionStorage.getItem(AT) || 0; } catch (e) { console.warn('Lettura dei dati salvati non riuscita', e); }
    if (t < music.duration) music.currentTime = t;
  }, { once: true });
  addEventListener('pagehide', () => { try { if (music.currentTime) sessionStorage.setItem(AT, music.currentTime); } catch (e) { console.warn('Salvataggio non riuscito', e); } });

  const VOLUME = { passo: .5, volo: .5, colpo: .8, ko: .8, nero: .5, verde: .55 };
  const clips = {}, last = {};
  function play(name, delay = 0) {
    if (!on.sfx || !gesture || document.hidden) return;
    if (delay) { setTimeout(() => play(name), delay); return; }
    const t = performance.now();
    if (t - (last[name] ?? -1e9) < 120) return;           // una magia ad area suona una volta sola
    last[name] = t;
    const a = (clips[name] ??= new Audio(DIR + name + '.mp3')).cloneNode();
    a.volume = VOLUME[name] ?? .7;
    a.play().catch(e => console.warn('Suono non riprodotto', e));
  }

  const buttons = () => document.querySelectorAll('[data-audio]').forEach(b => b.setAttribute('aria-pressed', on[b.dataset.audio]));
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-audio]');
    if (!b) return;
    on[b.dataset.audio] = !on[b.dataset.audio];
    try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (err) { console.warn('Salvataggio non riuscito', err); }
    buttons(); syncMusic();
  });
  const wake = () => { if (!gesture) { gesture = true; syncMusic(); } };
  ['pointerup', 'keydown'].forEach(type => addEventListener(type, wake, true));
  document.addEventListener('visibilitychange', syncMusic);
  buttons();
  window.HeraldAudio = { play, on, music };
})();
