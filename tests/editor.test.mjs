/* Editor dello stemma: scelte nel popup, regole dello scudo, passaggio alla plancia. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, mockUrl } from './browser.mjs';

const COST = { leone: 30, aquila: 26, grifone: 30, cinghiale: 28, lupo: 26, viverna: 34, serpente: 32, centauro: 31, arciere: 26, torre: 80, angelo: 32, fuciliere: 36, fante: 30, cavaliere: 60, gigante: 40, albero: 26 };
let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

async function editor(size) {
  const page = await browser.newPage(size);
  await page.goto(mockUrl('creazione-scudo.html'));
  page.stemma = () => page.eval(() => JSON.parse(localStorage.getItem('hornm.stemma.v05')));
  page.popOpen = () => page.eval(() => !document.getElementById('pop').hidden);
  return page;
}
const done = async page => { assert.deepEqual(page.errors, []); await page.close(); };
const field = i => `.field[data-i="${i}"]`, opt = k => `[data-key="${k}"]`;

test('il clic su un campo apre il popup e le scelte si salvano', async () => {
  const p = await editor();
  await p.click(field(0));
  assert.ok(await p.popOpen());
  await p.click(opt('c:aquila')); await p.click(opt('t:verde')); await p.click(opt('b:argento')); await p.click(opt('n:2'));
  const f = (await p.stemma()).campi[0];
  assert.deepEqual([f.cre, f.animale, f.sfondo, f.pedine, f.vuoti], ['aquila', 'verde', 'argento', 2, 2]);
  await p.click(field(1));
  assert.ok(await p.eval(() => document.getElementById('pop').classList.contains('right')), 'il popup passa al lato del nuovo campo');
  await done(p);
});

test('sfondo e animale non hanno mai lo stesso colore', async () => {
  const p = await editor();
  await p.click(field(0));
  assert.equal(await p.eval(() => document.querySelector('.grounds :disabled').dataset.key), 'b:oro');
  await p.click(opt('t:rosso'));
  const f = (await p.stemma()).campi[0];
  assert.equal(f.animale, 'rosso');
  assert.notEqual(f.sfondo, 'rosso');
  await done(p);
});

test('i Punti Arma non si superano', async () => {
  const p = await editor();
  for (const i of [0, 1]) { await p.click(field(i)); await p.click(opt('c:viverna')); }
  const s = await p.stemma();
  assert.ok(s.campi.reduce((a, f) => a + f.pedine * COST[f.cre], 0) <= 240);
  assert.ok(s.campi.every(f => f.pedine >= 1));
  await done(p);
});

test('la scheda mostra numeri e bonus della creatura scelta', async () => {
  const p = await editor();
  await p.click(field(0));
  const sheet = () => p.eval(() => ({ n: [...document.querySelectorAll('.sheet dl > div')].map(d => d.textContent), t: document.querySelector('.sheet').textContent }));
  await p.click(opt('c:centauro')); await p.click(opt('t:rosso')); await p.click(opt('b:oro'));
  let s = await sheet();
  assert.deepEqual(s.n, ['Salute9', 'Attacco4', 'Velocità5', 'Raggio3', 'Costo31']);
  assert.match(s.t, /×1,5 contro argento, ×0,75 contro azzurro/);
  assert.match(s.t, /\+1 danno sulle caselle rosse/);
  await p.click(opt('t:argento'));
  assert.match((await sheet()).t, /recupera 2 salute ogni 3 round/);
  await p.click(opt('t:nat')); await p.click(opt('b:rosso'));
  s = await sheet();
  assert.match(s.t, /nessun bonus/); assert.doesNotMatch(s.t, /caselle/);
  await p.click(opt('c:'));
  assert.equal(await p.eval(() => document.querySelector('.sheet')), null);
  await done(p);
});

test('la torre è una sola pedina in tutto lo scudo', async () => {
  const p = await editor();
  await p.click(field(0)); await p.click(opt('c:torre'));
  const f = (await p.stemma()).campi[0];
  assert.deepEqual([f.cre, f.pedine, f.vuoti], ['torre', 1, 3]);
  assert.ok(await p.eval(() => document.querySelector('[data-key="n:2"]').disabled));
  if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/pop.png`);
  await p.click(field(1));
  assert.ok(await p.eval(() => document.querySelector('[data-key="c:torre"]').disabled));
  await done(p);
});

test('tastiera: Invio apre, Esc chiude e ridà il fuoco al campo', async () => {
  const p = await editor();
  await p.eval(() => document.querySelector('.field[data-i="1"]').focus());
  await p.key('Enter');
  assert.ok(await p.popOpen());
  await p.key('Escape');
  assert.ok(!(await p.popOpen()));
  assert.equal(await p.eval(() => document.activeElement.dataset.i), '1');
  await done(p);
});

test('300 scudi a caso rispettano tutti le regole', async () => {
  const p = await editor();
  const bad = await p.eval(cost => {
    const out = [];
    for (let i = 0; i < 300; i++) {
      document.getElementById('btnRandom').click();
      const s = JSON.parse(localStorage.getItem('hornm.stemma.v05'));
      const pa = s.campi.reduce((a, f) => a + f.pedine * cost[f.cre], 0);
      if (pa > 240 || s.campi.filter(f => f.cre === 'torre').length > 1 || s.campi.some(f => f.pedine < 1 || (f.cre === 'torre' && f.pedine > 1) || (!f.nat && f.animale === f.sfondo))) out.push(s);
    }
    return out;
  }, COST);
  assert.deepEqual(bad, []);
  await done(p);
});

test('senza animali non si gioca', async () => {
  const p = await editor();
  await p.click('[data-form="semplice"]');
  await p.click(field(0)); await p.click(opt('c:'));
  await p.click('#btnPlay');
  assert.ok(await p.eval(() => location.pathname.endsWith('creazione-scudo.html') && document.getElementById('toast').classList.contains('show')));
  await done(p);
});

test('lo stemma arriva alla plancia e torna uguale', async () => {
  const p = await editor();
  await p.click('[data-form="quadripartito"]');
  await p.click(field(3)); await p.click(opt('t:nat'));
  /* al naturale la tinta non conta e la plancia non la conserva */
  const fields = async () => (await p.stemma()).campi.map(f => f.nat ? { ...f, animale: null } : f);
  const sent = await fields();
  let load = p.nextLoad(); await p.click('#btnPlay'); await load;
  assert.ok(await p.eval(() => location.pathname.endsWith('plancia.html')));
  assert.equal(await p.eval(() => document.querySelectorAll('#spells [data-spell]').length), 4);
  await p.click('[popovertarget="menu"]');
  load = p.nextLoad(); await p.click('#btnEdit'); await load;
  assert.deepEqual(await fields(), sent);
  await done(p);
});

for (const [w, h] of [[1440, 900], [1000, 720], [390, 844]]) {
  test(`a ${w}×${h} popup e scudo restano entrambi usabili`, async () => {
    const p = await editor({ width: w, height: h });
    await p.key('Escape');                       // chiude il tutorial della prima visita
    await p.click('[data-form="quadripartito"]');
    for (const i of [0, 1, 2, 3]) { await p.click(field(i)); await p.click(opt('b:nero')); }
    assert.ok((await p.stemma()).campi.every(f => f.sfondo === 'nero'));
    assert.ok(await p.eval(() => document.documentElement.scrollWidth <= innerWidth));
    await done(p);
  });
}

test('la ruota dei contrasti gira in senso orario e segue le regole', async () => {
  const p = await editor({ width: 1440, height: 900 });
  const label = await p.eval(() => document.getElementById('wheel').getAttribute('aria-label'));
  const pairs = [...label.matchAll(/(\w+) è forte contro (\w+)/g)].map(m => [m[1].toLowerCase(), m[2]]);
  assert.deepEqual(pairs, [['oro', 'verde'], ['verde', 'nero'], ['nero', 'azzurro'], ['azzurro', 'rosso'], ['rosso', 'argento'], ['argento', 'oro']]);
  const turns = await p.eval(() => {
    const b = document.getElementById('wheel').getBoundingClientRect(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    return [...document.querySelectorAll('#wheel circle')].map(c => { const r = c.getBoundingClientRect(); return Math.atan2(r.y + r.height / 2 - cy, r.x + r.width / 2 - cx); });
  });
  turns.forEach((a, i) => { const d = (turns[(i + 1) % 6] - a + 2 * Math.PI) % (2 * Math.PI); assert.ok(d > 0 && d < Math.PI, 'il successivo è in senso orario'); });
  const clear = () => p.eval(() => {
    const w = document.querySelector('.wheel').getBoundingClientRect(), hit = e => { const r = e.getBoundingClientRect(); return r.width && r.left < w.right && r.right > w.left && r.top < w.bottom && r.bottom > w.top; };
    return !hit(document.getElementById('shield')) && !hit(document.getElementById('pop')) && w.left >= 0 && w.right <= innerWidth;
  });
  assert.ok(await clear(), 'a sinistra dello scudo');
  for (const i of [0, 1]) { await p.click(field(i)); await p.settle(); assert.ok(await clear(), 'non copre il popup del campo ' + i); }
  await done(p);
});

test('tutorial: si apre alla prima visita, si sfoglia, poi solo dal pulsante ?', async () => {
  const p = await editor({ width: 1440, height: 900 });
  const card = () => p.eval(() => document.getElementById('tut').hidden ? null : document.getElementById('tutTitle').textContent);
  const titles = [];
  for (let i = 0; i < 4; i++) { titles.push(await card()); await p.click('#tut .go'); }
  assert.deepEqual(titles, ['Hai 8 pedine', "Il colore dell'animale", 'Lo sfondo', 'Il mana']);
  assert.equal(await card(), null);
  await p.goto(mockUrl('creazione-scudo.html') + '?di-nuovo');
  assert.equal(await card(), null, 'alla seconda visita non riappare');
  await p.click('#btnHelp');
  assert.equal(await card(), 'Hai 8 pedine');
  await p.key('Escape');
  assert.equal(await card(), null);
  await p.click('#btnHelp'); await p.click(field(1));
  assert.equal(await card(), null, 'aprire un campo lo chiude');
  assert.ok(await p.popOpen());
  await done(p);
});

for (const [w, h] of [[1440, 900], [1024, 768], [390, 844]]) test(`tutorial dentro lo schermo a ${w}×${h}`, async () => {
  const p = await editor({ width: w, height: h });
  for (let i = 0; i < 4; i++) {
    await p.settle();
    const ok = await p.eval(() => {
      const t = document.getElementById('tut'), r = t.getBoundingClientRect(), s = document.getElementById('shield').getBoundingClientRect();
      return { inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, fits: t.scrollWidth <= t.clientWidth, clear: innerWidth <= 820 || r.left >= s.right };
    });
    assert.deepEqual(ok, { inside: true, fits: true, clear: true }, 'scheda ' + (i + 1));
    await p.click('#tut .go');
  }
  await done(p);
});
