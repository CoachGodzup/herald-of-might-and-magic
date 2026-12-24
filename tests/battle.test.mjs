/* Pagina di battaglia: comandi, interfaccia, impaginazione. Le regole sono provate in rules.test.mjs. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, pageUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const SPELL_GROUNDS = ['rosso', 'azzurro', 'oro', 'argento'];
/* Uno scudo come lo scrive l'editor: una creatura per campo, al naturale */
const shield = (cres, nome = 'Prova', grounds = SPELL_GROUNDS) => ({
  forma: { 1: 'semplice', 2: 'bipartito', 4: 'quadripartito' }[cres.length],
  nome,
  campi: cres.map((cre, i) => ({ cre, animale: null, nat: true, sfondo: grounds[i] }))
});

async function battle({ seed = 'classico', stemma, stemma2, ...opts } = {}) {
  const page = await browser.newPage(opts);
  const hash = [stemma && 'stemma=' + pack(stemma), stemma2 && 'stemma2=' + pack(stemma2), 'seed=' + seed];
  await page.goto(pageUrl('battle.html', '#' + hash.filter(Boolean).join('&')));
  page.text = sel => page.eval(s => document.querySelector(s).textContent.trim(), sel);
  page.unit = id => page.eval(i => ({ ...window.herald.rules.unitById(i) }), id);
  page.put = (id, q, r) =>
    page.eval((i, q, r) => void Object.assign(window.herald.rules.unitById(i), { q, r }), id, q, r);
  page.tap = (q, r) =>
    page.eval(s => void document.querySelector(s).dispatchEvent(new MouseEvent('click', { bubbles: true })), hex(q, r));
  page.lines = () => page.eval(() => document.querySelectorAll('#logList .log-line').length);
  return page;
}
const done = async page => {
  assert.deepEqual(page.errors, []);
  await page.close();
};
const hex = (q, r) => `.hex[data-q="${q}"][data-r="${r}"]`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* Dopo il cambio di mano i comandi restano fermi per un attimo */
const handover = () => sleep(400);

/* Gioca passando sempre: seleziona una pedina propria e chiude la mossa, fino a fine partita */
const passToTheEnd = page =>
  page.eval(async () => {
    const G = window.herald.rules,
      end = performance.now() + 40000,
      wait = document.getElementById('btnWait');
    while (!document.getElementById('btnAgain')) {
      if (performance.now() > end) throw new Error('partita troppo lunga');
      const u = G.activeUnit() || G.ready('A')[0];
      if (u && u.side === 'A')
        document
          .querySelector(`.hex[data-q="${u.q}"][data-r="${u.r}"]`)
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (!wait.disabled) wait.click();
      await new Promise(r => setTimeout(r, 1));
    }
    return document.querySelector('#overlay h2').textContent;
  });

test('clic su una casella raggiungibile: la pedina si muove', async () => {
  const p = await battle({ stemma: shield(['leone', 'leone']) });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  const [q, r] = [u.q + 2, u.r];
  await p.hover(hex(q, r));
  assert.match(await p.text('#hintbar'), /^Muovi di 2/);
  await p.click(hex(q, r));
  assert.match(await p.text('#logList'), /Leone \(squadra 1\) si sposta in/);
  const moved = await p.unit(1);
  assert.deepEqual([moved.q, moved.r], [q, r]);
  await done(p);
});

test('passando su una pedina, torre compresa, se ne vede la scheda', async () => {
  const p = await battle({ stemma: shield(['grifone', 'leone']), stemma2: shield(['cinghiale', 'leone']) });
  const cards = await p.eval(() => {
    const G = window.herald.rules;
    return [G.alive('A')[0], G.alive('B')[0], G.towerOf('B')].map(u => [u.q, u.r]);
  });
  const names = [];
  for (const [q, r] of cards) {
    await p.hover(hex(q, r));
    names.push(await p.text('#unitCard h2'));
  }
  assert.deepEqual(names, ['Grifone al naturale', 'Cinghiale al naturale', 'Torre']);
  await done(p);
});

test('in due: nessuno gioca da solo, il doppio clic non ruba il turno e ricaricando si resta in due', async () => {
  const p = await battle({ stemma: shield(['leone'], 'Uno'), stemma2: shield(['cavallo'], 'Due') });
  const team = () => p.text('.hint .turno');
  const pickAndPass = async () => {
    const [q, r] = await p.eval(() => {
      const G = window.herald.rules,
        side = document.querySelector('.hint .turno').textContent.endsWith('1') ? 'A' : 'B',
        u = G.ready(side)[0];
      return [u.q, u.r];
    });
    await p.tap(q, r);
    await p.eval(() => {
      const b = document.getElementById('btnWait');
      b.click();
      b.click();
    });
  };
  assert.equal(await team(), 'Squadra 1');
  await pickAndPass();
  assert.equal(await team(), 'Squadra 2');
  const lines = await p.lines();
  await sleep(900); // più del tempo di riflessione del computer
  assert.equal(await p.lines(), lines, 'nessuno gioca da solo');
  await pickAndPass();
  assert.equal(await team(), 'Squadra 1');
  assert.match(await p.eval(() => location.hash), /due=1/);
  const load = p.nextLoad();
  await p.eval(() => location.reload());
  await load;
  assert.equal(await p.text('#houseB'), 'Casa Due');
  await done(p);
});

test('Fine mossa passa la mano al computer, che poi la restituisce', async () => {
  const p = await battle({ stemma: shield(['leone', 'leone']), speed: 5 });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  await p.click('#btnWait');
  assert.equal(await p.text('#hintbar'), 'Tocca al nemico');
  await p.waitFor(() => document.getElementById('hintbar').textContent.startsWith('Scegli quale pedina'));
  await done(p);
});

test('magia: senza mana non si arma, col mana si arma ed Esc annulla', async () => {
  const pressed = p => p.eval(() => document.querySelector('[data-spell]').getAttribute('aria-pressed'));
  const disabled = p => p.eval(() => document.querySelector('[data-spell]').getAttribute('aria-disabled'));
  const poor = await battle({ stemma: shield(['leone']) }); // forza 3, costa 3: al primo round non basta
  const a = await poor.unit(1);
  await poor.tap(a.q, a.r);
  assert.equal(await disabled(poor), 'true');
  await poor.click('[data-spell]');
  assert.equal(await pressed(poor), 'false');
  await done(poor);

  const p = await battle({ stemma: shield(['leone', 'leone', 'leone', 'leone']) }); // forza 1, costa 1
  const b = await p.unit(1);
  await p.tap(b.q, b.r);
  assert.equal(await disabled(p), 'false');
  await p.click('[data-spell]');
  assert.equal(await pressed(p), 'true');
  assert.match(await p.text('#hintbar'), /^Rogo \(forza 1\)/);
  await p.key('Escape');
  assert.equal(await pressed(p), 'false');
  await done(p);
});

test('magie dalla pagina: il Rogo su un esagono, il Maremoto su partenza e direzione', async () => {
  const p = await battle({
    stemma: shield(['leone', 'leone', 'leone', 'leone']),
    stemma2: shield(['leone', 'leone', 'leone', 'leone'])
  });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  await p.click('[data-spell="rosso"]');
  await p.hover(hex(4, 4));
  await p.click(hex(4, 4));
  assert.match(await p.text('#logList'), /Rogo/);
  assert.ok(await p.eval(() => !!document.querySelector('.fiamma')), 'il fuoco resta sulla plancia');
  await handover();

  const id = await p.eval(() => window.herald.rules.ready('B')[0].id),
    foe = await p.unit(id);
  await p.tap(foe.q, foe.r);
  await p.click('[data-spell="azzurro"]');
  await p.hover(hex(4, 2));
  await p.click(hex(4, 2));
  assert.match(await p.text('#hintbar'), /direzione dell'onda/);
  await p.hover(hex(3, 2));
  await p.click(hex(3, 2));
  assert.match(await p.text('#logList'), /Maremoto/);
  await done(p);
});

test('menu: stesso avversario, nuova battaglia, registro', async () => {
  const p = await battle({ seed: 'drago' });
  const rival = await p.text('#houseB'),
    seed = () => p.eval(() => location.hash);
  await p.click('[popovertarget="menu"]');
  await p.click('#btnRematch');
  assert.equal(await seed(), '#seed=drago');
  assert.equal(await p.text('#houseB'), rival);
  await p.click('[popovertarget="menu"]');
  await p.click('#btnNew');
  assert.notEqual(await seed(), '#seed=drago');
  const logOpen = () => p.eval(() => document.getElementById('logPanel').matches(':popover-open'));
  await p.click('[popovertarget="logPanel"]');
  assert.ok(await logOpen());
  await p.click('[popovertarget="logPanel"]');
  assert.ok(!(await logOpen()));
  await done(p);
});

const QUARTERED = shield(['leone', 'grifone', 'cinghiale', 'centauro'], 'Casa del Serpente Azzurro', [
  'oro',
  'rosso',
  'azzurro',
  'argento'
]);
for (const [w, h] of [
  [1440, 900],
  [1280, 680],
  [1024, 768],
  [390, 844]
])
  for (const [spells, stemma] of [
    [1, shield(['leone'])],
    [4, QUARTERED]
  ]) {
    test(`a ${w}×${h} con ${spells} magie niente è tagliato o coperto`, async () => {
      const p = await battle({ width: w, height: h, stemma });
      await p.settle();
      assert.equal(await p.eval(() => document.querySelectorAll('.spell').length), spells);
      const bad = await p.eval(() => {
        const out = [];
        if (document.documentElement.scrollWidth > innerWidth) out.push('scroll orizzontale');
        for (const el of document.querySelectorAll('.house, .rival, .unit-card, .spell, .hint, .chunk, .queue')) {
          // sui telefoni le magie scorrono di lato nella loro fila: che ci si arrivi lo controlla mobile.test.mjs
          const row = el.closest('.spell-row');
          if (row && row.scrollWidth > row.clientWidth) continue;
          const b = el.getBoundingClientRect();
          if (b.width && (b.left < 0 || b.right > innerWidth + 1))
            out.push('fuori schermo: ' + (el.id || el.className));
        }
        for (const el of document.querySelectorAll('.spell-txt')) {
          const b = el.getBoundingClientRect(),
            box = el.parentElement.getBoundingClientRect();
          if (b.bottom > box.bottom || b.top < box.top || el.scrollWidth > el.clientWidth + 1)
            out.push('testo fuori dal riquadro: ' + el.textContent.trim().slice(0, 40));
        }
        const q = document.querySelector('.queue').getBoundingClientRect(),
          side = document.querySelector('.side.b .side-txt').getBoundingClientRect();
        if (q.right > side.left && q.top < side.bottom && q.bottom > side.top)
          out.push('la coda dei turni copre la squadra 2');
        return out;
      });
      assert.deepEqual(bad, []);
      await p.click('[popovertarget="menu"]');
      await p.click('#btnRematch');
      await done(p);
    });
  }

test('zoom: pulsanti, tasti, rotellina e trascinamento', async () => {
  const p = await battle();
  const viewBox = () => p.eval(() => document.getElementById('board').getAttribute('viewBox').split(' ').map(Number));
  const full = await viewBox();
  assert.ok(await p.eval(() => document.getElementById('zoomOut').disabled));
  await p.click('#zoomIn');
  assert.ok((await viewBox())[2] < full[2]);
  await p.key('0');
  assert.deepEqual(await viewBox(), full);
  /* la rotellina ingrandisce tenendo fermo il punto sotto il puntatore */
  const moved = await p.eval(
    sel => {
      const b = document.getElementById('board'),
        centre = () => {
          const r = document.querySelector(sel).getBoundingClientRect();
          return [r.x + r.width / 2, r.y + r.height / 2];
        };
      const [x, y] = centre();
      b.dispatchEvent(
        new WheelEvent('wheel', { deltaY: -400, clientX: x, clientY: y, bubbles: true, cancelable: true })
      );
      const [x2, y2] = centre();
      return Math.hypot(x - x2, y - y2);
    },
    hex(4, 4)
  );
  assert.ok(moved < 4, `spostato di ${moved} px`);
  /* trascinare sposta la vista e non muove la pedina */
  const start = await viewBox(),
    lines = await p.lines();
  await p.eval(
    sel => {
      const el = document.querySelector(sel),
        r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      document.getElementById('board').setPointerCapture = () => {};
      const ev = (type, dx) =>
        el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x + dx, clientY: y, bubbles: true }));
      ev('pointerdown', 0);
      ev('pointermove', 20);
      ev('pointermove', 60);
      ev('pointerup', 60);
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    },
    hex(3, 4)
  );
  assert.ok((await viewBox())[0] < start[0]);
  assert.equal(await p.lines(), lines);
  for (let i = 0; i < 8; i++) await p.eval(() => document.getElementById('zoomOut').click());
  assert.deepEqual(await viewBox(), full);
  await done(p);
});

test('le torri portano lo scudo della casata e la loro salute', async () => {
  const p = await battle({ stemma: QUARTERED });
  const arms = await p.eval(() =>
    ['A', 'B'].map(s => document.getElementById('arms' + s).nextElementSibling.querySelectorAll('rect').length)
  );
  assert.equal(arms[0], 4);
  assert.ok(arms[1] >= 1);
  assert.match(await p.text('#balanceBar'), /^12\s*12$/);
  await done(p);
});

test('il terreno cambia col seed ma resta uguale a parità di seed', async () => {
  const look = async seed => {
    const p = await battle({ seed });
    const terrain = await p.eval(
      () =>
        [...document.querySelectorAll('.hex use')].map(u => u.getAttribute('href')).join() +
        document.querySelectorAll('.hex').length
    );
    await done(p);
    return terrain;
  };
  const [a, b, c] = [await look('drago'), await look('drago'), await look('torre')];
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /tile-/);
});

test("chi cammina percorre più di un esagono e l'area si vede tutta", async () => {
  const p = await battle({ stemma: shield(['cavallo']) });
  const u = await p.unit(1);
  await p.tap(u.q, u.r);
  const n = await p.eval(
    () => [...document.querySelectorAll('.hex')].filter(h => h.innerHTML.includes('rgba(190,222,255,.3)')).length
  );
  assert.ok(n > 10, `solo ${n} esagoni raggiungibili`);
  await done(p);
});

test('suoni: la mossa suona, i pulsanti li spengono e la scelta resta', async () => {
  const p = await battle({ stemma: shield(['grifone']) });
  await p.eval(() => {
    window.heard = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      window.heard.push(
        this.src
          .split('/')
          .pop()
          .replace(/-[\w-]{8}(?=\.\w+$)/, '')
      ); // senza l'impronta messa da Vite
      return play.call(this);
    };
  });
  const u = await p.unit(1);
  await p.click(hex(u.q, u.r));
  await p.click(hex(u.q + 1, u.r));
  const heard = () => p.eval(() => window.heard.splice(0));
  const got = await heard();
  assert.ok(got.includes('volo.mp3') && got.some(f => f.startsWith('medieval-dream')), got.join());
  await p.waitFor(() => window.herald.audio.music.currentTime > 0);
  await p.click('[popovertarget="menu"]');
  await p.click('[data-audio="music"]');
  await p.click('[data-audio="sfx"]');
  assert.ok(await p.eval(() => window.herald.audio.music.paused));
  await heard();
  await p.eval(() => window.herald.audio.play('rosso'));
  assert.deepEqual(await heard(), []);
  await p.goto(pageUrl('battle.html', '?di-nuovo#seed=classico'));
  assert.deepEqual(
    await p.eval(() => [...document.querySelectorAll('[data-audio]')].map(b => b.getAttribute('aria-pressed'))),
    ['false', 'false']
  );
  await done(p);
});

test('a fine partita compare lo stemma del vincitore, dentro lo schermo', async () => {
  const p = await battle({ speed: 40 });
  const rival = await p.text('#houseB');
  assert.equal(await passToTheEnd(p), 'Sconfitta');
  for (const [w, h] of [
    [1440, 900],
    [1280, 680],
    [390, 844]
  ]) {
    await p.resize(w, h);
    await p.settle();
    const got = await p.eval(() => {
      const arms = document.querySelector('.ov-arms'),
        r = document.querySelector('.ov-card').getBoundingClientRect();
      return {
        label: arms.getAttribute('aria-label'),
        motto: arms.querySelector('text').textContent,
        inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
      };
    });
    assert.deepEqual(got, { label: 'Stemma di ' + rival, motto: rival, inside: true }, `${w}×${h}`);
  }
  await p.click('#btnAgain');
  assert.equal(await p.eval(() => document.querySelector('.ov-card')), null);
  await done(p);
});

test('aquila: dopo il colpo può ancora allontanarsi, poi la mossa passa', async () => {
  const p = await battle({ stemma: shield(['aquila']), stemma2: shield(['gigante']) });
  const foe = await p.eval(() => window.herald.rules.alive('B')[0].id);
  await p.put(1, 3, 4);
  await p.put(foe, 4, 4);
  await p.tap(3, 4);
  await p.hover(hex(4, 4));
  assert.match(await p.text('#hintbar'), /^Squadra 1Gigante.*perde 1 di salute, non risponde più/);
  await p.click(hex(4, 4));
  assert.equal(await p.eval(() => window.herald.rules.activeUnit()?.id), 1, "tocca ancora all'aquila");
  await p.hover(hex(0, 0));
  assert.match(await p.text('#hintbar'), /Muovi/);
  await done(p);
});

test('un clic lento non si perde se intanto finisce un effetto e la pagina si ridisegna', async () => {
  // quattro campi: magie di forza 1, che si possono lanciare già al primo round
  const p = await battle({
    stemma: shield(['leone', 'leone', 'leone', 'leone'], 'Uno'),
    stemma2: shield(['leone', 'leone', 'leone', 'leone'], 'Due')
  });
  const [first, second] = await p.eval(() => {
    const G = window.herald.rules,
      mine = G.ready('A').length && !document.querySelector('.hint .turno').textContent.endsWith('2') ? 'A' : 'B';
    return G.ready(mine).map(u => ({ id: u.id, q: u.q, r: u.r }));
  });
  /* Un effetto parte, e mentre il tasto è giù finisce: la pagina si ridisegna */
  const slowClick = async selector => {
    await p.settle();
    const [x, y] = await p.eval(sel => {
      const b = document.querySelector(sel).getBoundingClientRect();
      return [b.x + b.width / 2, b.y + b.height / 2];
    }, selector);
    await p.eval(() => window.herald.rules.on.fx({ q: 4, r: 4 }, 'cura', 0));
    await p.clickAt(x, y, 2500);
  };
  const active = () => p.eval(() => window.herald.rules.activeUnit()?.id);

  await slowClick(hex(first.q, first.r));
  assert.equal(await active(), first.id, 'sulla plancia');
  await slowClick(`[data-chip="${second.id}"]`);
  assert.equal(await active(), second.id, 'sulla coda dei turni');
  await slowClick('[data-spell="rosso"]');
  assert.equal(
    await p.eval(() => document.querySelector('[data-spell="rosso"]').getAttribute('aria-pressed')),
    'true',
    'sulle magie'
  );
  await done(p);
});
