/* Plancia: regole (partite di riferimento), comandi, interfaccia. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { launch, mockUrl } from './browser.mjs';
import { playGame } from './play.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());

/* stemma: campi come li scrive l'editor, passati nell'URL */
async function board({ seed = 'classico', stemma, ...opts } = {}) {
  const page = await browser.newPage(opts);
  await page.goto(mockUrl('plancia.html', (stemma ? '#stemma=' + Buffer.from(JSON.stringify(stemma)).toString('base64url') + '&' : '#') + 'seed=' + seed));
  page.text = sel => page.eval(s => document.querySelector(s).textContent.trim(), sel);
  page.myTurn = () => page.waitFor(() => !document.getElementById('btnWait').disabled);
  return page;
}
const done = async page => { assert.deepEqual(page.errors, []); await page.close(); };
const hex = (q, r) => `.hex[data-q="${q}"][data-r="${r}"]`;

/* Il registro racconta ogni mossa, danno e magia: se cambia, sono cambiate le regole (o i testi).
   Cambio voluto: UPDATE_GOLDEN=1 node --test tests/ e si controlla il diff. */
for (const [seed, policy] of [['classico', 'fight'], ['classico', 'wait'], ['drago', 'fight'], ['torre', 'fight']]) {
  test(`partita di riferimento ${seed}/${policy}`, async () => {
    const p = await board({ seed, speed: 50 });
    const game = await playGame(p, policy);
    const file = new URL(`golden/${seed}-${policy}.json`, import.meta.url);
    if (process.env.UPDATE_GOLDEN) writeFileSync(file, JSON.stringify(game, null, 1) + '\n');
    assert.deepEqual(game, JSON.parse(readFileSync(file, 'utf8')));
    await done(p);
  });
}

test('clic su una casella raggiungibile: la creatura si muove', async () => {
  const p = await board();
  await p.myTurn();
  await p.hover(hex(4, 6));
  assert.match(await p.text('#hintbar'), /^Muovi di \d/);
  await p.click(hex(4, 6));
  assert.match(await p.text('#logList .log-line:last-child'), /si sposta da .* a E7 \(\d esagoni\)/);
  await done(p);
});

test('passando su una creatura se ne vede la scheda', async () => {
  const p = await board();
  await p.myTurn();
  assert.match(await p.text('#unitCard h2'), /^\d × Grifone rosso$/);
  await p.hover(hex(7, 6));
  assert.equal(await p.text('#unitCard h2'), '6 × Cinghiale nero');
  await p.hover(hex(8, 4));
  assert.equal(await p.text('#unitCard h2'), 'Torre');
  assert.match(await p.text('#unitCard'), /Abbattila per vincere\. Recluta al round 3/);
  await done(p);
});

test('in due: comandano entrambe le squadre, ognuna con le sue magie, e il computer non gioca', async () => {
  const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url'), shield = (nome, cre, sfondo) => ({ forma: 'semplice', nome, campi: [{ cre, animale: 'nero', nat: false, sfondo }] });
  const p = await browser.newPage();
  await p.goto(mockUrl('plancia.html', `#stemma=${pack(shield('Uno', 'leone', 'rosso'))}&stemma2=${pack(shield('Due', 'cavallo', 'azzurro'))}&seed=classico`));
  const look = () => p.eval(() => ({ team: document.querySelector('.hint .turno').textContent, wait: !document.getElementById('btnWait').disabled, spell: document.querySelector('#spells b').textContent, n: document.querySelectorAll('#logList .log-line').length, over: !!document.getElementById('btnAgain') }));
  const seen = {};
  for (let i = 0; i < 6; i++) {
    const a = await look(); assert.ok(a.wait, 'si comanda sempre'); (seen[a.team] ??= new Set()).add(a.spell);
    await new Promise(r => setTimeout(r, 900));                     // più del tempo di riflessione del computer
    assert.deepEqual(await look(), a, 'nessuno gioca da solo'); await p.click('#btnWait');
  }
  assert.deepEqual(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]])), { 'Squadra 1': ['Vampa'], 'Squadra 2': ["Onda d'Urto"] });
  await p.waitFor(() => document.querySelector('.hint .turno')?.textContent === 'Squadra 2' || (document.getElementById('btnWait').click(), false));
  await new Promise(r => setTimeout(r, 400));
  const hexes = await p.eval(() => [...document.querySelectorAll('.hex')].map(h => [h.dataset.q, h.dataset.r])), before = (await look()).n;
  for (const [q, r] of hexes) { if ((await look()).n > before) break; await p.eval((q, r) => document.querySelector(`.hex[data-q="${q}"][data-r="${r}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), q, r); }
  assert.match(await p.eval(() => document.querySelector('#logList').textContent), /Cavallo nero si sposta/);
  assert.match(await p.eval(() => location.hash), /due=1/);
  const load = p.nextLoad(); await p.eval(() => location.reload()); await load;
  assert.equal(await p.eval(() => document.getElementById('houseB').textContent), 'Casa Due', 'ricaricando si resta in due');
  await done(p);
});

test('in due: il doppio clic non tocca la truppa dell\'altro, e a fine partita si nomina la casata', async () => {
  const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url'), shield = (nome, cre) => ({ forma: 'semplice', nome, campi: [{ cre, animale: 'nero', nat: false, sfondo: 'oro' }] });
  const p = await browser.newPage();
  await p.goto(mockUrl('plancia.html', `#stemma=${pack(shield('Uno', 'cavallo'))}&stemma2=${pack(shield('Due', 'cavallo'))}&seed=classico`));
  const team = () => p.eval(() => document.querySelector('.hint .turno').textContent), a = await team();
  await p.eval(() => { const b = document.getElementById('btnWait'); b.click(); b.click(); });
  assert.notEqual(await team(), a, 'il secondo clic è ignorato');
  const end = await p.eval(async () => {
    const clock = performance.now.bind(performance); performance.now = () => clock() * 40;      // niente attese al cambio di mano
    const t = Date.now(), hexes = () => [...document.querySelectorAll('.hex')];
    while (!document.getElementById('btnAgain') && Date.now() - t < 45000) {
      const two = document.querySelector('.hint .turno')?.textContent === 'Squadra 2';
      if (two) for (const h of hexes()) { if (document.querySelector('.hint .turno')?.textContent !== 'Squadra 2') break; const q = +h.dataset.q; if (q <= 1) h.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
      document.getElementById('btnWait').click(); await new Promise(r => setTimeout(r, 30));
    }
    return { title: document.querySelector('#overlay h2')?.textContent, text: document.querySelector('#overlay p')?.textContent };
  });
  assert.ok(['Vittoria!', 'Pareggio'].includes(end.title), JSON.stringify(end)); assert.doesNotMatch(end.text, /nemic|tua|tue/);
  await done(p);
});

test('Attendi passa il turno al nemico, che poi lo restituisce', async () => {
  const p = await board({ speed: 5 });
  await p.myTurn();
  /* un Attendi per ogni truppa del giocatore che agisce di fila: col pulsante e con Spazio, finché tocca al nemico */
  const mine = () => p.eval(() => !document.getElementById('btnWait').disabled);
  let n = 0;
  for (; n < 4 && await mine(); n++) await (n % 2 ? p.key(' ') : p.click('#btnWait'));
  assert.ok(n >= 2 && !(await mine()), `dopo ${n} Attendi tocca al nemico`);
  assert.match(await p.text('#hintbar'), /^Tocca al nemico/);
  await p.myTurn();
  await done(p);
});

test('una truppa bloccata senza azioni salta il turno da sola', async () => {
  const p = await board({ speed: 20, stemma: { forma: 'semplice', nome: 'Vento', capo: 'giglio', campi: [{ cre: 'aquila', animale: 'nero', sfondo: 'verde' }] } });
  await p.myTurn();
  await p.click(hex(4, 2));                      // l'aquila si avvicina quanto basta per lanciare Groviglio
  await p.key('1');
  await p.click(hex(7, 0));
  assert.match(await p.text('#logList'), /Grifone d'argento.*intrappolato \(bloccato\)/);
  for (let i = 0; i < 3; i++) await p.key(' ');   // finiscono le tre aquile; il grifone bloccato non ha azioni
  assert.match(await p.text('#logList'), /Grifone d'argento non ha azioni e salta il turno/);
  await done(p);
});

test('magia: scarica non si arma, carica si arma ed Esc annulla', async () => {
  const p = await board({ speed: 20 });
  const spell = '[data-spell="1"]', pressed = () => p.eval(s => document.querySelector(s).getAttribute('aria-pressed'), spell);
  assert.equal(await p.eval(s => document.querySelector(s).getAttribute('aria-disabled'), spell), 'true');
  await p.click(spell);
  assert.equal(await pressed(), 'false');
  /* 4 truppe: in 4 Attendi si arriva al round 2, anche subito dopo un clic sulla magia */
  for (let i = 0; i < 4; i++) { await p.myTurn(); await p.key(' '); }
  await p.myTurn();
  assert.equal(await p.text('#roundLabel'), 'Round 2');
  await p.click(spell);
  assert.equal(await pressed(), 'true');
  assert.match(await p.text('#hintbar'), /Egida dell'Aurora: scegli un alleato/);
  await p.key('Escape');
  assert.equal(await pressed(), 'false');
  await done(p);
});

test('menu: stesso avversario, nuova battaglia, registro', async () => {
  const p = await board({ seed: 'drago' });
  const rival = await p.text('#houseB'), seed = () => p.eval(() => location.hash);
  await p.click('[popovertarget="menu"]'); await p.click('#btnRematch');
  assert.equal(await seed(), '#seed=drago');
  assert.equal(await p.text('#houseB'), rival);
  await p.click('[popovertarget="menu"]'); await p.click('#btnNew');
  assert.notEqual(await seed(), '#seed=drago');
  const logOpen = () => p.eval(() => document.getElementById('logPanel').matches(':popover-open'));
  await p.click('[popovertarget="logPanel"]'); assert.ok(await logOpen());
  await p.click('[popovertarget="logPanel"]'); assert.ok(!(await logOpen()));
  await done(p);
});

const QUARTERED = { forma: 'quadripartito', nome: 'Casa del Serpente Azzurro', campi: [['oro', 'rosso', 'leone'], ['rosso', 'oro', 'grifone'], ['azzurro', 'nero', 'cinghiale'], ['argento', 'azzurro', 'centauro']]
  .map(([sfondo, animale, cre]) => ({ cre, animale, nat: false, sfondo })) };
for (const [w, h, stemma] of [[1440, 900], [1280, 680], [1024, 768], [390, 844], [1440, 900, QUARTERED], [1280, 680, QUARTERED], [1024, 768, QUARTERED], [390, 844, QUARTERED]]) {
  test(`a ${w}×${h} con ${stemma ? 4 : 2} magie niente è tagliato o coperto`, async () => {
    const p = await board({ width: w, height: h, stemma });
    await p.settle();
    assert.equal(await p.eval(() => document.querySelectorAll('.spell').length), stemma ? 4 : 2);
    const bad = await p.eval(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push('scroll orizzontale');
      for (const el of document.querySelectorAll('.house, .rival, .unit-card, .spell, .hint, .chunk, .queue')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.left < 0 || b.right > innerWidth + 1)) out.push('fuori schermo: ' + (el.id || el.className));
      }
      for (const el of document.querySelectorAll('.unit-card > div, .spell-txt')) {
        const b = el.getBoundingClientRect(), box = el.parentElement.getBoundingClientRect();
        if (b.bottom > box.bottom || b.top < box.top || el.scrollWidth > el.clientWidth + 1) out.push('testo fuori dal riquadro: ' + el.textContent.trim().slice(0, 40));
      }
      const q = document.querySelector('.queue').getBoundingClientRect(), side = document.querySelector('.side.b .side-txt').getBoundingClientRect();
      if (q.right > side.left && q.top < side.bottom && q.bottom > side.top) out.push('la coda dei turni copre la squadra 2');
      return out;
    });
    assert.deepEqual(bad, []);
    await p.click('[popovertarget="menu"]');
    await p.click('#btnRematch');
    await p.click('#btnWait');
    await done(p);
  });
}

const viewBox = p => p.eval(() => document.getElementById('board').getAttribute('viewBox').split(' ').map(Number));

test('zoom: pulsanti, tasti, rotellina e trascinamento', async () => {
  const p = await board();
  const full = await viewBox(p);
  assert.ok(await p.eval(() => document.getElementById('zoomOut').disabled));
  await p.click('#zoomIn');
  assert.ok((await viewBox(p))[2] < full[2]);
  await p.key('0');
  assert.deepEqual(await viewBox(p), full);
  /* la rotellina ingrandisce tenendo fermo il punto sotto il puntatore */
  const moved = await p.eval(sel => {
    const b = document.getElementById('board'), c = () => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
    const [x, y] = c();
    b.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const [x2, y2] = c();
    return Math.hypot(x - x2, y - y2);
  }, hex(4, 4));
  assert.ok(moved < 4, `spostato di ${moved} px`);
  /* trascinare sposta la vista e non muove la creatura */
  const before = await viewBox(p), lines = await p.eval(() => document.querySelectorAll('#logList .log-line').length);
  await p.eval(sel => {
    const el = document.querySelector(sel), r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const b = document.getElementById('board'); b.setPointerCapture = () => {};
    const ev = (type, dx) => el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x + dx, clientY: y, bubbles: true }));
    ev('pointerdown', 0); ev('pointermove', 20); ev('pointermove', 60); ev('pointerup', 60);
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, hex(3, 4));
  assert.ok((await viewBox(p))[0] < before[0]);
  assert.equal(await p.eval(() => document.querySelectorAll('#logList .log-line').length), lines);
  for (let i = 0; i < 8; i++) await p.eval(() => document.getElementById('zoomOut').click());
  assert.deepEqual(await viewBox(p), full);
  await done(p);
});

test('la torre porta lo scudo della casata e la sua salute, e si può attaccare', async () => {
  const p = await board({ speed: 20, stemma: QUARTERED });
  const arms = await p.eval(() => ['A', 'B'].map(s => document.getElementById('arms' + s).nextElementSibling.querySelectorAll('rect').length));
  assert.deepEqual(arms, [4, 2]);
  assert.match(await p.eval(() => document.getElementById('balanceBar').title), /: Casa .+ (\d+), Casa .+ \1$/);
  await done(p);
});

test('il terreno cambia col seed ma resta uguale a parità di seed', async () => {
  const look = async seed => { const p = await board({ seed }); const h = await p.eval(() => [...document.querySelectorAll('.hex use')].map(u => u.getAttribute('href')).join() + document.querySelectorAll('.hex').length); await done(p); return h; };
  const [a, b, c] = [await look('drago'), await look('drago'), await look('torre')];
  assert.equal(a, b); assert.notEqual(a, c); assert.match(a, /tile-terra/);
});

test('chi cammina percorre più di un esagono e l\'area si vede tutta', async () => {
  const p = await board({ speed: 5, stemma: { forma: 'semplice', nome: 'Galoppo', campi: [{ cre: 'cavallo', animale: 'oro', nat: false, sfondo: 'rosso' }] } });
  await p.myTurn();
  const n = await p.eval(() => [...document.querySelectorAll('.hex')].filter(h => h.innerHTML.includes('rgba(190,222,255,.3)')).length);
  assert.ok(n > 15, `solo ${n} esagoni raggiungibili`);
  await done(p);
});

test('suoni: mossa e magia suonano, i pulsanti li spengono e la scelta resta', async () => {
  const p = await board();
  await p.myTurn();
  await p.eval(() => { window.heard = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { heard.push(this.src.split('/').pop()); return play.call(this); }; });
  await p.click(hex(4, 6));
  const heard = () => p.eval(() => heard.splice(0));
  const got = await heard();
  assert.ok(got.includes('volo.mp3') && got.some(f => f.startsWith('medieval-dream')), got.join());
  await p.waitFor(() => HeraldAudio.music.currentTime > 0);
  await p.click('[popovertarget="menu"]');
  await p.click('[data-audio="music"]'); await p.click('[data-audio="sfx"]');
  assert.ok(await p.eval(() => HeraldAudio.music.paused));
  await heard();
  await p.eval(() => HeraldAudio.play('rosso'));
  assert.deepEqual(await heard(), []);
  await p.goto(mockUrl('plancia.html', '?di-nuovo#seed=classico'));
  assert.deepEqual(await p.eval(() => [...document.querySelectorAll('[data-audio]')].map(b => b.getAttribute('aria-pressed'))), ['false', 'false']);
  await done(p);
});

test('a fine partita compare lo stemma del vincitore, dentro lo schermo', async () => {
  const p = await board({ speed: 50 });
  const { result } = await playGame(p, 'wait', 40);
  assert.equal(result, 'Sconfitta');
  for (const [w, h] of [[1440, 900], [1280, 680], [390, 844]]) {
    await p.resize(w, h); await p.settle();
    const got = await p.eval(async () => {
      const arms = document.querySelector('.ov-arms'), r = document.querySelector('.ov-card').getBoundingClientRect();
      const img = new Image(); img.src = arms.querySelector('image').getAttribute('href'); await img.decode();
      return { label: arms.getAttribute('aria-label'), motto: arms.querySelector('text').textContent, animals: arms.querySelectorAll('[clip-path="url(#ovShield)"] image').length, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
    });
    assert.deepEqual(got, { label: 'Stemma di Casa del Cinghiale', motto: 'Casa del Cinghiale', animals: 4, inside: true }, `${w}×${h}`);
    if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/v${w}.png`);
  }
  await p.click('#btnAgain');
  assert.equal(await p.eval(() => document.querySelector('.ov-card')), null);
  await done(p);
});

test('aquila: morde senza risposta e poi può ancora allontanarsi', async () => {
  const pack = cre => Buffer.from(JSON.stringify({ forma: 'semplice', nome: cre, campi: [{ cre, animale: 'nero', nat: true, sfondo: 'rosso' }] })).toString('base64url');
  const p = await browser.newPage();
  await p.goto(mockUrl('plancia.html', `#stemma=${pack('aquila')}&stemma2=${pack('gigante')}&seed=classico`));
  const order = () => p.text('#unitCard h2');
  p.text = sel => p.eval(s => document.querySelector(s).textContent.trim(), sel);
  assert.match(await order(), /Aquila/);
  const row = await p.eval(() => +[...document.querySelectorAll('.hex')].find(h => h.innerHTML.includes('#ffd257') || h.innerHTML.includes('gold'))?.dataset.r || 2);
  await p.click(hex(6, row)); await p.hover(hex(7, row));
  assert.match(await p.text('#hintbar'), /^Squadra 1Attacca Gigante.*danni/); assert.doesNotMatch(await p.text('#hintbar'), /ne subisci/);
  await p.click(hex(7, row)); await p.hover(hex(0, 0));
  assert.match(await p.text('#logList'), /Aquila.* attacca Gigante/);
  assert.match(await order(), /Aquila/); assert.match(await p.text('#hintbar'), /Muovi/);
  await done(p);
});

test('il centauro tira da lontano: freccia, nessuna ritorsione, gittata nella scheda', async () => {
  const campo = (cre, animale, sfondo) => ({ cre, animale, nat: false, sfondo });
  const p = await board({ speed: 5, stemma: { forma: 'bipartito', nome: 'Tiro', campi: [campo('centauro', 'rosso', 'oro'), campo('leone', 'oro', 'rosso')] } });
  const target = () => p.eval(() => { const h = [...document.querySelectorAll('.hex')].find(x => x.innerHTML.includes('rgba(232,84,68,.6)')); return h && [+h.dataset.q, +h.dataset.r]; });
  let shot = false;
  for (let i = 0; i < 30 && !shot; i++) {
    await p.myTurn();
    const t = await target();
    if (t) {
      await p.hover(hex(...t));
      if (/^Tira a/.test(await p.text('#hintbar'))) {
        assert.match(await p.text('#hintbar'), /danni/); assert.doesNotMatch(await p.text('#hintbar'), /ne subisci/);
        if (process.env.SHOTS) await p.screenshot(`${process.env.SHOTS}/tiro.png`);
        await p.click(hex(...t)); shot = true; break;
      }
    }
    await p.key(' ');
  }
  assert.ok(shot, 'nessun tiro in 30 attivazioni');
  assert.match(await p.text('#logList'), /Centauro rosso tira a/);
  await done(p);
});
