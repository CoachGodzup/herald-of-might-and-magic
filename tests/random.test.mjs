/* Clic a caso: sulla plancia, fuori, su ogni bottone e sulla tastiera. Qualunque cosa si tocchi,
   la pagina non deve dare errori e la partita deve restare in uno stato possibile. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, mockUrl } from './browser.mjs';

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const pack = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const shield = (nome, cres) => ({
  forma: 'quadripartito',
  nome,
  campi: cres.map((cre, i) => ({ cre, animale: null, nat: true, sfondo: ['rosso', 'azzurro', 'nero', 'verde'][i] }))
});
const UNO = shield('Uno', ['leone', 'gigante', 'viverna', 'arciere']);
const DUE = shield('Due', ['aquila', 'cavallo', 'angelo', 'fuciliere']);

/* Stesso seme, stessa sequenza: un errore si può rifare */
function random(seed) {
  const n = k => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * k);
  };
  return { n, of: a => a[n(a.length)] };
}

/* Che cosa c'è di sbagliato nella partita in corso (niente, se va tutto bene) */
const broken = page =>
  page.eval(() => {
    const G = window.Campioni;
    const units = ['A', 'B'].flatMap(s => [...G.alive(s), G.towerOf(s)]).filter(u => u.hp > 0);
    const out = [],
      taken = new Set();
    for (const u of units) {
      const at = `${u.cre} in ${u.q},${u.r}`;
      if (!G.inBoard(u.q, u.r)) out.push('fuori dalla plancia: ' + at);
      else if (G.isWall(u.q, u.r)) out.push('dentro un ostacolo: ' + at);
      if (taken.has(G.key(u.q, u.r))) out.push('in due sulla stessa casella: ' + at);
      taken.add(G.key(u.q, u.r));
      if (u.hp > u.maxHp) out.push('troppa salute: ' + at);
    }
    const mana = document.querySelector('.manabar .pips')?.getAttribute('aria-label');
    if (mana && !/^Mana [0-4] su 4$/.test(mana)) out.push(mana);
    return out;
  });

/* Un punto su cui cliccare. Niente link: porterebbero fuori dalla pagina. */
const target = (page, kind, pick) =>
  page.eval(
    (kind, pick) => {
      const G = window.Campioni;
      const center = el => {
        const b = el.getBoundingClientRect();
        return [b.x + b.width / 2, b.y + b.height / 2];
      };
      const hex = (q, r) => document.querySelector(`.hex[data-q="${q}"][data-r="${r}"]`);
      const any = list => list[pick % list.length];
      let point = null;
      if (kind === 'casella') {
        const el = any([...document.querySelectorAll('.hex')]);
        if (el) point = center(el);
      } else if (kind === 'ovunque') {
        point = [pick % innerWidth, Math.floor(pick / 7) % innerHeight];
      } else if (kind === 'bottone') {
        const el = any([...document.querySelectorAll('button')].filter(b => b.checkVisibility()));
        if (el) point = center(el);
      } else {
        /* una mossa sensata, per arrivare in fondo alla partita invece di girare a vuoto: prima chiude menu e registro */
        document.querySelectorAll(':popover-open').forEach(p => p.hidePopover());
        document.getElementById('zoomFit').click(); // ingrandita, molte caselle finiscono fuori vista
        const act = G.activeUnit();
        const spell = document.querySelector('.spell.ready:not(.armed)');
        const wait = document.getElementById('btnWait');
        if (document.querySelector('.spell.armed')) {
          // con una magia in mano si tocca una pedina, o una casella lì accanto (la direzione dell'onda)
          const u = any([...G.alive('A'), ...G.alive('B')]);
          const c = any([[u.q, u.r], ...G.neighbors(u.q, u.r).filter(([q, r]) => G.inBoard(q, r))]);
          point = center(hex(...c));
        } else if (!act) {
          const u = any([...G.ready('A'), ...G.ready('B')]);
          if (u) point = center(hex(u.q, u.r));
        } else if (spell && pick % 3 === 0) point = center(spell);
        else if (pick % 4 === 1 && !wait.disabled) point = center(wait);
        else {
          const c = any([...G.reachable(act).values(), ...G.targetsOf(act)]);
          if (c) point = center(hex(c.q, c.r));
        }
      }
      if (!point) return null;
      const under = document.elementFromPoint(...point);
      return under?.closest('a') ? null : point;
    },
    kind,
    pick
  );

async function monkey({ seed, hash, size, steps, speed }) {
  const page = await browser.newPage({ ...size, speed });
  await page.goto(mockUrl('campioni.html', hash));
  // anche il caso della pagina (nuovo seme, mosse del computer) parte da un seme: un errore si può rifare
  await page.eval(seed => {
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }, seed);
  const rnd = random(seed);
  const kinds = [
    'casella',
    'casella',
    'ovunque',
    'ovunque',
    'bottone',
    'bottone',
    'mossa',
    'mossa',
    'mossa',
    'mossa',
    'tasto'
  ];
  const keys = ['1', '2', '3', '4', '5', '6', ' ', 'Escape', '+', '-', '0', 'Enter', 'Tab'];
  const history = [];
  let turn = '';
  /* il punto più avanti raggiunto: "Nuova battaglia" a metà strada azzera il registro */
  const reached = { round: 1, spells: 0 };
  for (let i = 0; i < steps; i++) {
    // in due, al cambio di mano la pagina ignora i comandi per un attimo
    const now = await page.eval(() => document.querySelector('#hintbar .turno')?.textContent || '');
    if (now !== turn) await new Promise(r => setTimeout(r, 360));
    turn = now;
    const kind = rnd.of(kinds),
      pick = rnd.n(1e9);
    if (kind === 'tasto') {
      const key = rnd.of(keys);
      history.push('tasto ' + key);
      await page.key(key);
    } else {
      // una mossa sensata aspetta il suo turno; tutti gli altri clic arrivano anche mentre gioca il computer
      if (kind === 'mossa') await page.waitFor(() => !document.querySelector('.hint.ai'));
      const point = await target(page, kind, pick);
      if (!point) continue;
      history.push(`${kind} ${Math.round(point[0])},${Math.round(point[1])}`);
      await page.clickAt(...point);
    }
    const trail = () => `seme ${seed}, passo ${i}: ${history.slice(-8).join(' | ')}`;
    assert.deepEqual(page.errors, [], trail());
    assert.deepEqual(await broken(page), [], trail());
    const log = await page.eval(() => document.getElementById('logList').textContent);
    reached.round = Math.max(reached.round, ...[...log.matchAll(/Round (\d+)/g)].map(m => +m[1]));
    reached.spells = Math.max(reached.spells, log.split(' lancia ').length - 1);
  }
  await page.close();
  return reached;
}

const SIZES = { desktop: { width: 1440, height: 900 }, telefono: { width: 390, height: 844, touch: true } };
for (const [name, size] of Object.entries(SIZES)) {
  test(`clic a caso in due, ${name}: nessun errore e partita sempre possibile`, async () => {
    const hash = `#stemma=${pack(UNO)}&stemma2=${pack(DUE)}&seed=classico`;
    const { round, spells } = await monkey({ seed: 7, hash, size, steps: 700, speed: 20 });
    assert.ok(round >= 2, `i clic fanno avanzare la partita (round ${round})`);
    assert.ok(spells > 0, 'e lanciano magie');
  });
  test(`clic a caso contro il computer, ${name}: nessun errore e partita sempre possibile`, async () => {
    const hash = `#stemma=${pack(UNO)}&seed=drago`;
    const { round } = await monkey({ seed: 11, hash, size, steps: 500, speed: 40 });
    assert.ok(round >= 2, `i clic fanno avanzare la partita (round ${round})`);
  });
}

test("clic a caso nell'editor: nessun errore", async () => {
  for (const [seed, size] of [
    [3, SIZES.desktop],
    [5, SIZES.telefono]
  ]) {
    const page = await browser.newPage(size);
    await page.goto(mockUrl('creazione-scudo.html'));
    const rnd = random(seed);
    for (let i = 0; i < 500; i++) {
      const bottom = rnd.n(4) === 0,
        pick = rnd.n(1e9);
      const point = await page.eval(
        (anywhere, pick) => {
          const list = [...document.querySelectorAll('button, [role="button"]')].filter(e => e.checkVisibility());
          const b = list[pick % list.length].getBoundingClientRect();
          const p = anywhere
            ? [pick % innerWidth, Math.floor(pick / 7) % innerHeight]
            : [b.x + b.width / 2, b.y + b.height / 2];
          const under = document.elementFromPoint(...p);
          // "Gioca" e le sue scelte aprono la battaglia: l'editor resterebbe indietro
          return under?.closest('a, #modes > .chunk, #btnPlay') ? null : p;
        },
        bottom,
        pick
      );
      if (point) await page.clickAt(...point);
      assert.deepEqual(page.errors, [], `seme ${seed}, passo ${i}`);
    }
    await page.close();
  }
});

test('ogni bottone della battaglia si clicca e fa la sua parte', async () => {
  const page = await browser.newPage();
  await page.goto(mockUrl('campioni.html', `#stemma=${pack(UNO)}&seed=classico`));
  const menu = () => page.eval(() => document.getElementById('menu').matches(':popover-open'));
  const open = () => page.click('[popovertarget="menu"]');
  const pressed = sel => page.eval(s => document.querySelector(s).getAttribute('aria-pressed'), sel);

  await page.click('#zoomIn');
  await page.click('#zoomOut');
  await page.click('#zoomIn');
  await page.click('#zoomFit');
  await open();
  assert.ok(await menu());
  await page.click('#menu [popovertargetaction="hide"]');
  assert.ok(!(await menu()));
  await open();
  for (const audio of ['music', 'sfx']) {
    const was = await pressed(`[data-audio="${audio}"]`);
    await page.click(`[data-audio="${audio}"]`);
    assert.notEqual(await pressed(`[data-audio="${audio}"]`), was, audio);
  }
  for (const diff of ['facile', 'difficile', 'normale']) {
    await page.click(`[data-diff="${diff}"]`);
    assert.equal(await pressed(`[data-diff="${diff}"]`), 'true');
  }
  await page.click('#btnRematch');
  await open();
  const seed = () => page.eval(() => location.hash);
  const was = await seed();
  await page.click('#btnNew');
  assert.notEqual(await seed(), was, 'nuova battaglia, nuovo seme');
  await page.click('[popovertarget="logPanel"]');
  assert.ok(await page.eval(() => document.getElementById('logPanel').matches(':popover-open')));
  await open();
  const load = page.nextLoad();
  await page.click('#btnEdit');
  await load;
  assert.match(await page.eval(() => location.pathname), /creazione-scudo\.html$/);
  assert.deepEqual(page.errors, []);
  await page.close();
});
