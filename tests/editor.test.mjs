/* Editor dello stemma: scelte nel popup, regole dello scudo, passaggio alla battaglia. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

const ROSTER = [
  'leone',
  'cinghiale',
  'cavallo',
  'gigante',
  'aquila',
  'grifone',
  'angelo',
  'viverna',
  'arciere',
  'centauro',
  'fuciliere'
];
let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

async function editor(size) {
  const page = await browser.newPage(size);
  await page.goto(pageUrl('index.html'));
  page.stemma = () => page.eval(() => JSON.parse(localStorage.getItem('hornm.stemma.v05')));
  page.popOpen = () => page.eval(() => !document.getElementById('pop').hidden);
  return page;
}
const done = async page => {
  assert.deepEqual(page.errors, []);
  await page.close();
};
const field = i => `.field[data-i="${i}"]`,
  opt = k => `[data-key="${k}"]`;

test('il clic su un campo apre il popup e le scelte si salvano', async () => {
  const p = await editor();
  await p.click(field(0));
  assert.ok(await p.popOpen());
  await p.click(opt('c:aquila'));
  await p.click(opt('t:verde'));
  await p.click(opt('b:argento'));
  const f = (await p.stemma()).campi[0];
  assert.deepEqual(f, { cre: 'aquila', animale: 'verde', nat: false, sfondo: 'argento' });
  await p.click(field(1));
  assert.ok(
    await p.eval(() => document.getElementById('pop').classList.contains('right')),
    'il popup passa al lato del nuovo campo'
  );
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

test("sullo scudo c'è una figura per ogni truppa", async () => {
  const p = await editor();
  await p.key('Escape');
  for (const [form, n] of [
    ['semplice', 3],
    ['bipartito', 4],
    ['quadripartito', 4]
  ]) {
    await p.click(`[data-form="${form}"]`);
    assert.equal(await p.eval(() => document.querySelectorAll('#shield .beast').length), n, form);
  }
  await done(p);
});

test('il popup divide le creature per ruolo, e la magia cresce con lo scudo che occupa', async () => {
  const p = await editor();
  await p.click(field(0));
  assert.deepEqual(
    await p.eval(() =>
      [...document.querySelectorAll('.role')].map(
        r => r.querySelector('h3').textContent + r.querySelectorAll('.tile').length
      )
    ),
    ['Terra4', 'Volo4', 'Tiro3']
  );
  await p.click(opt('t:rosso'));
  await p.click(opt('b:oro'));
  const stars = () => p.eval(() => document.querySelector('.stars').getAttribute('aria-label'));
  await p.click(opt('b:verde'));
  assert.equal(await stars(), 'livello 2 su 3');
  await p.click(field(1));
  await p.click(opt('b:verde'));
  assert.equal(await stars(), 'livello 3 su 3');
  if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/pop.png`);
  await done(p);
});

test('la scheda scudo mostra i valori della pedina, i capi e le magie', async () => {
  const p = await editor();
  await p.key('Escape');
  await p.click(field(0));
  const sheet = () =>
    p.eval(() => ({
      stats: [...document.querySelectorAll('.sheet dl > div')].map(d => d.textContent),
      text: document.querySelector('.sheet').textContent
    }));
  let s = await sheet();
  assert.deepEqual(
    s.stats.map(x => x.replace(/\d+$/, '')),
    ['Salute', 'Danno', 'Passi']
  );
  assert.deepEqual(
    s.stats.map(x => x.match(/\d+$/)[0]),
    ['5', '2', '2'],
    "leone d'oro: +1 salute, −2 passi"
  );
  assert.match(s.text, /oro, \+1 salute, −2 passi/);
  assert.doesNotMatch(s.text, /Pedine|Raggio|Cinghiale e gigante incassano/);
  assert.match(await p.eval(() => document.querySelector('.spell').textContent), /Rogo/);
  await p.click(opt('t:nat'));
  s = await sheet();
  assert.deepEqual(
    s.stats.map(x => x.match(/\d+$/)[0]),
    ['4', '2', '4'],
    'leone al naturale'
  );
  assert.match(s.text, /al naturale, nessun effetto/);
  await p.click(opt('t:rosso'));
  s = await sheet();
  assert.deepEqual(
    s.stats.map(x => x.match(/\d+$/)[0]),
    ['3', '3', '4'],
    'leone rosso'
  );
  assert.match(s.text, /rosso, \+1 danno da vicino/);
  await p.click(opt('t:nat'));
  await p.click(opt('c:arciere'));
  await p.key('Escape');
  await p.click('.chief');
  assert.match(await p.eval(() => document.querySelector('.pop-note').textContent), /1 di salute/);
  assert.equal(
    await p.eval(() => document.querySelectorAll('.capo').length),
    14,
    'otto capi più cinque nuovi e nessun capo'
  );
  const capoRow = k =>
    p.eval(k => [...document.querySelectorAll('.capo')].find(b => b.dataset.key === 'k:' + k).textContent, k);
  assert.match(await capoRow('lupo'), /Capo del lupo.*Preda/);
  assert.match(await capoRow('viverna'), /Capo della viverna.*Scaglie/);
  const arco = await capoRow('arco');
  assert.match(arco, /\+1 danno a chi tira/);
  assert.match(arco, /−1/);
  await p.click(opt('k:arco'));
  await p.key('Escape');
  await p.click(field(0));
  s = await sheet();
  assert.deepEqual(
    s.stats.map(x => x.replace(/\d+$/, '')),
    ['Salute', 'Danno', 'Passi', 'Gittata']
  );
  assert.deepEqual(
    s.stats.map(x => x.match(/\d+$/)[0]),
    ['2', '3', '2', '4'],
    "arciere con capo d'arco"
  );
  assert.match(s.text, /Capo d'arco.*−1 salute/);
  await done(p);
});

test('easter egg: un clic sulla scheda del gigante già scelto mostra la gigantessa, che resta e arriva in battaglia', async () => {
  const p = await browser.newPage();
  await p.goto(pageUrl('index.html'));
  await p.key('Escape');
  await p.click(field(0));
  await p.click(opt('c:gigante'));
  const hd = i => p.eval(i => document.querySelector(`.field[data-i="${i}"] .beast`).getAttribute('data-hd'), i);
  assert.match(await hd(0), /\/gigante-oro-[\w-]{8}\.png$/);
  await p.click(opt('c:gigante'));
  assert.match(await hd(0), /\/gigante-femmina-oro-[\w-]{8}\.png$/);
  let l = p.nextLoad();
  await p.eval(() => location.reload());
  await l;
  assert.match(await hd(0), /\/gigante-femmina-oro-[\w-]{8}\.png$/, 'la scelta è salvata');
  const stemma = await p.eval(() => localStorage.getItem('hornm.stemma.v05'));
  await p.goto(pageUrl('battle.html', '#stemma=' + Buffer.from(stemma).toString('base64url')));
  await p.waitFor(
    () =>
      document.querySelector('#tk-gigante-femmina-oro') &&
      document.querySelector('[data-u] use[href="#tk-gigante-femmina-oro"]')
  );
  assert.match(
    await p.eval(() =>
      document.querySelector('[data-u] use[href="#tk-gigante-femmina-oro"]').getAttribute('transform')
    ),
    /scale\(-/,
    'guarda verso il nemico'
  );
  if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/gigantessa.png`);
  await p.goto(pageUrl('index.html'));
  await p.key('Escape');
  await p.click(field(0));
  await p.click(opt('c:gigante'));
  assert.match(await hd(0), /\/gigante-oro-[\w-]{8}\.png$/, 'un altro clic torna al gigante');
  await done(p);
});

test('uno scudo salvato con le creature di prima si apre lo stesso', async () => {
  const old = {
    forma: 'bipartito',
    nome: 'Vecchia',
    campi: [
      { cre: 'fante', animale: 'oro', nat: false, sfondo: 'rosso', pedine: 3, slot: 4, vuoti: 1 },
      { cre: null, animale: 'rosso', nat: false, sfondo: 'oro', pedine: 0, slot: 4, vuoti: 4 }
    ]
  };
  const hash = '#stemma=' + Buffer.from(JSON.stringify(old)).toString('base64url');
  const p = await browser.newPage();
  await p.goto(pageUrl('index.html', hash));
  assert.deepEqual(await p.eval(() => JSON.parse(localStorage.getItem('hornm.stemma.v05')).campi.map(f => f.cre)), [
    'cinghiale',
    'leone'
  ]);
  await p.goto(pageUrl('battle.html', hash));
  assert.deepEqual(await p.eval(() => window.herald.rules.COMP.A.fields.map(f => f.cre)), ['cinghiale', 'leone']);
  await done(p);
});

test('il capo si sceglie in cima allo scudo, cambia i numeri, si toglie e arriva in battaglia', async () => {
  const p = await editor();
  await p.click(field(0));
  const health = () => p.eval(() => +document.querySelectorAll('.sheet dd')[0].textContent),
    full = await health();
  await p.key('Escape');
  await p.click('.chief');
  assert.ok(await p.popOpen());
  assert.equal(await p.eval(() => document.querySelectorAll('.capo').length), 14);
  await p.click(opt('k:croce'));
  assert.equal((await p.stemma()).capo, 'croce');
  if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/capo.png`);
  assert.equal(await p.eval(() => document.querySelectorAll('#shield .beast').length), 4);
  await p.key('Escape');
  assert.equal(await p.eval(() => document.activeElement.dataset.i), 'capo');
  await p.click(field(0));
  assert.ok((await health()) < full);
  assert.match(await p.eval(() => document.querySelector('.sheet').textContent), /Capo di Malta.*−1 salute/);
  let load = p.nextLoad();
  await p.click('#btnPlay');
  await p.click('#goCpu');
  await load;
  assert.match(await p.eval(() => document.querySelector('#capoA svg').getAttribute('aria-label')), /Capo di Malta/);
  await p.click('[popovertarget="menu"]');
  load = p.nextLoad();
  await p.click('#btnEdit');
  await load;
  assert.equal((await p.stemma()).capo, 'croce');
  await p.click('.chief');
  await p.click(opt('k:no'));
  assert.equal((await p.stemma()).capo, null);
  await done(p);
});

test('in due: la squadra 2 disegna il suo scudo, si può tornare indietro, e in battaglia arrivano entrambi', async () => {
  const p = await editor();
  await p.key('Escape');
  const second = () => p.eval(() => JSON.parse(localStorage.getItem('hornm.stemma2')));
  await p.click('[data-form="semplice"]');
  const one = await p.stemma();
  await p.click('#btnPlay');
  assert.ok(await p.eval(() => document.getElementById('modes').open));
  await p.key('Escape');
  assert.ok(!(await p.eval(() => document.getElementById('modes').open)));
  await p.click('#btnPlay');
  await p.click('#goDuo');
  assert.match(await p.eval(() => document.getElementById('turno').textContent), /Squadra 2/);
  await p.click('[data-form="quadripartito"]');
  await p.click(field(0));
  await p.click(opt('c:gigante'));
  await p.key('Escape');
  const two = await second();
  assert.equal(two.campi[0].cre, 'gigante');
  assert.deepEqual(await p.stemma(), one, 'lo scudo 1 non cambia');
  await p.click('#btnBack');
  assert.equal(await p.eval(() => document.getElementById('turno').hidden), true);
  assert.equal(await p.eval(() => document.querySelectorAll('#shield .field').length), 1);
  assert.deepEqual(await p.stemma(), one);
  await p.click('#btnPlay');
  await p.click('#goDuo');
  assert.deepEqual(await second(), two);
  const load = p.nextLoad();
  await p.click('#btnPlay');
  await load;
  assert.deepEqual(await p.eval(() => ['houseA', 'houseB'].map(i => document.getElementById(i).textContent)), [
    'Squadra 1',
    'Squadra 2'
  ]);
  assert.equal(await p.eval(() => window.herald.rules.COMP.B.fields[0].cre), 'gigante');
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

test('ogni scudo a caso ha un seme: riscritto ridà lo stesso scudo, anche dopo averlo modificato', async () => {
  const p = await editor();
  await p.key('Escape');
  const seed = () => p.eval(() => document.getElementById('seedInput').value),
    undo = () => p.eval(() => !document.getElementById('btnSeed').hidden);
  const type = v =>
    p.eval(v => {
      const i = document.getElementById('seedInput');
      i.value = v;
      i.dispatchEvent(new Event('change'));
    }, v);
  assert.equal(await seed(), '');
  await p.click('#btnRandom');
  const first = await p.stemma(),
    s = await seed();
  assert.match(s, /^[a-z0-9]{6}$/);
  assert.equal(first.seme, s);
  assert.equal(await undo(), false);
  await p.click('#btnRandom');
  assert.notEqual(await seed(), s);
  await type(' ' + s.toUpperCase());
  assert.deepEqual(await p.stemma(), first);
  await p.click('.chief');
  await p.click(opt(first.capo === 'api' ? 'k:no' : 'k:api'));
  assert.equal(await seed(), s);
  await p.key('Escape');
  assert.equal(await undo(), true);
  await p.click('#btnSeed');
  assert.deepEqual(await p.stemma(), first);
  assert.equal(await undo(), false);
  let load = p.nextLoad();
  await p.click('#btnPlay');
  await p.click('#goCpu');
  await load;
  assert.match(await p.eval(() => document.getElementById('seedLine').textContent), new RegExp(s));
  await p.click('[popovertarget="menu"]');
  load = p.nextLoad();
  await p.click('#btnEdit');
  await load;
  assert.equal(await seed(), s);
  await done(p);
});

test('300 scudi a caso rispettano tutti le regole', async () => {
  const p = await editor();
  const bad = await p.eval(roster => {
    const out = [];
    for (let i = 0; i < 300; i++) {
      document.getElementById('btnRandom').click();
      const s = JSON.parse(localStorage.getItem('hornm.stemma.v05'));
      if (
        s.campi.some(f => !roster.includes(f.cre) || (!f.nat && f.animale === f.sfondo)) ||
        new Set(s.campi.map(f => f.cre)).size < s.campi.length
      )
        out.push(s);
    }
    return out;
  }, ROSTER);
  assert.deepEqual(bad, []);
  await done(p);
});

test('lo stemma arriva in battaglia e torna uguale', async () => {
  const p = await editor();
  await p.click('[data-form="quadripartito"]');
  await p.click(field(3));
  await p.click(opt('t:nat'));
  /* al naturale la tinta non conta e la battaglia non la conserva */
  const fields = async () => (await p.stemma()).campi.map(f => (f.nat ? { ...f, animale: null } : f));
  const sent = await fields();
  let load = p.nextLoad();
  await p.click('#btnPlay');
  await p.click('#goCpu');
  await load;
  assert.ok(await p.eval(() => location.pathname.endsWith('battle.html')));
  assert.equal(await p.eval(() => document.querySelectorAll('#spells [data-spell]').length), 4);
  await p.click('[popovertarget="menu"]');
  load = p.nextLoad();
  await p.click('#btnEdit');
  await load;
  assert.deepEqual(await fields(), sent);
  await done(p);
});

for (const [w, h] of [
  [1440, 900],
  [1000, 720],
  [390, 844]
]) {
  test(`a ${w}×${h} popup e scudo restano entrambi usabili`, async () => {
    const p = await editor({ width: w, height: h });
    await p.key('Escape'); // chiude il tutorial della prima visita
    await p.click('[data-form="quadripartito"]');
    for (const i of [0, 1, 2, 3]) {
      await p.click(field(i));
      await p.click(opt('b:nero'));
    }
    assert.ok((await p.stemma()).campi.every(f => f.sfondo === 'nero'));
    assert.ok(await p.eval(() => document.documentElement.scrollWidth <= innerWidth));
    await done(p);
  });
}

test('ogni colore mostra vantaggio e svantaggio, e i numeri della scheda cambiano', async () => {
  const p = await editor();
  await p.click(field(0));
  await p.click(opt('c:leone'));
  await p.click(opt('b:verde'));
  const read = () =>
    p.eval(() => ({
      atk: +document.querySelectorAll('.sheet dd')[1].textContent,
      up: document.querySelector('.sheet .up dt')?.textContent,
      down: document.querySelector('.sheet .down dt')?.textContent
    }));
  await p.click(opt('t:nat'));
  const nat = await read();
  assert.deepEqual([nat.up, nat.down], [undefined, undefined]);
  await p.click(opt('t:rosso'));
  const red = await read();
  assert.ok(red.atk > nat.atk);
  assert.deepEqual([red.up, red.down], ['Danno', 'Salute']);
  assert.equal(await p.eval(() => document.querySelectorAll('.tints .sway svg').length), 13); // il nero ne ha tre
  await done(p);
});

test('tutorial: si apre alla prima visita, si sfoglia, poi solo dal pulsante ?', async () => {
  const p = await editor({ width: 1440, height: 900 });
  const card = () =>
    p.eval(() => (document.getElementById('tut').hidden ? null : document.getElementById('tutTitle').textContent));
  const titles = [];
  for (let i = 0; i < 4; i++) {
    titles.push(await card());
    await p.click('#tut .go');
  }
  assert.deepEqual(titles, [
    'Lo scudo è il tuo esercito',
    'Il colore della figura',
    'Lo sfondo è la magia',
    'Abbatti la torre'
  ]);
  assert.equal(await card(), null);
  await p.goto(pageUrl('index.html') + '?di-nuovo');
  assert.equal(await card(), null, 'alla seconda visita non riappare');
  await p.click('#btnHelp');
  assert.equal(await card(), 'Lo scudo è il tuo esercito');
  await p.key('Escape');
  assert.equal(await card(), null);
  await p.click('#btnHelp');
  await p.click(field(1));
  assert.equal(await card(), null, 'aprire un campo lo chiude');
  assert.ok(await p.popOpen());
  await done(p);
});

for (const [w, h] of [
  [1440, 900],
  [1024, 768],
  [390, 844]
])
  test(`tutorial dentro lo schermo a ${w}×${h}`, async () => {
    const p = await editor({ width: w, height: h });
    for (let i = 0; i < 4; i++) {
      await p.settle();
      const ok = await p.eval(() => {
        const t = document.getElementById('tut'),
          r = t.getBoundingClientRect(),
          s = document.getElementById('shield').getBoundingClientRect();
        return {
          inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
          fits: t.scrollWidth <= t.clientWidth,
          clear: innerWidth <= 820 || r.left >= s.right
        };
      });
      assert.deepEqual(ok, { inside: true, fits: true, clear: true }, 'scheda ' + (i + 1));
      await p.click('#tut .go');
    }
    await done(p);
  });

test('i vecchi indirizzi portano alle pagine nuove, con scudo e seme', async () => {
  const p = await browser.newPage();
  const shield = { forma: 'semplice', nome: 'Antica', campi: [{ cre: 'grifone', animale: 'oro', sfondo: 'nero' }] };
  const hash = '#stemma=' + Buffer.from(JSON.stringify(shield)).toString('base64url') + '&seed=drago';
  for (const old of ['mock/campioni.html', 'campioni/']) {
    await p.goto(pageUrl(old, hash));
    await p.waitFor(() => location.pathname === '/battle.html' && window.herald);
    assert.equal(await p.eval(() => document.getElementById('houseA').textContent), 'Casa Antica', old);
    assert.match(await p.eval(() => location.hash), /seed=drago/, old);
  }
  await p.goto(pageUrl('mock/creazione-scudo.html', hash));
  await p.waitFor(() => location.pathname === '/index.html' && document.getElementById('houseInput')?.value);
  assert.equal(await p.eval(() => document.getElementById('houseInput').value), 'Antica');
  await done(p);
});
